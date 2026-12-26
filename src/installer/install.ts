import fs from 'node:fs';
import path from 'node:path';
import { checkDestination, replaceFile } from './write-file.js';
import { installMcpConfig, prepareMcpConfig, resetMcpCache } from './mcp-config.js';
import { oldFiles, checkCleanup, moveOldFiles } from './cleanup.js';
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
  askConflict(filePath: string): Promise<ConflictChoice>;
  onStart(tool: Tool): void;
  onComplete(report: InstallationReport): void;
}

function guideMatches(filePath: string, content: string | Buffer, existing?: fs.Stats) {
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
  const cleanup = move && checkCleanup(recognised, backup, destinations);
  if (lookup) resetMcpCache(root);
  if (cleanup) {
    moveOldFiles(cleanup);
    onCleanup(recognised.size, backup);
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
