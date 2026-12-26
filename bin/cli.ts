import { checkbox, confirm, select } from '@inquirer/prompts';
import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';
import { decodeProjectRoot, olderLookups } from '../src/installer/mcp-config.js';
import { linkedStories } from '../src/installer/story-folders.js';
import { packageVersion } from '../src/installer/package.js';
import { install, type ConflictChoice, type InstallationReport } from '../src/installer/install.js';
import { TOOLS, isToolKey } from '../src/installer/tools.js';

function log(msg: string) {
  console.log(chalk.white(msg));
}

function success(msg: string) {
  console.log(chalk.green(`✓ ${msg}`));
}

function warn(msg: string) {
  console.log(chalk.yellow(`⚠ ${msg}`));
}

function error(msg: string) {
  console.log(chalk.red(`✗ ${msg}`));
}

function header(msg: string) {
  console.log(chalk.cyan.bold(`\n${msg}`));
  console.log(chalk.cyan('─'.repeat(msg.length)));
}

function askConflict(filePath: string, retired = false) {
  return select<ConflictChoice>({
    message: retired
      ? `Conflict: ${filePath} differs from the old installation. What should I do?`
      : `Conflict: ${filePath} already exists. What should I do?`,
    choices: [
      { name: retired ? 'Move to backup' : 'Overwrite', value: 'overwrite' },
      { name: 'Skip', value: 'skip' },
      { name: retired ? 'Move all remaining old files to backup' : 'Overwrite all remaining', value: 'overwrite-all' },
      { name: retired ? 'Skip all remaining old files' : 'Skip all remaining', value: 'skip-all' },
    ],
  });
}

function reportInstallation({ tool, skillCount, copied, skipped, settings }: InstallationReport) {
  if (tool) {
    success(skillCount === undefined
      ? `${tool.name}: using the shared workflow in ${tool.dir}/`
      : `${tool.name}: ${skillCount} Novel Skills, ${copied} files copied, ${skipped} skipped`);
    if (settings) success(`${tool.name}: novel-writer MCP configured in ${settings}`);
    log('');
  } else if (copied) {
    success('NOVEL_WORKFLOW.md copied');
  }
}

function answer<T extends string>(name: string, choices: T[]) {
  const value = process.env[name]?.trim().toLowerCase();
  const match = choices.find(choice => choice === value);
  if (value && !match) throw new Error(`${name} must be ${choices.join(' or ')}.`);
  return match;
}

async function main() {
  header('📖 Novel Writer English — Installer');
  log('');
  log('This will install the AI-assisted novel writing workflow into your project.');
  log('Select which AI tools you want to configure:');
  log('');

  const choice = answer('NOVEL_WRITER_CONFLICTS', ['skip', 'overwrite']);
  const cleanup = answer('NOVEL_WRITER_CLEANUP', ['yes', 'no']);
  const mcp = answer('NOVEL_WRITER_MCP', ['yes', 'no']);
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  const policy = choice ?? (interactive ? undefined : 'skip');
  const requestedTools = process.env.NOVEL_WRITER_TOOLS
    ?.split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);
  const invalidTools = requestedTools?.filter(tool => !isToolKey(tool)) || [];
  if (invalidTools.length > 0) throw new Error(`Unknown NOVEL_WRITER_TOOLS value(s): ${invalidTools.join(', ')}`);

  if (!requestedTools?.length && !interactive) {
    throw new Error('Set NOVEL_WRITER_TOOLS to select tools when running without a terminal.');
  }

  const selectedTools = requestedTools?.length
    ? [...new Set(requestedTools.filter(isToolKey))]
    : await checkbox({
      message: 'Which AI tools do you want to install the workflow for?',
      choices: Object.keys(TOOLS).filter(isToolKey).map(value => ({
        name: `${TOOLS[value].name} (${TOOLS[value].dir}/)`, value, checked: TOOLS[value].checked ?? true,
      })),
      required: true,
    });

  if (selectedTools.length === 0) {
    log(chalk.yellow('\nNo tools selected. Exiting.'));
    process.exit(0);
  }

  const lookup = mcp ? mcp === 'yes' : !interactive || await confirm({
    message: 'Add or update Story Lookup? It lets your AI agent look up your characters, places, glossary and chapters directly instead of searching through files. It is read-only and never changes your story.',
    default: true,
  });

  const existingTools = selectedTools.filter(tool =>
    fs.existsSync(TOOLS[tool].dir)
  );

  if (existingTools.length > 0) {
    const names = existingTools.map(t => TOOLS[t].name).join(', ');
    warn(`Existing directories found for: ${names}`);
    log('');
  }

  const selectedDirs = new Set(selectedTools.map(key => TOOLS[key].dir));
  for (const entry of fs.readdirSync('.', { withFileTypes: true })) {
    const dir = entry.name.toLowerCase();
    if (selectedDirs.has(dir) && (entry.isSymbolicLink() || (entry.isDirectory() && dir !== entry.name))) {
      warn(`Older files in ${entry.name}/ were not checked because the folder is linked or uses different capitalization.`);
    }
  }

  header('📦 Installing workflow...');

  const invocation = (name: string) => selectedTools.includes('codex') ? `/${name} ($${name} in Codex CLI)` : `/${name}`;
  const { skippedFiles, linked } = await install(selectedTools, {
    lookup, policy, askConflict, onComplete: reportInstallation,
    onDiscovery({ unknown, otherTools }) {
      for (const name of otherTools) {
        log(`Found older files for ${name}. Run the Installer again with that tool selected and it will offer to tidy them up.`);
      }
      if (unknown.length) {
        warn('These files were not recognised and will be left in place.');
        for (const file of unknown) log(`  ${file}`);
      }
    },
    async chooseCleanup(files, backup) {
      log('Found files from an older installation:');
      for (const file of files) log(`  ${file}`);
      log(`Cleanup moves these files, including any edits, to ${backup}/ with their paths intact. It does not delete them.`);
      if (cleanup === 'yes') return true;
      if (!cleanup && interactive && await confirm({ message: 'Move these files to the backup?', default: true })) return true;
      warn('Leaving the listed files in place. Any old commands remain available. Run the Installer again with NOVEL_WRITER_CLEANUP=yes to move them.');
      return false;
    },
    onCleanup(count, backup, copies) {
      if (count) success(`Moved ${count} file${count === 1 ? '' : 's'} to ${backup}/`);
      if (copies) success(`Saved ${copies} edited file${copies === 1 ? '' : 's'} in ${backup}/ before replacement.`);
    },
    onRename: () => success(`Renamed stories/ to novels/. Run ${invocation('novel-update-alignment')} for each novel to update its files.`),
    onStart: tool => header(`Installing for ${tool.name}...`),
  });

  header('✅ Installation complete!');
  if (linked) warn(linkedStories);
  const kept = skippedFiles.length;
  const outdatedGuide = skippedFiles.includes('NOVEL_WORKFLOW.md');
  if (kept) {
    log(`Kept ${kept} existing file${kept === 1 ? '' : 's'}.`);
  }
  log('');
  log('Installed for:');
  for (const toolKey of selectedTools) {
    const tool = TOOLS[toolKey];
    log(`  ${chalk.green('✓')} ${tool.name} → ./${tool.dir}/`);
  }
  log('');
  if (!lookup) {
    log('Story Lookup was not added.');
    for (const tool of olderLookups(selectedTools, packageVersion())) {
      warn(`Story Lookup in ${path.normalize(tool.settings)} still reads stories/ until updated. Run the Installer again for ${tool.name} and choose Yes for Story Lookup.`);
    }
  }
  if (skippedFiles.length) {
    warn('These skipped files may not match 2.0. Review them before using the new workflow.');
    for (const file of skippedFiles) log(`  ${file}`);
  }
  if (outdatedGuide) {
    warn('Kept your existing NOVEL_WORKFLOW.md. It may list old command names.');
    log('For the current guide, run the Installer again and choose Overwrite for NOVEL_WORKFLOW.md.');
  }
  log('Next steps:');
  log('  1. Open your project in the selected AI tool');
  log(lookup
    ? '  2. Restart the tool to load the skills and Story Lookup.'
    : '  2. Restart the tool to load the skills.');
  log(`  3. Start with ${invocation('novel-specify')}. Use ${invocation('novel-guide-me')} for help.`);
  if (!outdatedGuide) log('See NOVEL_WORKFLOW.md for tool help.');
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

export function start() {
  run().catch((err: unknown) => {
    error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
