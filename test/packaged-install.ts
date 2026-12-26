import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { parse as parseToml } from 'smol-toml';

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
      if (/\.(md|json|js|svg)$/.test(file)) {
        assert.ok(fs.existsSync(path.join(installed, dir, file)), `Missing from package: ${dir}/${file}`);
      }
    }
  }
  const files = fs.readdirSync(installed, { recursive: true, encoding: 'utf8' });
  assert.deepEqual(files.filter(file => file.endsWith('.ts')), [], 'TypeScript source in package');
  for (const item of ['.agents', '.claude', '.old', 'test', 'dist/test', 'src/commands']) {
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
      NOVEL_WRITER_TOOLS: 'claude,codex,antigravity,opencode,gemini', NOVEL_WRITER_MCP: 'yes',
      NOVEL_WRITER_CLEANUP: 'no', NOVEL_WRITER_CONFLICTS: 'skip',
    },
  });
  for (const dir of ['.claude', '.agents', '.opencode', '.gemini']) {
    const folder = path.join(cwd, dir);
    assert.deepEqual(fs.readdirSync(path.join(folder, 'skills')).sort(), fs.readdirSync('src/skills').sort(), dir);
    const plan = fs.readFileSync(path.join(folder, 'skills/novel-plan/SKILL.md'), 'utf8');
    for (const file of ['information/guide/story-files.md', 'templates/specification/spec.md']) {
      assert.ok(plan.includes(dir + '/' + file), dir);
      assert.ok(fs.existsSync(path.join(folder, file)), file);
    }
  }
  for (const file of [
    '.mcp.json', '.codex/config.toml', '.agents/mcp_config.json', 'opencode.json', '.gemini/settings.json',
    '.opencode/commands/novel-plan.md', '.gemini/commands/novel-plan.toml', 'NOVEL_WORKFLOW.md', 'AGENTS.md', 'CLAUDE.md',
  ]) {
    assert.ok(fs.existsSync(path.join(cwd, file)), `Installer did not create ${file}`);
  }

  const read = (file: string) => fs.readFileSync(path.join(cwd, file), 'utf8');
  const version = JSON.parse(read('node_modules/novel-writer-english/package.json')).version;
  const pin = `novel-writer-english@${version}`;
  const launch: { command: string; args: string[] } = JSON.parse(read('.mcp.json')).mcpServers['novel-writer'];
  assert.equal(launch.command, windows ? 'cmd' : 'npx');
  assert.ok(launch.args.includes(pin));
  const flag = launch.args.indexOf('--project-root-base64');
  assert.ok(flag > 0);
  const projectRoot = Buffer.from(launch.args[flag + 1], 'base64url').toString();
  // Windows can give the same folder a short name.
  assert.equal(fs.realpathSync.native(projectRoot), fs.realpathSync.native(cwd));
  const codex = parseToml(read('.codex/config.toml')).mcp_servers as Record<string, typeof launch>;
  for (const server of [codex['novel-writer'], ...['.agents/mcp_config.json', '.gemini/settings.json']
    .map(file => JSON.parse(read(file)).mcpServers['novel-writer'])]) {
    assert.deepEqual([server.command, ...server.args], [launch.command, ...launch.args]);
  }
  assert.deepEqual(JSON.parse(read('opencode.json')).mcp['novel-writer'].command, [launch.command, ...launch.args]);

  const folder = path.join(cwd, 'novels', 'The Clockmaker', 'knowledge', 'journal');
  fs.mkdirSync(folder, { recursive: true });
  const event = { timestamp: '2026-12-01T00:00:00Z', chapter: 3, description: 'Repairs the clock.' };
  fs.writeFileSync(path.join(folder, 'character-journal.json'), JSON.stringify({ Mara: { events: [event] } }));
  const client = new Client({ name: 'packaged-install', version: '1.0.0' });
  try {
    // Keep the installed invocation intact except for the unpublished registry pin.
    await client.connect(new StdioClientTransport({
      command: launch.command, args: launch.args.map(arg => arg === pin ? 'file:./node_modules/novel-writer-english' : arg), cwd,
    }));
    const result = await client.callTool({ name: 'list_novels', arguments: {} });
    assert.deepEqual(result.structuredContent, {
      ok: true, project: 'Author Project', novelsRoot: 'novels/', count: 1, novels: ['The Clockmaker'],
    });
    const journal = await client.callTool({ name: 'search_journal', arguments: { chapter: 3, kind: 'character' } });
    assert.equal(journal.isError, undefined, JSON.stringify(journal.content));
    assert.deepEqual((journal.structuredContent as { events?: unknown })?.events, [{
      kind: 'character', name: 'Mara', ...event,
      source: { index: 0, path: 'novels/The Clockmaker/knowledge/journal/character-journal.json' },
    }]);
  } finally {
    await client.close();
  }
});
