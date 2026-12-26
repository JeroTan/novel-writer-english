import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function inside(root: string, target: string) {
  const relative = path.relative(root, target);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

export function requireWritable(target: string, directory = false) {
  const access = fs.constants.W_OK | (directory ? fs.constants.X_OK : 0);
  try {
    fs.accessSync(target, access);
    // Windows reports read-only folders as 0444 even when creation is allowed.
    if (directory && process.platform === 'win32') return;
    if (fs.statSync(target).mode & 0o222) return;
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error)
      || !['EACCES', 'EPERM', 'EROFS'].includes(String(error.code))) throw error;
  }
  throw new Error(`${target} is not writable. Check write permissions and run the Installer again.`);
}

// Walk existing parents before creating directories. A missing component is
// safe to create, but a dangling link or a link out of the project is not.
export function checkDestination(projectRoot: string, filePath: string, overwrite = true) {
  if (!inside(projectRoot, filePath)) throw new Error(`Destination outside the project: ${filePath}`);
  const relative = path.relative(projectRoot, filePath);
  let parent = projectRoot;
  for (const part of relative.split(path.sep).slice(0, -1)) {
    const dir = path.join(parent, part);
    const entry = fs.lstatSync(dir, { throwIfNoEntry: false });
    if (!entry) break;
    if (entry.isSymbolicLink()) {
      // The OS resolves nested links before '..' in a link target.
      const target = fs.statSync(dir, { throwIfNoEntry: false });
      if (!target?.isDirectory() || !inside(fs.realpathSync.native(projectRoot), fs.realpathSync.native(dir))) {
        throw new Error(`Unsafe directory link at ${dir}. Point it to a folder inside the project and run the Installer again.`);
      }
    } else if (!entry.isDirectory()) {
      throw new Error(`Expected a folder at ${dir}. Move the file and run the Installer again.`);
    }
    parent = dir;
  }

  const existing = fs.lstatSync(filePath, { throwIfNoEntry: false });
  if (existing && !existing.isFile() && !existing.isSymbolicLink()) {
    throw new Error(`Expected a file at ${filePath}. Move the existing entry and run the Installer again.`);
  }
  // A skipped file needs no write access. Prompt decisions are checked
  // again in replaceFile once the Author has chosen to overwrite.
  if (overwrite) {
    requireWritable(parent, true);
    if (existing?.isFile()) requireWritable(filePath);
  }
  return existing;
}

// Preserve a link as a link. Never read or write its target.
export function snapshot(file: string, existing: fs.Stats | undefined) {
  if (existing?.isSymbolicLink()) return fs.readlinkSync(file);
  if (existing) return fs.readFileSync(file);
}

export interface Write {
  filePath: string;
  content: string;
  previous: ReturnType<typeof snapshot>;
}

export function checkWrite(root: string, { filePath, previous }: Write) {
  const current = snapshot(filePath, checkDestination(root, filePath));
  if (current === previous || (Buffer.isBuffer(previous) && Buffer.isBuffer(current) && previous.equals(current))) return;
  const change = previous === undefined ? 'appeared' : 'changed';
  throw new Error(`${filePath} ${change} during installation. Run the Installer again.`);
}

function preserveMode(fd: number, mode: number) {
  try {
    fs.fchmodSync(fd, mode);
  } catch (error) {
    // Keep the private creation mode when a share cannot set POSIX permissions.
    if (!(error instanceof Error && 'code' in error
      && ['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EPERM'].includes(String(error.code)))) throw error;
  }
}

// Rename a completed file over the directory entry. Opening the destination
// for writing would also modify any manuscript linked to that entry.
export function replaceFile(projectRoot: string, write: Write) {
  const { filePath, content, previous } = write;
  const existing = checkDestination(projectRoot, filePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const mode = existing?.isFile() ? existing.mode & 0o7777 : undefined;
  const temp = path.join(path.dirname(filePath), `.novel-writer-${randomUUID()}.tmp`);
  const fd = fs.openSync(temp, 'wx', mode === undefined ? 0o666 : 0o600);
  try {
    try {
      fs.writeFileSync(fd, content);
      if (mode !== undefined) preserveMode(fd, mode);
    } finally {
      fs.closeSync(fd);
    }
    checkWrite(projectRoot, write);
    if (previous === undefined) {
      // Prefer exclusive publication. Some volumes, including exFAT, lack hard links.
      try {
        fs.linkSync(temp, filePath);
        return;
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST') throw error;
        checkWrite(projectRoot, write);
      }
    }
    fs.renameSync(temp, filePath);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}
