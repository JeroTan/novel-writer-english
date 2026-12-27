// From the repository root, run: node test/generate-upgrade.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { brotliCompressSync } from 'node:zlib';

function capture(version) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-' + version + '-'));
  try {
    execFileSync('npx', ['--yes', 'novel-writer-english@' + version], {
      cwd: root,
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        NOVEL_WRITER_TOOLS: 'claude,codex,gemini,opencode' + (version < '1.6.0' ? '' : ',antigravity'),
        NOVEL_WRITER_MCP: 'no',
      },
    });
    const files = fs.readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter(file => fs.statSync(path.join(root, file)).isFile())
      .map(file => file.split(path.sep).join('/')).sort();
    const snapshot = {};
    for (const file of files) {
      // Older installers always added settings. Remove machine-specific paths.
      let text = fs.readFileSync(path.join(root, file), 'utf8');
      if (version.startsWith('1.5.') && ['.codex/config.toml', '.gemini/settings.json', 'opencode.json', '.mcp.json'].includes(file)) {
        const project = fs.realpathSync(root);
        text = text.replace(/"[^"]*novel-writer-english-mcp[^"]*"/g, '"/tmp/cache"')
          .replaceAll(JSON.stringify(project), '"/project"')
          .replaceAll(Buffer.from(project).toString('base64url'), Buffer.from('/project').toString('base64url'));
      }
      snapshot[file] = text;
    }
    return snapshot;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function save(line, versions) {
  const installs = Object.fromEntries(versions.map(version => [version, capture(version)]));
  fs.writeFileSync(`test/fixtures/installs-${line}.json.br`, brotliCompressSync(Buffer.from(JSON.stringify(installs))));
  return installs;
}

// Record every shipped variant of each path.
function writeHashes(line, note, files, installs) {
  const entries = files.map(file => {
    const variants = new Set();
    for (const files of Object.values(installs)) {
      if (file in files) variants.add(createHash('sha256').update(files[file].replaceAll('\r\n', '\n')).digest('hex'));
    }
    return `  ${JSON.stringify(file)}: ${JSON.stringify([...variants])},`;
  });
  fs.writeFileSync(`src/installer/hashes-${line}.ts`,
    `// SHA-256 after CRLF to LF, ${note}. Regenerate with node test/generate-upgrade.mjs\n` +
    'export const hashes: Record<string, string[]> = {\n' + entries.join('\n') + '\n};\n');
}

// Layouts before 1.6.0 have separate description checks for nested commands
// and skills. Only record paths shared with 1.6.0.
const old = save('1.x', ['1.4.0', '1.4.1', '1.5.0', '1.5.1', '1.6.0']);
writeHashes('1.6.0', 'including 1.4.0, 1.4.1, 1.5.0 and 1.5.1', Object.keys(old['1.6.0']), old);

// Every 2.x release in the changelog before the version in package.json.
const { version: next } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const releases = Array.from(fs.readFileSync('CHANGELOG.md', 'utf8').matchAll(/^## \[([2-9]\.[^\]]+)\]/gm), ([, version]) => version)
  .filter(version => version !== next);
const current = save('2.x', releases);
// AGENTS.md and CLAUDE.md belong to the author from the first install.
const files = new Set(Object.values(current).flatMap(Object.keys).filter(file => !['AGENTS.md', 'CLAUDE.md'].includes(file)));
writeHashes('2.x', 'for ' + releases.join(', '), [...files].sort(), current);
