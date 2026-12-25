#!/usr/bin/env node

import { checkbox, confirm, select } from '@inquirer/prompts';
import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';
import matter from 'gray-matter';
import { stringify as stringifyToml } from 'smol-toml';
import { fileURLToPath } from 'url';
import { checkDestination, replaceFile } from '../src/installer/write-file.js';
import { decodeProjectRoot, installMcpConfig, prepareMcpConfig, resetMcpCache } from '../src/installer/mcp-config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Configuration ───────────────────────────────────────────────────────────

const TOOLS = {
  claude: {
    name: 'Claude Code',
    dir: '.claude',
    commandsDir: 'commands',
    skillsDir: 'skills',
    templatesDir: 'templates',
    commandsFormat: 'md',
  },
  opencode: {
    name: 'OpenCode',
    dir: '.opencode',
    commandsDir: 'commands/novel',
    skillsDir: 'skills',
    templatesDir: 'templates',
    commandsFormat: 'md',
  },
  gemini: {
    name: 'Gemini CLI',
    dir: '.gemini',
    commandsDir: 'commands/novel',
    skillsDir: 'skills',
    templatesDir: 'templates',
    commandsFormat: 'toml',
  },
  codex: {
    name: 'Codex CLI',
    dir: '.agents',
    commandsDir: null,
    skillsDir: 'skills',
    templatesDir: 'templates',
    commandsFormat: null,
  },
};

const SRC_DIR = path.join(__dirname, '..', 'src');
const PACKAGE_JSON = fs.readJsonSync(path.join(__dirname, '..', 'package.json'));

// ─── Helpers ─────────────────────────────────────────────────────────────────

function log(msg) {
  console.log(chalk.white(msg));
}

function success(msg) {
  console.log(chalk.green(`✓ ${msg}`));
}

function warn(msg) {
  console.log(chalk.yellow(`⚠ ${msg}`));
}

function error(msg) {
  console.log(chalk.red(`✗ ${msg}`));
}

function header(msg) {
  console.log(chalk.cyan.bold(`\n${msg}`));
  console.log(chalk.cyan('─'.repeat(msg.length)));
}

// ─── TOML Conversion ─────────────────────────────────────────────────────────

function mdToToml(mdContent, filename) {
  const parsed = matter(mdContent);
  const description = parsed.data.description || `Novel writer: ${filename.replace('.md', '')}`;
  const prompt = parsed.content.trim();

  return stringifyToml({ description, prompt });
}

function mdCommandToSkill(mdContent, filename) {
  const parsed = matter(mdContent);
  const commandName = parsed.data.name || filename.replace('.md', '');
  const commandDescription = parsed.data.description || `Run the /${commandName} novel workflow command.`;
  const prompt = parsed.content.trim();
  const description = `Use when user types /${commandName} or asks for this novel workflow command. ${commandDescription}`;
  const body = `# /${commandName}

Treat text after \`/${commandName}\` as \`$ARGUMENTS\`.

${prompt}
`;

  return matter.stringify(body, {
    name: commandName,
    description,
  });
}

// ─── Conflict Resolution ────────────────────────────────────────────────────

function createConflictPolicy(choice) {
  let kept = 0;

  async function shouldWrite(destPath) {
    if (!fs.lstatSync(destPath, { throwIfNoEntry: false })) return true;
    const action = choice ?? await select({
      message: `Conflict: ${path.relative(process.cwd(), destPath)} already exists. What should I do?`,
      choices: [
        { name: 'Overwrite', value: 'overwrite' },
        { name: 'Skip', value: 'skip' },
        { name: 'Overwrite all remaining', value: 'overwrite-all' },
        { name: 'Skip all remaining', value: 'skip-all' },
      ],
    });

    if (action === 'skip-all' || action === 'overwrite-all') choice = action;
    if (action === 'skip' || action === 'skip-all') {
      kept++;
      return false;
    }
    return true;
  }

  return { shouldWrite, get kept() { return kept; } };
}

// ─── Installation plan ──────────────────────────────────────────────────────

function treeFiles(source, destination) {
  if (!fs.existsSync(source)) return [];
  return fs.readdirSync(source, { withFileTypes: true }).flatMap(entry => {
    const src = path.join(source, entry.name);
    const filePath = path.join(destination, entry.name);
    return entry.isDirectory() ? treeFiles(src, filePath) : [{ filePath, content: fs.readFileSync(src) }];
  });
}

function commandFiles(toolKey, tool) {
  const source = path.join(SRC_DIR, 'commands');
  if (!fs.existsSync(source)) return [];
  return fs.readdirSync(source).filter(file => file.endsWith('.md')).map(file => {
    const name = path.basename(file, '.md');
    const markdown = fs.readFileSync(path.join(source, file), 'utf8');
    if (toolKey === 'codex') {
      return {
        filePath: path.join(tool.dir, tool.skillsDir, 'commands', name, 'SKILL.md'),
        content: mdCommandToSkill(markdown, file),
      };
    }
    const dir = path.join(tool.dir, tool.commandsDir);
    if (tool.commandsFormat === 'toml') {
      return { filePath: path.join(dir, `${name}.toml`), content: mdToToml(markdown, file) };
    }
    // OpenCode's command search is obstructed by the frontmatter name.
    const content = toolKey === 'opencode' ? markdown.replace(/^name: .*\n/m, '') : markdown;
    return { filePath: path.join(dir, file), content };
  });
}

function installationPlan(selectedTools) {
  const plan = selectedTools.map(toolKey => {
    const tool = TOOLS[toolKey];
    const commands = commandFiles(toolKey, tool);
    const skills = treeFiles(path.join(SRC_DIR, 'skills'), path.join(tool.dir, tool.skillsDir));
    const templates = treeFiles(path.join(SRC_DIR, 'templates'), path.join(tool.dir, tool.templatesDir));
    const files = toolKey === 'codex' ? [...skills, ...commands] : [...commands, ...skills];
    return { toolKey, files: [...files, ...templates] };
  });

  const guide = path.join(SRC_DIR, 'NOVEL_WORKFLOW.md');
  if (fs.existsSync(guide)) {
    const content = fs.readFileSync(guide, 'utf8').replaceAll('__PACKAGE_VERSION__', PACKAGE_JSON.version);
    plan.push({ files: [{ filePath: 'NOVEL_WORKFLOW.md', content }] });
  }
  return plan;
}

// ─── Main Installer ──────────────────────────────────────────────────────────

async function main() {
  header('📖 Novel Writer English — Installer');
  log('');
  log('This will install the AI-assisted novel writing workflow into your project.');
  log('Select which AI tools you want to configure:');
  log('');

  const choice = process.env.NOVEL_WRITER_CONFLICTS?.trim().toLowerCase() || undefined;
  if (choice !== undefined && !['skip', 'overwrite'].includes(choice)) {
    throw new Error('NOVEL_WRITER_CONFLICTS must be skip or overwrite.');
  }
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  const policy = choice ?? (interactive ? undefined : 'skip');
  const conflicts = createConflictPolicy(policy);

  const requestedTools = process.env.NOVEL_WRITER_TOOLS
    ?.split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);
  const invalidTools = requestedTools?.filter(tool => !TOOLS[tool]) || [];
  if (invalidTools.length > 0) throw new Error(`Unknown NOVEL_WRITER_TOOLS value(s): ${invalidTools.join(', ')}`);

  if (!requestedTools?.length && !interactive) {
    throw new Error('Set NOVEL_WRITER_TOOLS to select tools when running without a terminal.');
  }

  const selectedTools = requestedTools?.length
    ? [...new Set(requestedTools)]
    : await checkbox({
      message: 'Which AI tools do you want to install the workflow for?',
      choices: [
        { name: 'Claude Code (.claude/)', value: 'claude', checked: true },
        { name: 'Gemini CLI (.gemini/)', value: 'gemini', checked: true },
        { name: 'OpenCode (.opencode/)', value: 'opencode', checked: true },
        { name: 'Codex CLI (.agents/)', value: 'codex', checked: true },
      ],
      required: true,
    });

  if (selectedTools.length === 0) {
    log(chalk.yellow('\nNo tools selected. Exiting.'));
    process.exit(0);
  }

  if (!fs.existsSync(SRC_DIR)) {
    error(`Source directory not found: ${SRC_DIR}`);
    error('Make sure you are running this from the novel-writer-english package directory.');
    process.exit(1);
  }

  const existingTools = selectedTools.filter(tool =>
    fs.existsSync(TOOLS[tool].dir)
  );

  if (existingTools.length > 0) {
    const names = existingTools.map(t => TOOLS[t].name).join(', ');
    warn(`Existing directories found for: ${names}`);
    log('');
  }

  header('📦 Installing workflow...');

  const root = process.cwd();
  const plan = installationPlan(selectedTools);
  for (const { toolKey, files } of plan) {
    for (const { filePath } of files) checkDestination(root, filePath, policy === 'overwrite');
    if (toolKey) prepareMcpConfig(toolKey, root, PACKAGE_JSON.version);
  }
  resetMcpCache(root);

  for (const { toolKey, files } of plan) {
    const tool = TOOLS[toolKey];
    if (tool) header(`Installing for ${tool.name}...`);
    let copied = 0;
    for (const { filePath, content } of files) {
      if (await conflicts.shouldWrite(filePath)) {
        replaceFile(root, filePath, content);
        copied++;
      }
    }
    if (tool) {
      success(`${tool.name}: ${copied} files copied, ${files.length - copied} skipped`);
      // An Author may have saved settings while a conflict prompt was open.
      const mcpConfigPath = installMcpConfig(toolKey, root, PACKAGE_JSON.version);
      success(`${tool.name}: novel-writer MCP configured in ${path.relative(root, mcpConfigPath)}`);
      log('');
    } else if (copied) {
      success('NOVEL_WORKFLOW.md copied');
    }
  }

  header('✅ Installation complete!');
  if (!interactive || conflicts.kept) {
    log(`Kept ${conflicts.kept} existing file${conflicts.kept === 1 ? '' : 's'}.`);
  }
  log('');
  log('Installed for:');
  for (const toolKey of selectedTools) {
    const tool = TOOLS[toolKey];
    log(`  ${chalk.green('✓')} ${tool.name} → ./${tool.dir}/`);
  }
  log('');
  log('Next steps:');
  log('  1. Open your project in the selected AI tool');
  log('  2. Restart the tool so commands, skills, and MCP tools are discovered');
  log('  3. Start with /constitution; see NOVEL_WORKFLOW.md for tool help');
  log('');
  log('For more info: https://github.com/JeroTan/novel-writer-english');
  log('');
}

async function run() {
  if (process.argv[2] === 'mcp') {
    const rootIndex = process.argv.indexOf('--project-root');
    const encodedRootIndex = process.argv.indexOf('--project-root-base64');
    if (rootIndex >= 0 && !process.argv[rootIndex + 1]) throw new Error('--project-root requires a path.');
    if (encodedRootIndex >= 0 && !process.argv[encodedRootIndex + 1]) throw new Error('--project-root-base64 requires a value.');

    let projectRoot;
    if (encodedRootIndex >= 0) {
      projectRoot = decodeProjectRoot(process.argv[encodedRootIndex + 1]);
    } else {
      projectRoot = rootIndex >= 0 ? path.resolve(process.argv[rootIndex + 1]) : process.cwd();
    }

    const { runMcpServer } = await import('./mcp-server.js');
    await runMcpServer({ projectRoot, version: PACKAGE_JSON.version });
    return;
  }

  await main();
}

run().catch(err => {
  error(err.message);
  process.exit(1);
});
