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
        NOVEL_WRITER_TOOLS: 'claude,codex,gemini,opencode' + (version === '1.6.0' ? ',antigravity' : ''),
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

const installs = {};
for (const version of ['1.4.0', '1.4.1', '1.5.0', '1.5.1', '1.6.0']) installs[version] = capture(version);
fs.writeFileSync('test/fixtures/installs-1.x.json.br', brotliCompressSync(Buffer.from(JSON.stringify(installs))));

// Layouts before 1.6.0 have separate description checks for nested commands
// and skills. Record every shipped variant of each path shared with 1.6.0.
const entries = Object.keys(installs['1.6.0']).map(file => {
  const variants = new Set();
  for (const files of Object.values(installs)) {
    if (file in files) variants.add(createHash('sha256').update(files[file].replaceAll('\r\n', '\n')).digest('hex'));
  }
  return `  ${JSON.stringify(file)}: ${JSON.stringify([...variants])},`;
});
fs.writeFileSync('src/installer/hashes-1.6.0.ts',
  '// SHA-256 after CRLF to LF, including 1.4.0, 1.4.1, 1.5.0 and 1.5.1. Regenerate with node test/generate-upgrade.mjs\n' +
  'export const hashes: Record<string, string[]> = {\n' + entries.join('\n') + '\n};\n');
