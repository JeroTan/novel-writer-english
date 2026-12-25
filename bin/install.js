#!/usr/bin/env node

import { checkbox, select } from '@inquirer/prompts';
import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeProjectRoot } from '../src/installer/mcp-config.js';
import { install, packageVersion } from '../src/installer/install.js';
import { TOOLS } from '../src/installer/tools.js';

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

function askConflict(filePath) {
  return select({
    message: `Conflict: ${filePath} already exists. What should I do?`,
    choices: [
      { name: 'Overwrite', value: 'overwrite' },
      { name: 'Skip', value: 'skip' },
      { name: 'Overwrite all remaining', value: 'overwrite-all' },
      { name: 'Skip all remaining', value: 'skip-all' },
    ],
  });
}

function reportInstallation({ tool, skillCount, copied, skipped, settings }) {
  if (tool) {
    success(`${tool.name}: ${skillCount} Novel Skills, ${copied} files copied, ${skipped} skipped`);
    success(`${tool.name}: novel-writer MCP configured in ${settings}`);
    log('');
  } else if (copied) {
    success('NOVEL_WORKFLOW.md copied');
  }
}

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
  const requestedTools = process.env.NOVEL_WRITER_TOOLS
    ?.split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);
  const invalidTools = requestedTools?.filter(tool => !Object.hasOwn(TOOLS, tool)) || [];
  if (invalidTools.length > 0) throw new Error(`Unknown NOVEL_WRITER_TOOLS value(s): ${invalidTools.join(', ')}`);

  if (!requestedTools?.length && !interactive) {
    throw new Error('Set NOVEL_WRITER_TOOLS to select tools when running without a terminal.');
  }

  const selectedTools = requestedTools?.length
    ? [...new Set(requestedTools)]
    : await checkbox({
      message: 'Which AI tools do you want to install the workflow for?',
      choices: Object.entries(TOOLS).map(([value, tool]) => ({
        name: `${tool.name} (${tool.dir}/)`, value, checked: true,
      })),
      required: true,
    });

  if (selectedTools.length === 0) {
    log(chalk.yellow('\nNo tools selected. Exiting.'));
    process.exit(0);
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

  const kept = await install(selectedTools, {
    policy, askConflict, onComplete: reportInstallation,
    onStart: tool => header(`Installing for ${tool.name}...`),
  });

  header('✅ Installation complete!');
  if (!interactive || kept) {
    log(`Kept ${kept} existing file${kept === 1 ? '' : 's'}.`);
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
  const start = selectedTools.includes('codex') ? '/novel-constitution ($novel-constitution in Codex CLI)' : '/novel-constitution';
  log(`  3. Start with ${start}. See NOVEL_WORKFLOW.md for tool help.`);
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
    await runMcpServer({ projectRoot, version: packageVersion() });
    return;
  }

  await main();
}

// npm can invoke the entry through a symlink on older Node versions.
if (import.meta.main ?? (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))) {
  run().catch(err => {
    error(err.message);
    process.exit(1);
  });
}
