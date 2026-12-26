// From the repository root, run: node test/generate-upgrade.mjs
// Capture the published Installer's output, including generated commands and policies.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-1.6.0-'));
try {
  execFileSync('npx', ['--yes', 'novel-writer-english@1.6.0'], {
    cwd: root,
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      NOVEL_WRITER_TOOLS: 'claude,codex,antigravity,gemini,opencode',
      NOVEL_WRITER_MCP: 'no',
    },
  });
  const files = fs.readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => fs.statSync(path.join(root, file)).isFile())
    .map(file => file.split(path.sep).join('/')).sort();
  if (files.length !== 302) throw new Error('Expected the 302 workflow files from 1.6.0.');
  const snapshot = {};
  const hashes = {};
  for (const file of files) {
    const bytes = fs.readFileSync(path.join(root, file));
    snapshot[file] = bytes.toString('utf8');
    hashes[file] = createHash('sha256').update(bytes).digest('hex');
  }
  fs.writeFileSync('test/fixtures/install-1.6.0.json.br', brotliCompressSync(Buffer.from(JSON.stringify(snapshot))));
  fs.writeFileSync('src/installer/hashes-1.6.0.ts',
    '// SHA-256 of installed files. Regenerate with node test/generate-upgrade.mjs\n' +
    'export const hashes = ' + JSON.stringify(hashes, null, 2) + ';\n');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
