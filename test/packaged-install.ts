import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('the packed Installer and Story Lookup work with production dependencies alone', async t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'novel writer-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 }));

  // Run the same npm CLI on both platforms without asking spawn to execute npm.cmd.
  const npm = process.env.npm_execpath;
  assert.ok(npm, 'Run this test through npm run check');
  // A publish rehearsal passes down dry-run. Only these local steps need real files.
  execFileSync(process.execPath, [npm, 'pack', '--dry-run=false', '--silent', '--pack-destination', temp]);
  const archive = fs.readdirSync(temp).find(name => name.endsWith('.tgz'));
  assert.ok(archive, 'npm pack did not produce a tarball');

  const cwd = path.join(temp, 'Author Project');
  fs.mkdirSync(cwd);
  fs.writeFileSync(path.join(cwd, 'package.json'), '{"private":true}');
  execFileSync(process.execPath, [
    npm, 'install', '--dry-run=false', '--omit=dev', '--no-audit', '--no-fund', path.join(temp, archive),
  ], { cwd, stdio: 'inherit' });

  const installed = path.join(cwd, 'node_modules', 'novel-writer-english');
  for (const dir of ['src', 'dist/bin', 'dist/src']) {
    for (const file of fs.readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      if (/\.(md|json|js)$/.test(file)) {
        assert.ok(fs.existsSync(path.join(installed, dir, file)), `Missing from package: ${dir}/${file}`);
      }
    }
  }
  const files = fs.readdirSync(installed, { recursive: true, encoding: 'utf8' });
  assert.deepEqual(files.filter(file => file.endsWith('.ts')), [], 'TypeScript source in package');
  for (const item of ['.agents', '.claude', '.old', 'test', 'dist/test']) {
    assert.ok(!fs.existsSync(path.join(installed, item)), `Unexpected in package: ${item}`);
  }

  const bin = path.join('node_modules', '.bin', 'novel-writer-english');
  const windows = process.platform === 'win32';
  const command = windows ? 'cmd.exe' : bin;
  const args = windows ? ['/d', '/c', bin + '.cmd'] : [];
  execFileSync(command, args, {
    cwd,
    env: {
      ...process.env, TMPDIR: temp, TEMP: temp, TMP: temp,
      NOVEL_WRITER_TOOLS: 'claude', NOVEL_WRITER_MCP: 'yes',
      NOVEL_WRITER_CLEANUP: 'no', NOVEL_WRITER_CONFLICTS: 'skip',
    },
  });
  for (const file of ['.claude/skills/novel-planner/SKILL.md', '.mcp.json', 'NOVEL_WORKFLOW.md']) {
    assert.ok(fs.existsSync(path.join(cwd, file)), `Installer did not create ${file}`);
  }

  fs.mkdirSync(path.join(cwd, 'stories', 'The Clockmaker'), { recursive: true });
  const client = new Client({ name: 'packaged-install', version: '1.0.0' });
  try {
    await client.connect(new StdioClientTransport({ command, args: [...args, 'mcp'], cwd }));
    const result = await client.callTool({ name: 'list_novels', arguments: {} });
    assert.deepEqual(result.structuredContent, {
      ok: true, project: 'Author Project', storiesRoot: 'stories/', count: 1, novels: ['The Clockmaker'],
    });
  } finally {
    await client.close();
  }
});
