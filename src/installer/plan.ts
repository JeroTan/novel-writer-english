import fs from 'node:fs';
import path from 'node:path';
import { SRC_DIR } from './package.js';
import { renderSkill, sharedHint } from './render.js';
import { TOOLS, type Tool, type ToolKey } from './tools.js';

interface PlannedFile {
  filePath: string;
  content: string;
}

interface InstallationStep {
  toolKey?: ToolKey;
  skillCount?: number;
  files: PlannedFile[];
}

// A destination may not exist yet. Resolve the closest existing parent,
// leaving a final file link alone because installation replaces that entry.
function destination(file: string) {
  let parent = path.dirname(file);
  while (!fs.existsSync(parent)) parent = path.dirname(parent);
  return path.join(fs.realpathSync.native(parent), path.relative(parent, file));
}

export function uniqueWrites(plan: InstallationStep[]) {
  const seen = new Map<string, PlannedFile>();
  const duplicates = new Set<PlannedFile>();
  for (const { files } of plan) {
    for (const file of files) {
      const target = destination(file.filePath);
      const first = seen.get(target);
      if (!first) seen.set(target, file);
      else if (first.content === file.content || first.content.replace(sharedHint, '') === file.content) {
        duplicates.add(file);
      } else if (file.content.replace(sharedHint, '') === first.content) {
        duplicates.add(first);
        seen.set(target, file);
      } else {
        throw new Error(`${first.filePath} and ${file.filePath} need different content but point to the same file. Use separate tool folders and run the Installer again.`);
      }
    }
  }
  return plan.map(step => ({ ...step, files: step.files.filter(file => !duplicates.has(file)) }));
}

function treeFiles(tool: Tool, folder: string): PlannedFile[] {
  return fs.readdirSync(path.join(SRC_DIR, folder), { withFileTypes: true }).flatMap(entry => {
    const relative = path.join(folder, entry.name);
    if (entry.isDirectory()) return treeFiles(tool, relative);
    const filePath = path.join(tool.dir, relative);
    const content = fs.readFileSync(path.join(SRC_DIR, relative), 'utf8').replaceAll('[user_agent]', tool.dir);
    return entry.name === 'SKILL.md' ? renderSkill(tool, filePath, content) : [{ filePath, content }];
  });
}

export function installationPlan(selectedTools: ToolKey[], version: string) {
  if (!fs.existsSync(SRC_DIR)) throw new Error(`Source directory not found: ${SRC_DIR}`);
  const plannedDirs = new Set<string>();
  const plan: InstallationStep[] = selectedTools.map(toolKey => {
    const tool = TOOLS[toolKey];
    if (plannedDirs.has(tool.dir)) return { toolKey, files: [] };
    plannedDirs.add(tool.dir);
    const files = ['skills', 'information', 'templates'].flatMap(folder => treeFiles(tool, folder));
    const skillCount = files.filter(file => path.basename(file.filePath) === 'SKILL.md').length;
    return { toolKey, skillCount, files };
  });

  const guide = path.join(SRC_DIR, 'NOVEL_WORKFLOW.md');
  if (fs.existsSync(guide)) {
    const content = fs.readFileSync(guide, 'utf8').replaceAll('__PACKAGE_VERSION__', version);
    plan.push({ files: [{ filePath: 'NOVEL_WORKFLOW.md', content }] });
  }
  return plan;
}
