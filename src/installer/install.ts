import fs from 'node:fs';
import path from 'node:path';
import { checkDestination, replaceFile } from './write-file.js';
import { installMcpConfig, prepareMcpConfig, resetMcpCache } from './mcp-config.js';
import { oldFiles, checkCleanup, checkLinks, moveOldFiles } from './cleanup.js';
import { packageVersion } from './package.js';
import { installationPlan } from './plan.js';
import { TOOLS, type Tool, type ToolKey } from './tools.js';

export type ConflictChoice = 'skip' | 'overwrite' | 'skip-all' | 'overwrite-all';

export interface InstallationReport {
  tool?: Tool;
  skillCount?: number;
  copied: number;
  skipped: number;
  settings?: string;
}

interface InstallOptions {
  lookup: boolean;
  policy?: ConflictChoice;
  onDiscovery(files: { unknown: string[]; otherTools: string[] }): void;
  chooseCleanup(files: Iterable<string>, backup: string): boolean | Promise<boolean>;
  onCleanup(count: number, backup: string): void;
  onRename(): void;
  askConflict(filePath: string): Promise<ConflictChoice>;
  onStart(tool: Tool): void;
  onComplete(report: InstallationReport): void;
}

function checkStoryFolders() {
  const stories = fs.lstatSync('stories', { throwIfNoEntry: false });
  if (!stories?.isDirectory()) return;
  const found = fs.readdirSync('stories', { withFileTypes: true }).some(entry => {
    if (!entry.isDirectory()) return false;
    const marker = (name: string) => fs.lstatSync(path.join('stories', entry.name, name), { throwIfNoEntry: false });
    return marker('specification.md')?.isFile()
      || ['specification', 'knowledge', 'content'].some(name => marker(name)?.isDirectory());
  });
  if (found && fs.lstatSync('novels', { throwIfNoEntry: false })) {
    throw new Error('Found a novel in stories/ and novels/ already exists. Move one aside without merging or replacing files, then run the Installer again.');
  }
  return found ? stories : undefined;
}

function guideMatches(filePath: string, content: string, existing?: fs.Stats) {
  if (!existing?.isFile()) return false;
  try {
    return fs.readFileSync(filePath, 'utf8') === content;
  } catch {
    // A skipped guide may be unreadable. Do not recommend an unverified copy.
    return false;
  }
}

export async function install(selectedTools: ToolKey[], options: InstallOptions) {
  const { lookup, onDiscovery, chooseCleanup, onCleanup, askConflict, onStart, onComplete } = options;
  let policy = options.policy;
  const root = process.cwd();
  const stories = checkStoryFolders();
  const version = packageVersion();
  const plan = installationPlan(selectedTools, version);
  const { recognised, unknown, otherTools } = oldFiles(selectedTools);
  onDiscovery({ unknown, otherTools });
  const backup = path.join('.novel-writer-backup', new Date().toISOString().replaceAll(':', '-'));
  const move = recognised.size && await chooseCleanup(recognised.keys(), backup);

  // Resolve every conflict before any changes, including moves and cache resets.
  let kept = 0;
  for (const { files } of plan) {
    for (const file of files) {
      if (!checkDestination(root, file.filePath, false)) continue;
      const action = policy ?? await askConflict(file.filePath);
      if (action === 'skip-all' || action === 'overwrite-all') policy = action;
      file.skip = action === 'skip' || action === 'skip-all';
      if (file.skip) kept++;
    }
  }

  // An Author may have changed files or settings while a prompt was open.
  let outdatedGuide = false;
  const destinations = [];
  for (const { toolKey, files } of plan) {
    for (const { filePath, skip, content } of files) {
      destinations.push(filePath);
      const existing = checkDestination(root, filePath, !skip);
      if (!toolKey && skip) outdatedGuide = !guideMatches(filePath, content, existing);
      if (existing && skip === undefined) {
        throw new Error(`${filePath} appeared during installation. Run the Installer again.`);
      }
    }
    if (lookup && toolKey) {
      prepareMcpConfig(toolKey, root, version);
      destinations.push(path.normalize(TOOLS[toolKey].settings));
    }
  }
  const instructions = [['AGENTS.md', '']];
  if (selectedTools.includes('claude')) instructions.push(['CLAUDE.md', '@AGENTS.md\n']);
  destinations.push('AGENTS.md', 'CLAUDE.md');
  const missing = instructions.filter(([file]) => !fs.lstatSync(file, { throwIfNoEntry: false }));
  for (const [file] of missing) checkDestination(root, file);
  const cleanup = move && checkCleanup(recognised, backup, destinations);
  const current = checkStoryFolders();
  if (stories?.ino !== current?.ino || stories?.dev !== current?.dev) {
    throw new Error('The stories/ folder changed during installation. Check the folder and run the Installer again.');
  }
  if (stories) checkLinks(destinations, new Set(['stories']), 'rename stories/');
  if (lookup) resetMcpCache(root);
  if (cleanup) {
    moveOldFiles(cleanup);
    onCleanup(recognised.size, backup);
  }

  if (stories) {
    // On POSIX, rename can replace an empty directory. Check again after cleanup.
    if (fs.lstatSync('novels', { throwIfNoEntry: false })) {
      throw new Error('novels/ appeared during installation. Check both folders and run the Installer again.');
    }
    fs.renameSync('stories', 'novels');
    options.onRename();
  }
  for (const [file, content] of missing) {
    // Never open an existing entry, even if a link appeared after the check.
    fs.writeFileSync(file, content, { flag: 'wx' });
  }
  for (const { toolKey, files, skillCount } of plan) {
    const tool = toolKey && TOOLS[toolKey];
    if (tool) onStart(tool);
    let copied = 0;
    for (const { filePath, content, skip } of files) {
      if (skip) continue;
      replaceFile(root, filePath, content);
      copied++;
    }
    const settings = lookup && toolKey ? path.relative(root, installMcpConfig(toolKey, root, version)) : undefined;
    onComplete({ tool, skillCount, copied, skipped: files.length - copied, settings });
  }
  return { kept, outdatedGuide };
}
