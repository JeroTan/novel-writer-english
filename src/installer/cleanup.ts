import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse as parseToml } from 'smol-toml';
import { SRC_DIR } from './package.js';
import { checkDestination, requireWritable } from './write-file.js';
import { TOOLS, type ToolKey } from './tools.js';
import { hashes } from './hashes-1.6.0.js';
import { hashes as currentHashes } from './hashes-2.x.js';

// From the 1.x installers at 10a919f through 6d836f2. Codex added a
// description prefix starting at d348fef. Never infer old names from current files.
type LegacyDescriptions = Record<'commands' | 'codex' | 'skills', Record<string, string[]>>;
const legacy: LegacyDescriptions = JSON.parse(
  fs.readFileSync(path.join(SRC_DIR, 'installer', 'legacy-descriptions.json'), 'utf8')
);

type LegacyTool = Exclude<ToolKey, 'antigravity'>;
type Listings = Map<string, Set<string>>;
type RecognisedFiles = Map<string, Buffer>;
const byPath = (files: Record<string, string[]>) => new Map(Object.entries(files).map(([file, hash]) => [path.normalize(file), hash]));
const shipped = byPath(hashes);
// Kept apart from 1.x so cleanup never treats a 2.x file as retired.
const current = byPath(currentHashes);

const oldCommand: Record<LegacyTool, (name: string) => string> = {
  claude: name => `commands/${name}.md`,
  opencode: name => `commands/novel/${name}.md`,
  gemini: name => `commands/novel/${name}.toml`,
  codex: name => `skills/commands/${name}/SKILL.md`,
};

function retainedPolicy(file: string, destinations: string[]) {
  if (!file.endsWith('openai.yaml')) return;
  const skill = path.join(path.dirname(file), '..', 'SKILL.md');
  return destinations.includes(skill) ? skill : undefined;
}

function isOldFile(file: string, listings: Listings, destinations: string[]) {
  // A retained skill can live under an in-project directory link.
  if (retainedPolicy(file, destinations)) return checkDestination(process.cwd(), file, false)?.isFile();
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

function candidates(key: LegacyTool, destinations: string[]): [string, string[]?][] {
  const commands = key === 'codex' ? legacy.codex : legacy.commands;
  const dir = TOOLS[key].dir;
  return [
    ...Object.entries(commands).map(([name, descriptions]): [string, string[]] => [path.join(dir, oldCommand[key](name)), descriptions]),
    ...Object.entries(legacy.skills).map(([name, descriptions]): [string, string[]] => [path.join(dir, 'skills', name, 'SKILL.md'), descriptions]),
    ...[...shipped.keys()].filter(file => file.startsWith(dir + path.sep) && !destinations.includes(file))
      .map((file): [string] => [file]),
  ];
}

function readDescription(file: string, bytes: Buffer) {
  try {
    const text = bytes.toString('utf8').replace(/^\uFEFF/, '');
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

function wasShipped(file: string, bytes: Buffer, releases = shipped) {
  // Latin-1 preserves every byte, including invalid UTF-8 in an edited file.
  const lf = bytes.toString('latin1').replaceAll('\r\n', '\n');
  return releases.get(file)?.includes(createHash('sha256').update(lf, 'latin1').digest('hex'));
}

export function isUnedited(file: string, bytes: Buffer) {
  return wasShipped(file, bytes) || wasShipped(file, bytes, current);
}

export function oldFiles(selectedTools: ToolKey[], destinations: string[]) {
  const listings: Listings = new Map();
  const recognised: RecognisedFiles = new Map();
  const edited: RecognisedFiles = new Map();
  const policies = new Map<string, string>();
  const unknown = [];
  const otherTools = [];
  const selectedDirs = new Set(selectedTools.map(key => TOOLS[key].dir));
  for (const key of Object.keys(oldCommand) as LegacyTool[]) {
    const selected = selectedDirs.has(TOOLS[key].dir);
    for (const [file, descriptions] of candidates(key, destinations)) {
      try {
        if (!isOldFile(file, listings, destinations)) continue;
      } catch (error) {
        if (!selected) break;
        throw new Error(`Cannot read older files in ${TOOLS[key].dir}. Check folder permissions. ${error instanceof Error ? error.message : String(error)}`);
      }
      let bytes;
      try {
        bytes = fs.readFileSync(file);
      } catch {
        if (selected) unknown.push(file);
        continue;
      }
      const description = descriptions && readDescription(file, bytes);
      const skill = retainedPolicy(file, destinations);
      if (skill) policies.set(file, skill);
      if (descriptions && !(typeof description === 'string' && descriptions.includes(description))) {
        if (selected) unknown.push(file);
      } else if (!descriptions && !wasShipped(file, bytes)) {
        if (selected) edited.set(file, bytes);
      } else if (selected) {
        recognised.set(file, bytes);
      } else {
        otherTools.push(TOOLS[key].name);
        break;
      }
    }
  }
  return { recognised, edited, policies, unknown, otherTools };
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

export function checkCleanup(files: RecognisedFiles, backup: string, destinations: string[], copies: Map<string, Buffer | string>) {
  const base = path.dirname(backup);
  const existing = fs.lstatSync(base, { throwIfNoEntry: false });
  if (existing && !existing.isDirectory()) throw new Error(`Expected a backup folder without links at ${base}.`);
  if (existing && fs.lstatSync(backup, { throwIfNoEntry: false })) throw new Error(`Backup already exists at ${backup}.`);
  requireWritable(existing ? base : '.', true);
  const folders = new Set<string>();
  const listings: Listings = new Map();
  const device = (existing ?? fs.statSync('.')).dev;
  for (const [file, bytes] of files) {
    if (!isOldFile(file, listings, destinations) || !fs.readFileSync(file).equals(bytes)) {
      throw new Error(`Old file changed during installation: ${file}. Run the Installer again.`);
    }
    requireWritable(path.dirname(file), true);
    // Some network shares report zero. The move still fails safely on EXDEV.
    const sourceDevice = fs.lstatSync(file).dev;
    if (sourceDevice && device && sourceDevice !== device) throw new Error(`Cannot move ${file} across filesystems.`);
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
    for (const [file, previous] of copies) {
      const destination = path.join(backup, file);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      if (typeof previous === 'string') fs.symlinkSync(previous, destination);
      else fs.writeFileSync(destination, previous, { flag: 'wx', mode: 0o600 });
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
