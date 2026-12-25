import fs from 'node:fs';
import path from 'node:path';
import { checkDestination, replaceFile } from './write-file.js';
import { installMcpConfig, prepareMcpConfig, resetMcpCache } from './mcp-config.js';
import { installationPlan } from './plan.js';
import { TOOLS } from './tools.js';

export function packageVersion() {
  return JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
}

export async function install(selectedTools, { policy, askConflict, onStart, onComplete }) {
  const root = process.cwd();
  const version = packageVersion();
  const plan = installationPlan(selectedTools, version);
  for (const { toolKey, files } of plan) {
    for (const { filePath } of files) checkDestination(root, filePath, policy === 'overwrite');
    if (toolKey) prepareMcpConfig(toolKey, root, version);
  }
  resetMcpCache(root);

  let kept = 0;
  for (const { toolKey, files, skillCount } of plan) {
    const tool = TOOLS[toolKey];
    if (tool) onStart(tool);
    let copied = 0;
    for (const { filePath, content } of files) {
      if (fs.lstatSync(filePath, { throwIfNoEntry: false })) {
        const action = policy ?? await askConflict(filePath);
        if (action === 'skip-all' || action === 'overwrite-all') policy = action;
        if (action === 'skip' || action === 'skip-all') {
          kept++;
          continue;
        }
      }
      replaceFile(root, filePath, content);
      copied++;
    }
    // An Author may have saved settings while a conflict prompt was open.
    const settings = tool && path.relative(root, installMcpConfig(toolKey, root, version));
    onComplete({ tool, skillCount, copied, skipped: files.length - copied, settings });
  }
  return kept;
}
