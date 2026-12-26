import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse as parseToml } from 'smol-toml';
import { SRC_DIR } from './package.js';
import { requireWritable } from './write-file.js';
import { TOOLS, type ToolKey } from './tools.js';
import { hashes } from './hashes-1.6.0.js';

// From the 1.x installers at 10a919f through 6d836f2. Codex added a
// description prefix starting at d348fef. Never infer old names from current files.
type LegacyDescriptions = Record<'commands' | 'codex' | 'skills', Record<string, string[]>>;
const legacy: LegacyDescriptions = JSON.parse(
  fs.readFileSync(path.join(SRC_DIR, 'installer', 'legacy-descriptions.json'), 'utf8')
);

type LegacyTool = Exclude<ToolKey, 'antigravity'>;
type Listings = Map<string, Set<string>>;
type Signature = string[] | string;
type RecognisedFiles = Map<string, string>;
const shipped = new Map(Object.entries(hashes).map(([file, hash]) => [path.normalize(file), hash]));

const oldCommand: Record<LegacyTool, (name: string) => string> = {
  claude: name => `commands/${name}.md`,
  opencode: name => `commands/novel/${name}.md`,
  gemini: name => `commands/novel/${name}.toml`,
  codex: name => `skills/commands/${name}/SKILL.md`,
};

function isOldFile(file: string, listings: Listings) {
  // Match the spelling even on case-insensitive filesystems. Never traverse a link.
  let parent = '.';
  for (const part of file.split(path.sep)) {
    const child = path.join(parent, part);
    const entry = fs.lstatSync(child, { throwIfNoEntry: false });
    if (!entry) return false;
    if (!listings.has(parent)) listings.set(parent, new Set(fs.readdirSync(parent)));
    if (!listings.get(parent)?.has(part)) return false;
    if (child === file) return entry.isFile();
    if (!entry.isDirectory()) return false;
    parent = child;
  }
}

function candidates(key: LegacyTool, destinations: Set<string>): [string, Signature][] {
  const commands = key === 'codex' ? legacy.codex : legacy.commands;
  const dir = TOOLS[key].dir;
  return [
    ...Object.entries(commands).map(([name, descriptions]): [string, string[]] => [path.join(dir, oldCommand[key](name)), descriptions]),
    ...Object.entries(legacy.skills).map(([name, descriptions]): [string, string[]] => [path.join(dir, 'skills', name, 'SKILL.md'), descriptions]),
    ...[...shipped].filter(([file]) => file.startsWith(dir + path.sep) && !destinations.has(file)),
  ];
}

function readDescription(file: string) {
  try {
    const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    if (file.endsWith('.toml')) {
      try {
        return parseToml(text).description;
      } catch {
        // Old Gemini planners can have invalid escapes in the prompt.
        return parseToml(text.split(/\r?\n/, 1)[0]).description;
      }
    }
    // Only parse YAML, never a language selected by the file.
    const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(text);
    if (header?.index === 0) {
      // gray-matter exposes its YAML engine at runtime but omits it from its declarations.
      const { engines } = matter as typeof matter & {
        engines: { yaml: { parse(source: string): { description?: unknown } | null } };
      };
      return engines.yaml.parse(header[1])?.description;
    }
  } catch {
    // An unreadable file or malformed header cannot establish ownership.
    return undefined;
  }
}

function digest(file: string) {
  try {
    return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  } catch {
    return undefined;
  }
}

function matchesDescription(file: string, descriptions: string[]) {
  const description = readDescription(file);
  return typeof description === 'string' && descriptions.includes(description);
}

export function fileFrom160(file: string) {
  const hash = shipped.get(file);
  if (!hash || !isOldFile(file, new Map())) return;
  const current = digest(file);
  return { current, original: current === hash };
}

export function oldFiles(selectedTools: ToolKey[], destinations: Set<string>) {
  const listings: Listings = new Map();
  const recognised: RecognisedFiles = new Map();
  const edited = new Map<string, string>();
  const unknown = [];
  const otherTools = [];
  const selectedDirs = new Set(selectedTools.map(key => TOOLS[key].dir));
  for (const key of Object.keys(oldCommand) as LegacyTool[]) {
    const selected = selectedDirs.has(TOOLS[key].dir);
    for (const [file, signature] of candidates(key, destinations)) {
      try {
        if (!isOldFile(file, listings)) continue;
      } catch (error) {
        if (!selected) break;
        throw new Error(`Cannot read older files in ${TOOLS[key].dir}. Check folder permissions. ${error instanceof Error ? error.message : String(error)}`);
      }
      // Older layouts need a known description. For 1.6.0, a different digest
      // at a retired path needs its own decision. Recheck both before moving.
      const hash = typeof signature === 'string' || matchesDescription(file, signature) ? digest(file) : undefined;
      if (!hash) {
        if (selected) unknown.push(file);
      } else if (typeof signature === 'string' && hash !== signature) {
        if (selected) edited.set(file, hash);
      } else if (selected) {
        recognised.set(file, hash);
      } else {
        otherTools.push(TOOLS[key].name);
        break;
      }
    }
  }
  return { recognised, edited, unknown, otherTools };
}

// Check each existing link, including those above missing files and skipped destinations.
export function checkLinks(destinations: string[], folders: Set<string>, action: 'run cleanup' | 'rename stories/' = 'run cleanup') {
  const checked = new Set<string>();
  const removed = new Set([...folders].map(dir => fs.realpathSync.native(dir)));
  for (const file of destinations) {
    for (let name = file; name !== '.' && !checked.has(name); name = path.dirname(name)) {
      checked.add(name);
      if (!fs.lstatSync(name, { throwIfNoEntry: false })?.isSymbolicLink() || !fs.existsSync(name)) continue;
      let target = fs.realpathSync.native(name);
      while (path.dirname(target) !== target) {
        if (removed.has(target)) {
          const advice = action === 'run cleanup' ? 'Remove the link or decline cleanup.' : 'Check the link before renaming stories/.';
          throw new Error(`Cannot ${action}. Destination ${file} links into ${target}. ${advice}`);
        }
        target = path.dirname(target);
      }
    }
  }
}

export function checkCleanup(files: RecognisedFiles, backup: string, destinations: string[], copies: string[]) {
  const base = path.dirname(backup);
  const existing = fs.lstatSync(base, { throwIfNoEntry: false });
  if (existing && !existing.isDirectory()) throw new Error(`Expected a backup folder without links at ${base}.`);
  if (existing && fs.lstatSync(backup, { throwIfNoEntry: false })) throw new Error(`Backup already exists at ${backup}.`);
  requireWritable(existing ? base : '.', true);
  const folders = new Set<string>();
  const listings: Listings = new Map();
  const device = (existing ?? fs.statSync('.')).dev;
  for (const [file, hash] of files) {
    if (!isOldFile(file, listings) || digest(file) !== hash) {
      throw new Error(`Old file changed during installation: ${file}. Run the Installer again.`);
    }
    requireWritable(path.dirname(file), true);
    if (fs.lstatSync(file).dev !== device) throw new Error(`Cannot move ${file} across filesystems.`);
    const folder = path.dirname(file);
    folders.add(folder);
    if (path.basename(file) === 'SKILL.md' && path.basename(path.dirname(folder)) !== 'skills') {
      folders.add(path.dirname(folder));
    }
  }
  checkLinks(destinations, folders);
  return { files: [...files.keys()], folders, backup, copies };
}

export function moveOldFiles({ files, folders, backup, copies }: ReturnType<typeof checkCleanup>) {
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  // Reserve a fresh directory exclusively, even if two installs start together.
  fs.mkdirSync(backup);
  const moved = [];
  try {
    // Keep replacements in place until the new files are ready for atomic rename.
    for (const file of copies) {
      const destination = path.join(backup, file);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(file, destination, fs.constants.COPYFILE_EXCL);
    }
    for (const file of files) {
      const destination = path.join(backup, file);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.renameSync(file, destination);
      moved.push(file);
    }
  } catch (error) {
    const remaining = [];
    // Keep the source folders until every move succeeds. Never replace a new file.
    for (const file of moved.reverse()) {
      const saved = path.join(backup, file);
      try {
        if (fs.lstatSync(file, { throwIfNoEntry: false })) {
          remaining.push(saved);
          continue;
        }
        fs.renameSync(saved, file);
      } catch {
        remaining.push(saved);
      }
    }
    const recovery = remaining.length
      ? `Could not restore these files. Their backups remain at the following paths.\n${remaining.join('\n')}`
      : 'Restored all previously moved files.';
    throw new Error(`Cleanup failed. ${error instanceof Error ? error.message : String(error)}\n${recovery}`);
  }
  for (const dir of [...folders].sort((a, b) => b.length - a.length)) {
    try {
      fs.rmdirSync(dir);
    } catch {
      // The files are safe in the backup. Removing empty folders is optional.
    }
  }
}
