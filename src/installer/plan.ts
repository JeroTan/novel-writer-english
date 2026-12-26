import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { SRC_DIR } from './package.js';
import { renderCommand } from './render.js';
import { TOOLS, type Tool, type ToolKey } from './tools.js';

interface PlannedFile {
  filePath: string;
  content: string | Buffer;
  skip?: boolean;
}

interface InstallationStep {
  toolKey?: ToolKey;
  skillCount?: number;
  files: PlannedFile[];
}

function treeFiles(source: string, destination: string): PlannedFile[] {
  if (!fs.existsSync(source)) return [];
  return fs.readdirSync(source, { withFileTypes: true }).flatMap(entry => {
    const src = path.join(source, entry.name);
    const filePath = path.join(destination, entry.name);
    return entry.isDirectory() ? treeFiles(src, filePath) : [{ filePath, content: fs.readFileSync(src) }];
  });
}

function skillFiles(source: string, destination: string): PlannedFile[] {
  const file = path.join(source, 'SKILL.md');
  if (fs.existsSync(file)) {
    const { name } = matter.read(file).data;
    return treeFiles(source, path.join(destination, name));
  }
  return fs.readdirSync(source, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(entry => skillFiles(path.join(source, entry.name), destination));
}

function commandFiles(tool: Tool) {
  const source = path.join(SRC_DIR, 'commands');
  if (!fs.existsSync(source)) return [];
  return fs.readdirSync(source).filter(file => file.endsWith('.md')).flatMap(file =>
    renderCommand(tool, fs.readFileSync(path.join(source, file), 'utf8'))
  );
}

export function installationPlan(selectedTools: ToolKey[], version: string) {
  if (!fs.existsSync(SRC_DIR)) throw new Error(`Source directory not found: ${SRC_DIR}`);
  const plannedDirs = new Set<string>();
  const plan: InstallationStep[] = selectedTools.map(toolKey => {
    const tool = TOOLS[toolKey];
    if (plannedDirs.has(tool.dir)) return { toolKey, files: [] };
    plannedDirs.add(tool.dir);
    const commands = commandFiles(tool);
    const skills = skillFiles(path.join(SRC_DIR, 'skills'), path.join(tool.dir, 'skills'));
    const templates = treeFiles(path.join(SRC_DIR, 'templates'), path.join(tool.dir, 'templates'));
    const skillCount = skills.filter(file => path.basename(file.filePath) === 'SKILL.md').length;
    return { toolKey, skillCount, files: [...skills, ...commands, ...templates] };
  });

  const guide = path.join(SRC_DIR, 'NOVEL_WORKFLOW.md');
  if (fs.existsSync(guide)) {
    const content = fs.readFileSync(guide, 'utf8').replaceAll('__PACKAGE_VERSION__', version);
    plan.push({ files: [{ filePath: 'NOVEL_WORKFLOW.md', content }] });
  }
  return plan;
}
