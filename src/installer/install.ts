import fs from 'node:fs';
import path from 'node:path';
import { checkDestination, checkWrite, replaceFile, requireWritable, snapshot, type Write } from './write-file.js';
import { prepareMcpConfig, resetMcpCache } from './mcp-config.js';
import { oldFiles, checkCleanup, checkLinks, moveOldFiles, isUnedited } from './cleanup.js';
import { packageVersion } from './package.js';
import { findStories } from './story-folders.js';
import { installationPlan, uniqueWrites } from './plan.js';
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
  onCleanup(count: number, backup: string, copies: number): void;
  onRename(): void;
  askConflict(filePath: string, retired?: boolean): Promise<ConflictChoice>;
  onStart(tool: Tool): void;
  onComplete(report: InstallationReport): void;
}

function checkStoryFolders() {
  const stories = findStories('.');
  if (!stories) return;
  if (fs.lstatSync('novels', { throwIfNoEntry: false })) {
    throw new Error('Found a novel in stories/ and novels/ already exists. Move one aside without merging or replacing files, then run the Installer again.');
  }
  if (stories === 'linked') return stories;
  requireWritable('.', true);
  // Shares without file IDs can still reveal a folder swap during prompts.
  if (!stories.ino || !stories.dev) {
    return JSON.stringify([stories.birthtimeMs, stories.mtimeMs, fs.readdirSync('stories').sort()]);
  }
  return `${stories.dev}:${stories.ino}`;
}

function renameStories(before: ReturnType<typeof checkStoryFolders>, destinations: string[]) {
  if (before && before !== 'linked') checkLinks(destinations, new Set(['stories']), 'rename stories/');
  if (checkStoryFolders() !== before) {
    throw new Error('The stories/ folder changed during installation. Check the folder and run the Installer again.');
  }
  if (!before || before === 'linked') return false;
  try {
    fs.renameSync('stories', 'novels');
  } catch (error) {
    throw new Error(`Could not rename stories/ to novels/. Close programs using the folder, check that it is not locked, then run the Installer again. ${error}`);
  }
  return true;
}

export async function install(selectedTools: ToolKey[], options: InstallOptions) {
  const { lookup, onDiscovery, chooseCleanup, onCleanup, askConflict, onStart, onComplete } = options;
  let policy = options.policy;
  const root = process.cwd();
  const stories = checkStoryFolders();
  const version = packageVersion();
  const plan = installationPlan(selectedTools, version);
  const destinations = plan.flatMap(step => step.files.map(file => file.filePath));
  const { recognised, edited, policies, unknown, otherTools } = oldFiles(selectedTools, destinations);
  const unique = uniqueWrites(plan);
  onDiscovery({ unknown, otherTools });
  const backup = path.join('.novel-writer-backup', new Date().toISOString().replaceAll(':', '-'));
  // Codex policies that disable a retained skill belong to its upgrade.
  const candidates = [...recognised.keys(), ...edited.keys()].filter(file => !policies.has(file));
  const move = candidates.length && await chooseCleanup(candidates, backup);

  // Resolve every conflict before any changes, including moves and cache resets.
  const skippedFiles: string[] = [];
  if (!move) {
    for (const file of candidates) recognised.delete(file);
  }
  const copies = new Map<string, Buffer | string>();
  const steps = [];
  for (const { files, ...step } of unique) {
    const writes: Write[] = [];
    let skipped = 0;
    for (const file of files) {
      const { filePath, content } = file;
      const previous = snapshot(filePath, checkDestination(root, filePath, false));
      if (Buffer.isBuffer(previous) && previous.equals(Buffer.from(content))) continue;
      if (previous !== undefined && (typeof previous === 'string' || !isUnedited(filePath, previous))) {
        const action = policy ?? await askConflict(filePath);
        if (action === 'skip-all' || action === 'overwrite-all') policy = action;
        if (action === 'skip' || action === 'skip-all') {
          skippedFiles.push(filePath);
          skipped++;
          continue;
        }
        copies.set(filePath, previous);
      }
      writes.push({ ...file, previous });
    }
    steps.push({ ...step, writes, skipped });
  }

  // A retained skill keeps its invocation settings when the author skips it.
  for (const [policyFile, skill] of policies) {
    if (skippedFiles.includes(skill)) {
      recognised.delete(policyFile);
      if (edited.delete(policyFile)) skippedFiles.push(policyFile);
    }
  }
  let cleanupPolicy = options.policy;
  for (const [file, bytes] of edited) {
    const action = move || policies.has(file) ? cleanupPolicy ?? await askConflict(file, true) : 'skip';
    if (action === 'skip-all' || action === 'overwrite-all') cleanupPolicy = action;
    if (action === 'skip' || action === 'skip-all') skippedFiles.push(file);
    else recognised.set(file, bytes);
  }

  // Finish every prompt before checking settings or changing anything.
  const configs = new Map<ToolKey, ReturnType<typeof prepareMcpConfig>>();
  for (const { toolKey, writes } of steps) {
    for (const write of writes) checkWrite(root, write);
    if (lookup && toolKey) {
      configs.set(toolKey, prepareMcpConfig(toolKey, root, version));
      destinations.push(TOOLS[toolKey].settings);
    }
  }
  const missing = [];
  const agents = fs.lstatSync('AGENTS.md', { throwIfNoEntry: false });
  if (!agents) missing.push(['AGENTS.md', '']);
  if (selectedTools.includes('claude') && !fs.lstatSync('CLAUDE.md', { throwIfNoEntry: false })
    && (!agents?.isSymbolicLink() || fs.existsSync('AGENTS.md'))) {
    missing.push(['CLAUDE.md', '@AGENTS.md\n']);
  }
  destinations.push('AGENTS.md', 'CLAUDE.md');
  for (const [file] of missing) checkDestination(root, file);
  const cleanup = (recognised.size || copies.size) && checkCleanup(recognised, backup, destinations, copies);
  const renamed = renameStories(stories, destinations);
  try {
    if (lookup) resetMcpCache(root);
    if (cleanup) moveOldFiles(cleanup);
  } catch (error) {
    if (renamed) {
      try {
        if (fs.lstatSync('stories', { throwIfNoEntry: false })) throw new Error('stories/ already exists.');
        fs.renameSync('novels', 'stories');
      } catch (restoreError) {
        throw new Error(`${error} Could not restore novels/ to stories/. Check both folders. ${restoreError}`);
      }
    }
    throw error;
  }
  if (renamed) options.onRename();
  if (cleanup) onCleanup(recognised.size, backup, copies.size);
  for (const [file, content] of missing) {
    replaceFile(root, { filePath: file, content, previous: undefined });
  }
  for (const { toolKey, writes, skillCount, skipped } of steps) {
    const tool = toolKey && TOOLS[toolKey];
    if (tool) onStart(tool);
    for (const write of writes) replaceFile(root, write);
    const config = toolKey && configs.get(toolKey);
    if (config && !config.previous?.equals(Buffer.from(config.content))) replaceFile(root, config);
    onComplete({ tool, skillCount, copied: writes.length, skipped, settings: config && path.relative(root, config.filePath) });
  }
  return { skippedFiles, linked: stories === 'linked' };
}
