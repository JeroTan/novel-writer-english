import fs from 'fs-extra';
import { TOOLS, type ToolKey } from './tools.js';
import { checkDestination, replaceFile } from './write-file.js';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { applyEdits, modify, parse, type ParseError } from 'jsonc-parser';
import { parse as parseToml } from 'smol-toml';

const SERVER_NAME = 'novel-writer';
const TOML_START = '# >>> novel-writer-english MCP >>>';
const TOML_END = '# <<< novel-writer-english MCP <<<';
const CACHE_NAMESPACE = 'novel-writer-english-mcp';

export function olderLookups(selected: ToolKey[], version: string) {
  const folders = new Set(selected.map(key => TOOLS[key].dir));
  return Object.values(TOOLS).filter(tool => {
    if (!folders.has(tool.dir)) return false;
    try {
      const file = fs.realpathSync.native(tool.settings);
      if (!checkDestination(fs.realpathSync.native('.'), file, false)?.isFile()) return false;
      const source = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
      const config = tool === TOOLS.codex ? parseToml(source) : parse(source);
      const server = config.mcp_servers?.[SERVER_NAME] ?? config.mcpServers?.[SERVER_NAME]
        ?? config.mcp?.[SERVER_NAME] ?? config.mcp?.servers?.[SERVER_NAME];
      const args: unknown = server?.args ?? server?.command;
      return Array.isArray(args) && args.some(arg => typeof arg === 'string'
        && arg.startsWith('novel-writer-english@') && arg !== `novel-writer-english@${version}`);
    } catch {
      // Declining Story Lookup must also work with unreadable or invalid settings.
      return false;
    }
  });
}

export function encodeProjectRoot(projectRoot: string) {
  return Buffer.from(path.resolve(projectRoot), 'utf8').toString('base64url');
}

export function decodeProjectRoot(encodedRoot: string) {
  if (typeof encodedRoot !== 'string' || !/^[A-Za-z0-9_-]+$/.test(encodedRoot)) {
    throw new Error('--project-root-base64 is invalid.');
  }

  const decodedRoot = Buffer.from(encodedRoot, 'base64url').toString('utf8');
  if (!decodedRoot
    || Buffer.from(decodedRoot, 'utf8').toString('base64url') !== encodedRoot
    || !path.isAbsolute(decodedRoot)) {
    throw new Error('--project-root-base64 must encode an absolute project path.');
  }

  return path.resolve(decodedRoot);
}

export function getMcpCachePath(projectRoot: string, platform = process.platform) {
  const boundProjectRoot = path.resolve(projectRoot);
  const cacheKeySource = platform === 'win32' ? boundProjectRoot.toLowerCase() : boundProjectRoot;
  const cacheKey = createHash('sha256').update(cacheKeySource).digest('hex').slice(0, 16);
  return path.join(os.tmpdir(), CACHE_NAMESPACE, cacheKey);
}

export function resetMcpCache(projectRoot: string, platform = process.platform) {
  const namespaceRoot = path.resolve(os.tmpdir(), CACHE_NAMESPACE);
  const cachePath = path.resolve(getMcpCachePath(projectRoot, platform));
  const relative = path.relative(namespaceRoot, cachePath);

  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Refusing to reset MCP cache outside ${namespaceRoot}.`);
  }

  for (const dir of [namespaceRoot, cachePath]) {
    const entry = fs.lstatSync(dir, { throwIfNoEntry: false });
    if (entry && !entry.isDirectory()) {
      throw new Error(`Cannot reset the lookup cache. Expected a folder without links at ${dir}.`);
    }
  }
  fs.removeSync(cachePath);
  fs.ensureDirSync(cachePath);
  return cachePath;
}

export function buildMcpCommand(version: string, platform = process.platform, projectRoot = process.cwd()) {
  const packageSpec = `novel-writer-english@${version}`;
  const boundProjectRoot = path.resolve(projectRoot);
  const encodedProjectRoot = encodeProjectRoot(boundProjectRoot);
  const cachePath = getMcpCachePath(boundProjectRoot, platform);
  const args = [
    '--yes',
    '--quiet',
    '--prefer-online',
    '--cache',
    cachePath,
    packageSpec,
    'mcp',
    '--project-root-base64',
    encodedProjectRoot,
  ];

  if (platform === 'win32') {
    return { command: 'cmd', args: ['/c', 'npx', ...args], cwd: boundProjectRoot };
  }

  return { command: 'npx', args, cwd: boundProjectRoot };
}

function parseJsonc(source: string) {
  const errors: ParseError[] = [];
  const config: unknown = parse(source, errors, { allowTrailingComma: true });
  if (errors.length || !config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Expected a valid JSON/JSONC settings object.');
  }
  return config;
}

function editJsonc(source: string, propertyPath: string[], value: unknown) {
  const edits = modify(source, propertyPath, value, {
    formattingOptions: { insertSpaces: true, tabSize: 2, eol: '\n' },
  });
  return applyEdits(source, edits);
}

type McpCommand = ReturnType<typeof buildMcpCommand>;

function mergeJsonc(toolKey: ToolKey, source: string, command: McpCommand) {
  if (!source.trim()) source = '{}\n';
  const config = parseJsonc(source);
  const openCode = toolKey === 'opencode';
  const group = openCode ? 'mcp' : 'mcpServers';
  const location = [group, SERVER_NAME];
  const servers = (config as Record<string, Record<string, unknown>>)[group];
  const legacy = openCode && servers?.servers;
  let existing = servers?.[SERVER_NAME];
  if (legacy && typeof legacy === 'object' && SERVER_NAME in legacy) {
    if (existing !== undefined) throw new Error('Found two novel-writer entries in mcp and mcp.servers. Keep one and run the Installer again.');
    existing = legacy[SERVER_NAME];
    source = editJsonc(source, Object.keys(legacy).length === 1 ? ['mcp', 'servers'] : ['mcp', 'servers', SERVER_NAME], undefined);
    source = editJsonc(source, location, existing);
  }
  const launch = openCode
    ? { command: [command.command, ...command.args], cwd: command.cwd }
    : { command: command.command, args: command.args };
  if (existing === undefined) {
    if (openCode) return editJsonc(source, location, { type: 'local', ...launch, enabled: true });
    if (toolKey === 'gemini') return editJsonc(source, location, { ...command, timeout: 30000, trust: false });
    return editJsonc(source, location, launch);
  }
  if (!existing || typeof existing !== 'object' || Array.isArray(existing)) throw new Error('Expected a novel-writer settings object.');
  if (toolKey === 'gemini' || 'cwd' in existing) launch.cwd = command.cwd;
  for (const [key, value] of Object.entries(launch)) source = editJsonc(source, [...location, key], value);
  return source;
}

function trailingComment(statement: string) {
  for (const { index } of statement.matchAll(/#/g)) {
    try {
      parseToml(statement.slice(0, index));
      return statement.slice(index);
    } catch {
      // A hash inside a string or multiline value does not end the declaration.
    }
  }
  return '';
}

function mergeCodex(source: string, command: McpCommand) {
  const config = parseToml(source);
  const settings = typeof config.mcp_servers === 'object' && SERVER_NAME in config.mcp_servers
    ? config.mcp_servers[SERVER_NAME] : undefined;
  if (settings !== undefined && (typeof settings !== 'object' || Array.isArray(settings))) throw new Error('Expected a novel-writer TOML table.');
  const fields = new Map(Object.entries(command).map(([key, value]) => [key, JSON.stringify(value)]));
  const kept = [];
  let inServer = false;
  let found = false;

  // Parse whole declarations so headers inside multiline values stay untouched.
  let statement = '';
  for (const line of source.split(/(?<=\n)/)) {
    statement += line;
    let parsed;
    try {
      parsed = parseToml(statement);
    } catch {
      continue;
    }
    const trimmed = statement.trim();
    if (trimmed.startsWith('[')) {
      const servers = parsed.mcp_servers;
      const entry = typeof servers === 'object' && SERVER_NAME in servers && servers[SERVER_NAME];
      inServer = !!entry && typeof entry === 'object' && Object.keys(entry).length === 0;
      if (inServer) {
        found = true;
        if (!statement.endsWith('\n')) statement += '\n';
        for (const [key, value] of fields) {
          if (!settings || !Object.hasOwn(settings, key)) statement += `${key} = ${value}\n`;
        }
      }
    } else if (inServer) {
      const key = Object.keys(parsed)[0];
      if (fields.has(key)) {
        const comment = trailingComment(statement);
        statement = `${key} = ${fields.get(key)}` + (comment ? ' ' + comment : '\n');
      }
    }
    kept.push(statement);
    statement = '';
  }
  if (statement) throw new Error('Cannot safely separate Codex settings.');
  if (!found) {
    if (source && !source.endsWith('\n')) kept.push('\n');
    kept.push(`${TOML_START}\n[mcp_servers.${SERVER_NAME}]\n`);
    for (const [key, value] of fields) kept.push(`${key} = ${value}\n`);
    if (!settings) kept.push('enabled = true\n');
    kept.push(TOML_END + '\n');
  }
  const updated = kept.join('');
  try {
    parseToml(updated);
  } catch {
    throw new Error(
      `Cannot add [mcp_servers.${SERVER_NAME}] to this TOML. Remove any existing ${SERVER_NAME} entry, `
      + 'convert other mcp_servers entries to separate [mcp_servers.name] tables, then run the Installer again.'
    );
  }
  return updated;
}

export function prepareMcpConfig(toolKey: ToolKey, projectRoot: string, version: string, platform = process.platform) {
  if (!Object.hasOwn(TOOLS, toolKey)) throw new Error(`Unsupported MCP configuration target: ${toolKey}`);
  const filePath = path.resolve(projectRoot, TOOLS[toolKey].settings);
  const command = buildMcpCommand(version, platform, projectRoot);
  const existing = checkDestination(projectRoot, filePath);
  if (existing?.isSymbolicLink()) {
    throw new Error(`${filePath} is a symbolic link. Replace it with a regular settings file and run the Installer again.`);
  }

  try {
    const initial = toolKey === 'codex' ? '' : '{}\n';
    const previous = existing ? fs.readFileSync(filePath) : undefined;
    const raw = previous?.toString('utf8') ?? initial;
    if (previous && !previous.equals(Buffer.from(raw))) throw new Error('Save the settings file as UTF-8 before updating Story Lookup.');
    const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : '';
    const source = raw.slice(bom.length);
    const content = toolKey === 'codex' ? mergeCodex(source, command) : mergeJsonc(toolKey, source, command);
    if (toolKey !== 'codex') parseJsonc(content);
    return { filePath, content: bom + content, previous };
  } catch (error) {
    throw new Error(`Cannot configure MCP in ${filePath} safely: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function installMcpConfig(toolKey: ToolKey, projectRoot: string, version: string, platform = process.platform) {
  const write = prepareMcpConfig(toolKey, projectRoot, version, platform);
  replaceFile(projectRoot, write);
  return write.filePath;
}
