import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { brotliDecompressSync } from 'node:zlib';
import matter from 'gray-matter';
import { parse as parseToml } from 'smol-toml';

const installer = fileURLToPath(new URL('../bin/install.js', import.meta.url));
const source = fileURLToPath(new URL('../../src/', import.meta.url));

function makeProject(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-install-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function options(root: string, tools?: string, conflicts?: string, mcp?: string, cleanup?: string) {
  return {
    cwd: root,
    env: {
      ...process.env,
      TMPDIR: root, TEMP: root, TMP: root,
      NOVEL_WRITER_TOOLS: tools,
      NOVEL_WRITER_CONFLICTS: conflicts,
      NOVEL_WRITER_MCP: mcp,
      NOVEL_WRITER_CLEANUP: cleanup,
    },
    encoding: 'utf8' as const,
    timeout: 15000,
  };
}

function failureOutput(error: unknown) {
  assert.ok(error instanceof Error && 'stdout' in error && typeof error.stdout === 'string');
  return error.stdout;
}

function install(root: string, tools?: string, conflicts?: string, mcp?: string, cleanup?: string) {
  return execFileSync(process.execPath, [installer], options(root, tools, conflicts, mcp, cleanup));
}

const customFiles = [
  '.claude/templates/specification/premise.md',
  '.claude/skills/novel-plan/SKILL.md',
  '.claude/information/genre/romance.md',
  '.agents/skills/novel-plan/SKILL.md',
  'NOVEL_WORKFLOW.md',
];

function customise(root: string, files: string[]) {
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), 'My changes');
  }
}

// Tell the Installer its pipes are a terminal so it asks its questions on every system.
const terminal = 'data:text/javascript,' + encodeURIComponent(`
  process.stdin.isTTY = process.stdout.isTTY = true;
  process.stdin.setRawMode = () => process.stdin;
`);
// Drop terminal codes and show Windows paths with forward slashes, so one expected text fits every system.
const readable = (text: string) => stripVTControlCharacters(text).replaceAll(path.sep, '/');
type Answer = [prompt: string, keys: string, beforeAnswer?: (output: string) => void];

async function answerPrompts(root: string, tools: string | undefined, answers: Answer[], expectedCode = 0) {
  const child = spawn(process.execPath, ['--import', terminal, installer],
    options(root, tools, undefined, answers.some(([prompt]) => prompt === lookupQuestion) ? undefined : 'yes'));
  let rawOutput = '';
  let pending = '';
  child.stdout.on('data', chunk => {
    rawOutput += chunk;
    // A terminal escape sequence can span chunks, so strip it after buffering.
    pending += chunk;
    if (answers.length && readable(pending).replace(/\s+/g, ' ').includes(answers[0][0])) {
      const [, keys, beforeAnswer] = answers[0];
      answers.shift();
      beforeAnswer?.(readable(rawOutput));
      child.stdin.write(keys);
      pending = '';
    }
  });
  child.stderr.on('data', chunk => { rawOutput += chunk; });
  const [code] = await once(child, 'close');
  const output = readable(rawOutput);
  assert.equal(code, expectedCode, output);
  assert.equal(answers.length, 0, output);
  if (!expectedCode) assert.match(output, /Installation complete/, output);
  return output;
}

test('Skip all remaining keeps custom files across tools and installs missing files', async t => {
  const root = makeProject(t);
  customise(root, customFiles);
  await answerPrompts(root, undefined, [
    ['Which AI tools', '\r'],
    ['Skip all remaining', '\x1b[A\r'],
  ]);
  for (const file of customFiles) {
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), 'My changes', file);
  }
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/novel-writer/SKILL.md')));
  assert.ok(fs.existsSync(path.join(root, '.claude/information/genre/fantasy.md')));
  assert.ok(fs.existsSync(path.join(root, '.claude/templates/knowledge/writing-style.md')));
});

test('unattended installs can skip and overwrite all custom files', t => {
  const root = makeProject(t);
  install(root, 'claude,codex');
  const readFiles = () => customFiles.map(file => fs.readFileSync(path.join(root, file), 'utf8'));
  const originals = readFiles();
  customise(root, customFiles);
  install(root, 'claude,codex', 'skip');
  assert.deepEqual(readFiles(), customFiles.map(() => 'My changes'));
  install(root, 'claude,codex', 'overwrite');
  assert.deepEqual(readFiles(), originals);
});

test('an invalid conflict choice fails before writing any files', t => {
  const root = makeProject(t);
  assert.throws(() => install(root, 'claude', 'replace'), error => {
    const output = failureOutput(error);
    assert.match(output, /NOVEL_WRITER_CONFLICTS.*skip.*overwrite/);
    return true;
  });
  assert.deepEqual(fs.readdirSync(root), []);
});

test('without a terminal, existing files are kept and counted by default', t => {
  const root = makeProject(t);
  customise(root, customFiles);
  const output = install(root, 'claude,codex');
  assert.match(output, /Kept 5 existing files/);
  for (const file of customFiles) {
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), 'My changes', file);
  }
});

test('without a terminal the Installer requires NOVEL_WRITER_TOOLS before writing', t => {
  const root = makeProject(t);
  assert.throws(() => install(root), error => {
    const output = failureOutput(error);
    assert.match(output, /NOVEL_WRITER_TOOLS/);
    return true;
  });
  assert.deepEqual(fs.readdirSync(root), []);
});

test('with tools preselected, Skip applies only to the named file', async t => {
  const root = makeProject(t);
  const skill = '.claude/information/genre/romance.md';
  const guide = 'NOVEL_WORKFLOW.md';
  customise(root, [skill, guide]);
  const output = await answerPrompts(root, 'claude', [
    ['Skip all remaining', '\x1b[B\r'],
    ['Conflict: NOVEL_WORKFLOW.md', '\r'],
  ]);
  assert.ok(output.includes(skill));
  assert.equal(fs.readFileSync(path.join(root, skill), 'utf8'), 'My changes');
  assert.ok(fs.existsSync(path.join(root, '.claude/information/genre/thriller.md')));
  assert.notEqual(fs.readFileSync(path.join(root, guide), 'utf8'), 'My changes');
});

function codexLookup(config: Record<string, unknown>) {
  return z.object({
    'novel-writer': z.looseObject({ args: z.array(z.string()), env: z.record(z.string(), z.string()).optional() }),
  }).parse(config.mcp_servers)['novel-writer'];
}

test('Codex keeps comments, arrays of tables and other settings after replacing Story Lookup', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  fs.mkdirSync(path.dirname(file));
  const before = '# Author settings\r\nmodel = "my-model"\r\n\r\n\r\n';
  const previous = `[mcp_servers."novel-writer"]
command = "old-command"
[mcp_servers."novel-writer".env]
COLOR = "blue"
`;
  const after = `# My profiles
[[profiles]] # first
name = "draft"

[[profiles]]
name = "edit"

[mcp_servers.keep-me]
command = "keep-command"  # custom
`;
  fs.writeFileSync(file, before + previous + after);

  install(root, 'codex');
  const first = fs.readFileSync(file, 'utf8');
  const config = parseToml(first);
  assert.deepEqual(config.profiles, parseToml(after).profiles);
  assert.ok(first.startsWith(before));
  assert.ok(first.includes(after));
  assert.deepEqual(codexLookup(config).env, { COLOR: 'blue' });
  assert.ok(codexLookup(config).args.includes('mcp'));
  assert.doesNotMatch(first, /old-command/);

  install(root, 'codex');
  assert.equal(fs.readFileSync(file, 'utf8'), first);
});

test('reinstalling Codex keeps Author settings inside old markers and custom subtables outside', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  install(root, 'codex');
  const previous = fs.readFileSync(file, 'utf8');
  const settings = '# custom tool\n[mcp_servers.other]\ncommand = "other"\n';
  const edited = previous.replace('# <<<', settings + '# <<<');
  fs.writeFileSync(file, edited + '[mcp_servers.novel-writer.env]\nCOLOR = "green"\n');
  install(root, 'codex');
  const updated = fs.readFileSync(file, 'utf8');
  assert.ok(updated.includes(settings));
  assert.deepEqual(codexLookup(parseToml(updated)).env, { COLOR: 'green' });
});

test('Codex leaves table-like text in multiline values untouched', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  fs.mkdirSync(path.dirname(file));
  const example = `instructions = """
[mcp_servers.novel-writer]
command = "example"
"""
`;
  fs.writeFileSync(file, example + `[mcp_servers.novel-writer]
args = [
  "old",
  "arguments",
]
`);
  install(root, 'codex');
  const updated = fs.readFileSync(file, 'utf8');
  assert.ok(updated.startsWith(example));
  assert.ok(codexLookup(parseToml(updated)).args.includes('mcp'));
});

test('Codex refuses to write an invalid merge and preserves the original file', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  fs.mkdirSync(path.dirname(file));
  const original = 'mcp_servers = "not a table"\n';
  fs.writeFileSync(file, original);
  assert.throws(() => install(root, 'codex'), error => {
    const output = failureOutput(error);
    assert.match(output, /TOML/);
    return true;
  });
  assert.equal(fs.readFileSync(file, 'utf8'), original);
});

test('Codex preserves notes on replaced settings without copying hashes from strings', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, `[mcp_servers.novel-writer] # a note
command = "old#command" # another note
`);
  install(root, 'codex');
  const updated = fs.readFileSync(file, 'utf8');
  assert.match(updated, /# a note/);
  assert.match(updated, /# another note/);
  assert.doesNotMatch(updated, /#command/);
});

function fileLink(t: TestContext, target: string, link: string) {
  try {
    fs.symlinkSync(target, link, 'file');
    return true;
  } catch (error) {
    if (process.platform !== 'win32' || !(error instanceof Error && 'code' in error && error.code === 'EPERM')) throw error;
    t.skip('Windows requires Developer Mode or symbolic link privileges for file links');
    return false;
  }
}

for (const marker of ['specification.md', 'specification', 'knowledge', 'content', 'sheets', 'creative-plan.md',
  'tasks.md', 'tracking', 'comic', 'comics-plan.md', 'comics-task.md']) {
  test(`a novel with ${marker} moves the entire stories folder intact and suggests alignment`, t => {
    const root = makeProject(t);
    const original = path.join(root, 'stories');
    const manuscript = path.join('My book', marker, marker.endsWith('.md') ? '' : 'notes.md');
    customise(root, [path.join('stories', manuscript), 'stories/other.txt']);
    const output = install(root, 'codex');
    assert.match(output, /Renamed stories\/ to novels\//);
    assert.match(output, /\/novel-update-alignment/);
    assert.match(output, /\$novel-update-alignment/);
    assert.ok(!fs.existsSync(original));
    for (const file of [manuscript, 'other.txt']) {
      assert.equal(fs.readFileSync(path.join(root, 'novels', file), 'utf8'), 'My changes');
    }
    assert.doesNotMatch(install(root, 'codex'), /Renamed stories/);
  });
}

test('unrelated stories stay in place even beside novels/', t => {
  const root = makeProject(t);
  customise(root, ['stories/news/story.md', 'stories/specification.md', 'novels/book/content/ch1.md']);
  assert.doesNotMatch(install(root, 'gemini'), /Renamed stories/);
  assert.equal(fs.readFileSync(path.join(root, 'stories/news/story.md'), 'utf8'), 'My changes');
});

test('two novel roots stop installation before cleanup, settings, cache or any writes', t => {
  const root = makeProject(t);
  customise(root, ['stories/book/knowledge/locations.md', 'novels/other.md']);
  seedUpgrade(root, [oldFiles[0]]);
  const snapshot = () => fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort();
  const before = snapshot();
  assert.throws(() => install(root, allTools, 'overwrite', 'yes', 'yes'), error => {
    assert.match(failureOutput(error), /stories\/.*novels\/.*run the Installer again/i);
    return true;
  });
  assert.deepEqual(snapshot(), before);
  assert.equal(fs.readFileSync(path.join(root, 'novels/other.md'), 'utf8'), 'My changes');
});

test('a tool directory linked into stories stops the rename before the link breaks', t => {
  const root = makeProject(t);
  customise(root, ['stories/book/specification.md']);
  fs.symlinkSync(path.join(root, 'stories/book'), path.join(root, '.claude'), 'junction');
  assert.throws(() => install(root, 'claude'), error => /link.*stories/i.test(failureOutput(error)));
  assert.deepEqual(fs.readdirSync(root).sort(), ['.claude', 'stories']);
});

test('a dangling novels link blocks the rename and is never replaced', t => {
  const root = makeProject(t);
  customise(root, ['stories/book/specification.md']);
  const link = path.join(root, 'novels');
  fs.symlinkSync(path.join(root, 'missing'), link, 'junction');
  assert.throws(() => install(root, 'claude'), error => /novels\//.test(failureOutput(error)));
  assert.ok(fs.lstatSync(link).isSymbolicLink());
  assert.deepEqual(fs.readdirSync(root).sort(), ['novels', 'stories']);
});

test('a novels folder created during a conflict prompt stops all writes', async t => {
  const root = makeProject(t);
  customise(root, ['stories/book/specification.md', 'NOVEL_WORKFLOW.md']);
  const output = await answerPrompts(root, 'claude', [
    ['Skip all remaining', '\r', () => fs.mkdirSync(path.join(root, 'novels'))],
  ], 1);
  assert.match(output, /stories\/.*novels\//);
  assert.deepEqual(fs.readdirSync(root).sort(), ['NOVEL_WORKFLOW.md', 'novels', 'stories']);
  assert.equal(fs.readFileSync(path.join(root, 'NOVEL_WORKFLOW.md'), 'utf8'), 'My changes');
});

test('the Installer creates empty AGENTS.md and adds the import only for Claude Code', t => {
  const root = makeProject(t);
  install(root, 'codex,antigravity,opencode,gemini');
  assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), '');
  assert.ok(!fs.existsSync(path.join(root, 'CLAUDE.md')));
  install(root, 'claude');
  assert.equal(fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
});

test('Overwrite preserves existing instruction files byte for byte, including hard links', t => {
  const root = makeProject(t);
  const bytes = Buffer.from('\uFEFFKeep these notes.\r\n');
  const original = path.join(root, 'notes');
  fs.writeFileSync(original, bytes);
  const agents = path.join(root, 'AGENTS.md');
  const claude = path.join(root, 'CLAUDE.md');
  fs.linkSync(original, agents);
  fs.writeFileSync(claude, bytes);
  install(root, allTools, 'overwrite');
  assert.deepEqual(fs.readFileSync(agents), bytes);
  assert.deepEqual(fs.readFileSync(claude), bytes);
  assert.equal(fs.statSync(agents).ino, fs.statSync(original).ino);
});

test('Overwrite leaves instruction links and their targets alone, including dangling links', t => {
  const root = makeProject(t);
  const notes = path.join(makeProject(t), 'notes');
  fs.writeFileSync(notes, 'My notes');
  const missing = path.join(root, 'missing.md');
  const agents = path.join(root, 'AGENTS.md');
  const claude = path.join(root, 'CLAUDE.md');
  if (!fileLink(t, notes, agents) || !fileLink(t, missing, claude)) return;
  install(root, 'claude', 'overwrite');
  assert.equal(fs.readlinkSync(agents), notes);
  assert.equal(fs.readlinkSync(claude), missing);
  assert.equal(fs.readFileSync(notes, 'utf8'), 'My notes');
  assert.ok(!fs.existsSync(missing));
});

for (const link of ['hard link', 'symbolic link']) {
  test(`Overwrite replaces each workflow ${link} without changing its target`, t => {
    const root = makeProject(t);
    const book = path.join(root, 'my-book.md');
    fs.writeFileSync(book, 'Author original manuscript');
    for (const file of customFiles) {
      const dest = path.join(root, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (link === 'hard link') fs.linkSync(book, dest);
      else if (!fileLink(t, book, dest)) return;
    }

    install(root, 'claude,codex', 'overwrite');
    assert.equal(fs.readFileSync(book, 'utf8'), 'Author original manuscript');
    for (const file of customFiles) {
      const dest = path.join(root, file);
      assert.ok(fs.lstatSync(dest).isFile(), file);
      assert.notEqual(fs.readFileSync(dest, 'utf8'), 'Author original manuscript', file);
    }
  });
}

const settings: Record<string, string> = {
  claude: '.mcp.json',
  antigravity: '.agents/mcp_config.json',
  gemini: '.gemini/settings.json',
  opencode: 'opencode.json',
  codex: '.codex/config.toml',
};

test('settings updates replace hard links without changing other files', t => {
  const root = makeProject(t);
  const originals = [];
  for (const [tool, file] of Object.entries(settings)) {
    const original = path.join(root, tool);
    const content = tool === 'codex' ? 'model = "custom"\n' : '{"model":"custom"}\n';
    fs.writeFileSync(original, content);
    originals.push([original, content]);
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.linkSync(original, dest);
  }
  install(root, Object.keys(settings).join(','));
  for (const [file, content] of originals) {
    assert.equal(fs.readFileSync(file, 'utf8'), content);
  }
  for (const file of Object.values(settings)) {
    assert.match(fs.readFileSync(path.join(root, file), 'utf8'), /novel-writer/);
  }
});

test('a symbolic link at a settings path stops the Installer before it writes', t => {
  const root = makeProject(t);
  const original = path.join(root, 'author-settings.json');
  const link = path.join(root, '.mcp.json');
  fs.writeFileSync(original, '{}');
  if (!fileLink(t, original, link)) return;

  assert.throws(() => install(root, 'codex,claude'), error => {
    const output = failureOutput(error);
    assert.match(output, /\.mcp\.json.*symbolic link/);
    return true;
  });
  assert.deepEqual(fs.readdirSync(root).sort(), ['.mcp.json', 'author-settings.json']);
  assert.equal(fs.readlinkSync(link), original);
  assert.equal(fs.readFileSync(original, 'utf8'), '{}');
});

for (const [tool, source] of [
  ['gemini', '{ invalid'],
  ['codex', 'mcp_servers = "not a table"\n'],
]) {
  test(`a failed ${tool} settings check leaves earlier tools and their cache untouched`, t => {
    const root = makeProject(t);
    install(root, 'claude');
    customise(root, ['.claude/skills/novel-plan/SKILL.md']);
    const file = path.join(root, settings[tool]);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
    const cacheRoot = path.join(root, 'novel-writer-english-mcp');
    const cacheFile = path.join(cacheRoot, fs.readdirSync(cacheRoot)[0], 'keep.txt');
    fs.writeFileSync(cacheFile, 'cached');
    const snapshot = () => fs.readdirSync(root, { recursive: true, encoding: 'utf8' })
      .sort().map(entry => {
        const item = path.join(root, entry);
        return [entry, fs.statSync(item).isFile() ? fs.readFileSync(item, 'utf8') : null];
      });
    const before = snapshot();
    assert.throws(() => install(root, 'claude,opencode,' + tool, 'overwrite'), error => {
      const output = failureOutput(error);
      assert.ok(output.includes(path.basename(file)), output);
      return true;
    });
    assert.deepEqual(snapshot(), before);
  });
}

for (const [form, source] of [
  ['inline server', '[mcp_servers]\nnovel-writer = { command = "old" }\nother = { command = "keep" }\n'],
  ['dotted keys', 'mcp_servers.novel-writer.command = "old"\nmcp_servers.other.command = "keep"\n'],
  ['inline mcp_servers', 'mcp_servers = { other = { command = "keep" } }\n'],
]) {
  test(`Codex explains how to resolve ${form} before making any changes`, t => {
    const root = makeProject(t);
    const file = path.join(root, settings.codex);
    fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, source);
    parseToml(source);
    assert.throws(() => install(root, 'claude,codex'), error => {
      const output = failureOutput(error);
      assert.match(output, /config\.toml/);
      assert.match(output, /remove.*novel-writer/i);
      assert.match(output, /mcp_servers.*table.*run/i);
      return true;
    });
    assert.deepEqual(fs.readdirSync(root), ['.codex']);
    assert.equal(fs.readFileSync(file, 'utf8'), source);
  });
}

test('Overwrite all remaining replaces several files after one answer across tools', async t => {
  const root = makeProject(t);
  customise(root, customFiles);
  await answerPrompts(root, 'claude,codex', [
    ['Overwrite all remaining', '\x1b[B\x1b[B\r'],
  ]);
  for (const file of customFiles) {
    assert.notEqual(fs.readFileSync(path.join(root, file), 'utf8'), 'My changes', file);
  }
});

test('conflict answers ignore case and spaces, and empty answers use the default', t => {
  const root = makeProject(t);
  const guide = path.join(root, 'NOVEL_WORKFLOW.md');
  customise(root, ['NOVEL_WORKFLOW.md']);
  for (const choice of [' SkIp ', '', '   ']) {
    install(root, 'claude', choice);
    assert.equal(fs.readFileSync(guide, 'utf8'), 'My changes');
  }
  install(root, 'claude', ' OVERWRITE ');
  assert.notEqual(fs.readFileSync(guide, 'utf8'), 'My changes');
});

for (const [tool, file] of Object.entries(settings)) {
  test(`${tool} settings retain their UTF-8 byte order mark`, t => {
    const root = makeProject(t);
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, '\uFEFF' + (tool === 'codex' ? 'model = "keep"\n' : '{"model":"keep"}\n'));
    install(root, tool);
    const updated = fs.readFileSync(dest, 'utf8');
    assert.equal(updated[0], '\uFEFF');
    const parse = tool === 'codex' ? parseToml : JSON.parse;
    const config = parse(updated.slice(1));
    assert.equal(config.model, 'keep');
    assert.match(updated, /novel-writer/);
  });
}

test('Skip keeps a symbolic link even when its target is missing', t => {
  const root = makeProject(t);
  const guide = path.join(root, 'NOVEL_WORKFLOW.md');
  const target = path.join(root, 'unavailable.md');
  if (!fileLink(t, target, guide)) return;
  install(root, 'claude', 'skip');
  assert.ok(fs.lstatSync(guide).isSymbolicLink());
  assert.equal(fs.readlinkSync(guide), target);
  assert.equal(fs.existsSync(target), false);
});

for (const state of ['existing', 'new']) {
  test(`Codex merges ${state} settings saved during a prompt`, async t => {
    const root = makeProject(t);
    customise(root, ['.claude/skills/novel-plan/SKILL.md']);
    const file = path.join(root, settings.codex);
    fs.mkdirSync(path.dirname(file));
    if (state === 'existing') fs.writeFileSync(file, 'model = "before"\n');

    await answerPrompts(root, 'claude,codex', [
      ['Skip all remaining', '\x1b[A\r', () => {
        fs.writeFileSync(file, 'model = "after"\n[profiles.draft]\nmodel = "writer"\n');
      }],
    ]);
    const config = parseToml(fs.readFileSync(file, 'utf8'));
    assert.equal(config.model, 'after');
    assert.deepEqual(config.profiles, parseToml('[profiles.draft]\nmodel = "writer"').profiles);
    assert.ok(codexLookup(config).args.includes('mcp'));
  });
}

test('a settings link created during a prompt is left intact', async t => {
  const root = makeProject(t);
  customise(root, ['.claude/skills/novel-plan/SKILL.md']);
  const file = path.join(root, '.mcp.json');
  const target = path.join(root, 'other.json');
  fs.writeFileSync(target, '{}');
  const output = await answerPrompts(root, 'claude', [
    ['Skip all remaining', '\x1b[A\r', () => fs.symlinkSync(target, file, 'file')],
  ], 1);
  assert.match(output, /\.mcp\.json.*symbolic link/);
  assert.equal(fs.readlinkSync(file), target);
  assert.equal(fs.readFileSync(target, 'utf8'), '{}');
});

for (const [folder, file] of [
  ['.claude/templates/specification', 'premise.md'],
  ['.codex', 'config.toml'],
]) {
  test(`an outside link at ${folder} stops installation before any changes`, t => {
    const root = makeProject(t);
    const outside = makeProject(t);
    const link = path.join(root, folder);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(outside, link, 'junction');
    const target = path.join(outside, file);
    const original = file.endsWith('.toml') ? 'model = "other"\n' : 'My only copy';
    fs.writeFileSync(target, original);
    const before = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort();

    assert.throws(() => install(root, 'claude,codex', 'overwrite'), error => {
      const output = failureOutput(error);
      assert.ok(output.includes(path.normalize(folder)), output);
      assert.match(output, /link.*inside/i);
      return true;
    });
    assert.deepEqual(fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort(), before);
    assert.deepEqual(fs.readdirSync(outside), [file]);
    assert.equal(fs.readFileSync(target, 'utf8'), original);
  });
}

for (const [problem, name, setup] of [
  ['dangling directory link', '.codex', (dest: string) => fs.symlinkSync(dest + '-missing', dest, 'junction')],
  ['file in place of a folder', '.agents/skills/novel-plan', (dest: string) => fs.writeFileSync(dest, 'My file')],
  ['folder in place of a file', 'NOVEL_WORKFLOW.md', (dest: string) => fs.mkdirSync(dest)],
] as const) {
  test(`a ${problem} stops installation before any changes`, t => {
    const root = makeProject(t);
    const dest = path.join(root, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    setup(dest);
    const before = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort();

    assert.throws(() => install(root, 'claude,codex', 'overwrite'), error => {
      const output = failureOutput(error);
      assert.ok(output.includes(path.normalize(name)), output);
      return true;
    });
    assert.deepEqual(fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort(), before);
  });
}

const unixModes = { skip: process.platform === 'win32' && 'Requires POSIX permission bits' };
for (const [name, choice, mode] of [
  ['.codex', 'overwrite', 0o555],
  ['.codex/config.toml', 'skip', 0o400],
  ['.agents/skills', 'overwrite', 0o555],
  ['NOVEL_WORKFLOW.md', 'overwrite', 0o444],
] as const) {
  test(`the Installer checks write access to ${name} before making changes`, unixModes, t => {
    const root = makeProject(t);
    const planner = '.claude/skills/novel-plan/SKILL.md';
    customise(root, [planner]);
    const dest = path.join(root, name);
    fs.mkdirSync(path.join(root, '.codex'));
    fs.writeFileSync(path.join(root, settings.codex), 'model = "private"\n');
    if (name === '.agents/skills') fs.mkdirSync(dest, { recursive: true });
    if (name === 'NOVEL_WORKFLOW.md') fs.writeFileSync(dest, 'Protected');
    const before = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort();
    fs.chmodSync(dest, mode);
    try {
      assert.throws(() => install(root, 'claude,codex', choice), error => {
        const output = failureOutput(error);
        assert.ok(output.includes(name), output);
        assert.match(output, /write|writable/i);
        return true;
      });
      assert.deepEqual(fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort(), before);
      assert.equal(fs.readFileSync(path.join(root, planner), 'utf8'), 'My changes');
      assert.equal(fs.readFileSync(path.join(root, settings.codex), 'utf8'), 'model = "private"\n');
    } finally {
      fs.chmodSync(dest, 0o700);
    }
  });
}

test('an Author can skip a protected guide but cannot overwrite it at the prompt', async t => {
  const root = makeProject(t);
  const file = path.join(root, 'NOVEL_WORKFLOW.md');
  fs.writeFileSync(file, 'Protected', { mode: 0o444 });
  install(root, 'claude', 'skip');
  assert.equal(fs.readFileSync(file, 'utf8'), 'Protected');
  const output = await answerPrompts(root, 'claude', [
    ['Overwrite all remaining', '\x1b[B\x1b[B\r'],
  ], 1);
  assert.match(output, /NOVEL_WORKFLOW\.md.*(writable|write)/i);
  assert.equal(fs.readFileSync(file, 'utf8'), 'Protected');
});

test('replacement preserves file modes even under a restrictive umask', unixModes, t => {
  const root = makeProject(t);
  const guide = path.join(root, 'NOVEL_WORKFLOW.md');
  const config = path.join(root, settings.codex);
  fs.mkdirSync(path.dirname(config));
  fs.writeFileSync(guide, 'My guide');
  fs.writeFileSync(config, 'model = "private"\n');
  fs.chmodSync(guide, 0o660);
  fs.chmodSync(config, 0o640);

  execFileSync('/bin/sh', ['-c', 'umask 077; exec "$@"', 'sh', process.execPath, installer],
    options(root, 'codex', 'overwrite'));
  assert.deepEqual([guide, config].map(file => fs.statSync(file).mode & 0o777), [0o660, 0o640]);
  assert.notEqual(fs.readFileSync(guide, 'utf8'), 'My guide');
  assert.match(fs.readFileSync(config, 'utf8'), /novel-writer/);
});

test('directory links resolve parent segments after following nested links', {
  skip: process.platform === 'win32' && 'Tests POSIX relative symlink resolution with ..',
}, t => {
  const root = makeProject(t);
  const outside = makeProject(t);
  const child = path.join(outside, 'child');
  fs.mkdirSync(child);
  fs.symlinkSync(child, path.join(root, 'redirect'));
  fs.symlinkSync('redirect/..', path.join(root, '.codex'));

  assert.throws(() => install(root, 'codex'), error => {
    const output = failureOutput(error);
    assert.match(output, /link.*\.codex.*inside/i);
    return true;
  });
  assert.deepEqual(fs.readdirSync(root).sort(), ['.codex', 'redirect']);
  assert.deepEqual(fs.readdirSync(outside), ['child']);
});

test('Windows folders with the read-only attribute can still receive files', t => {
  const root = makeProject(t);
  const preload = path.join(root, 'windows.cjs');
  fs.writeFileSync(preload, `
    const fs = require('node:fs');
    const stat = fs.statSync;
    fs.statSync = (...args) => {
      const result = stat(...args);
      if (result?.isDirectory()) result.mode = (result.mode & ~0o777) | 0o444;
      return result;
    };
    Object.defineProperty(process, 'platform', { value: 'win32' });
  `);
  execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude'));
  assert.ok(fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
});

test('an unsupported Node gets the version requirement before the CLI loads', t => {
  const root = makeProject(t);
  // Isolate the compiled launcher so loading the CLI early would fail to resolve it.
  const entry = path.join(root, 'install.mjs');
  fs.copyFileSync(installer, entry);
  const preload = path.join(root, 'older-node.cjs');
  fs.writeFileSync(preload, `Object.defineProperty(process.versions, 'node', { value: '22.11.0' });`);
  const result = spawnSync(process.execPath, ['--require', preload, entry], options(root, 'claude'));
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr.trim(), 'Novel Writer English requires Node.js 22.12.0 or newer. You are running v22.11.0.');
});

for (const [invocation, entry] of [
  ['the package folder', fileURLToPath(new URL('../../', import.meta.url))],
  ['the launcher without its extension', fileURLToPath(new URL('../bin/install', import.meta.url))],
]) {
  test(`running ${invocation} installs the workflow`, t => {
    const root = makeProject(t);
    execFileSync(process.execPath, [entry], options(root, 'claude', undefined, 'no'));
    assert.ok(fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
    assert.ok(fs.existsSync(path.join(root, '.claude/skills/novel-plan/SKILL.md')));
  });
}

test('a missing CLI reports a startup failure and exits non-zero', t => {
  const root = makeProject(t);
  const entry = path.join(root, 'install.mjs');
  fs.copyFileSync(installer, entry);
  const result = spawnSync(process.execPath, [entry], options(root, 'claude'));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^Could not start Novel Writer English: .*cli\.js/);
});

const workflowDirs = ['.claude', '.agents', '.opencode', '.gemini'];
const skills = fs.readdirSync(path.join(source, 'skills')).sort();

const retiredSkills = new Set([
  'chapter-illustration-prompter', 'consistency-checker', 'pre-write-checklist', 'requirement-detector',
  'setting-detector', 'workflow-guide', 'comedic-banter-rhythm', 'comics-prompting', 'dialogue-techniques',
  'emotional-interiority', 'pacing-rhythm', 'punctuation-emotional-effect', 'strategic-reversal',
]);

function checkSkillNames(text: string, file: string) {
  // Allow the novel folder placeholder and backup path, never as invocations.
  const instructions = text.replaceAll('[novel-name]', '').replaceAll('.novel-writer-backup/', '');
  for (const [name] of instructions.matchAll(/\bnovel-[\w-]+/g)) {
    assert.ok(skills.includes(name), `${file} refers to unknown skill ${name}`);
  }
  for (const [name] of text.matchAll(/\b[a-z]+(?:-[a-z]+)+\b/g)) {
    assert.ok(!retiredSkills.has(name) && !name.startsWith('genre-knowledge-'), `${file} mentions retired skill ${name}`);
  }
  // Some former skill names are still valid Information filenames.
  assert.doesNotMatch(text, /\b(?:forgotten-elements|getting-started|character-depth|namecraft|scene-structure)\b(?!\.md)/, file);
}

test('next steps show how to start and get help, including the Codex prefix', t => {
  const root = makeProject(t);
  const output = install(root, allTools);
  assert.match(output, /Start with \/novel-specify.*\$novel-specify/);
  assert.match(output, /\/novel-guide-me.*\$novel-guide-me.*help/);
  assert.doesNotMatch(output, /novel-constitution/);
  assert.doesNotMatch(install(root, 'claude'), /\$novel-/);
});

test('all shipped Novel Skills support automatic and typed invocation, with one menu entry per tool', t => {
  const root = makeProject(t);
  const output = install(root, allTools);
  assert.equal(output.split(`${skills.length} Novel Skills`).length - 1, workflowDirs.length);
  for (const dir of workflowDirs) {
    const folders = path.join(root, dir, 'skills');
    const commands = path.join(root, dir, 'commands');
    assert.deepEqual(fs.readdirSync(folders).sort(), skills, dir);
    const extension = dir === '.gemini' ? '.toml' : dir === '.opencode' ? '.md' : undefined;
    if (extension) assert.deepEqual(fs.readdirSync(commands).sort(), skills.map(name => name + extension));
    else assert.ok(!fs.existsSync(commands), dir);

    for (const name of skills) {
      const file = path.join(folders, name, 'SKILL.md');
      const { data, content } = matter.read(file);
      assert.equal(data.name, name, file);
      assert.ok(data.description && data.description.length < 400, file);
      assert.ok(!data['disable-model-invocation'], file);
      assert.ok(!fs.existsSync(path.join(folders, name, 'agents/openai.yaml')), file);
      assert.ok(fs.readFileSync(file, 'utf8').trimEnd().split('\n').length <= 150, file);
      if (dir === '.agents') assert.match(content, /\$novel-.*Codex CLI|Codex CLI.*\$novel-/, file);
      if (!extension) continue;

      const command = fs.readFileSync(path.join(commands, name + extension), 'utf8');
      checkSkillNames(command, name + extension);
      const { description, prompt } = extension === '.toml' ? parseToml(command)
        : { description: matter(command).data.description, prompt: matter(command).content };
      assert.equal(description, data.description, file);
      assert.ok(typeof prompt === 'string' && prompt.includes(name), file);
      assert.ok(prompt.includes(extension === '.toml' ? '{{args}}' : '$ARGUMENTS'), file);
      assert.ok(prompt.length < 300, file);
    }
  }
});

test('installed skills, Information and templates point to real files and current skills', t => {
  const root = makeProject(t);
  install(root, allTools, undefined, 'no');
  const templates = [
    'specification/premise.md', 'specification/spec.md', 'comics/spec.md', 'meta.json',
    'knowledge/character-profiles.md', 'knowledge/character-voices.md', 'knowledge/glossary.md',
    'knowledge/locations.md', 'knowledge/world-setting.md', 'knowledge/strategies.md', 'knowledge/writing-style.md',
    'knowledge/journal/character-journal.json', 'knowledge/journal/location-journal.json', 'knowledge/journal/plot-journal.json',
  ];
  for (const dir of workflowDirs) {
    const installed = path.join(root, dir);
    const workflow = fs.readFileSync(path.join(installed, 'information/guide/workflow.md'), 'utf8');
    const entries = Array.from(workflow.matchAll(/\/(novel-[\w-]+)/g), match => match[1]);
    assert.deepEqual([...new Set(entries)].sort(), skills);
    const guide = fs.readFileSync(path.join(installed, 'information/guide/story-files.md'), 'utf8');
    for (const template of templates) {
      assert.ok(guide.includes(`(../../templates/${template})`), template);
      assert.ok(fs.statSync(path.join(installed, 'templates', template)).isFile());
    }
    for (const tree of ['skills', 'information', 'templates']) {
      const files = fs.readdirSync(path.join(source, tree), { recursive: true, encoding: 'utf8' });
      for (const file of files.filter(file => /\.(md|json)$/.test(file))) {
        const original = fs.readFileSync(path.join(source, tree, file), 'utf8');
        const target = path.join(installed, tree, file);
        const text = fs.readFileSync(target, 'utf8');
        assert.doesNotMatch(text, /\[user_agent\]|\$ARGUMENTS|\/novel\//, target);
        for (const [ref] of original.matchAll(/\[user_agent\]\/[^\s`"'(),|]+/g)) {
          const local = ref.replace('[user_agent]', dir);
          assert.ok(text.includes(local), `${target} should refer to ${local}`);
          assert.ok(fs.existsSync(path.join(root, local)), `${target} refers to missing ${local}`);
        }
        for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)) {
          assert.ok(fs.existsSync(path.resolve(path.dirname(target), link)), `${target} has broken link ${link}`);
        }
        checkSkillNames(text, target);
        if (!file.startsWith('novel-update-alignment' + path.sep)) {
          assert.doesNotMatch(text, /\b(?:stories|tracking|knowledge-base)\/|\b(?:_main|constitution|personal-voice|specification|creative-plan|tasks|strategic-reversals)\.md/, target);
        }
      }
    }
  }
});

const lookupQuestion = 'Add or update Story Lookup? It lets your AI agent look up your characters, places, glossary and chapters directly instead of searching through files. It is read-only and never changes your story.';

test('Story Lookup prompt explains the choice and defaults to Yes', async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, 'claude', [[lookupQuestion, '\r']]);
  assert.match(output, /MCP configured/);
  assert.ok(fs.existsSync(path.join(root, settings.claude)));
});

test('declining Story Lookup installs workflows without settings, cache or claims of setup', async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, Object.keys(settings).join(','), [[lookupQuestion, 'n\r']]);
  for (const file of Object.values(settings)) assert.ok(!fs.existsSync(path.join(root, file)), file);
  assert.ok(!fs.existsSync(path.join(root, 'novel-writer-english-mcp')));
  assert.doesNotMatch(output, /MCP configured|MCP tools are discovered/);
  const guide = fs.readFileSync(path.join(root, 'NOVEL_WORKFLOW.md'), 'utf8');
  assert.doesNotMatch(guide, /Installed MCP|Installer adds project MCP/);
  for (const name of ['novel-guide-me', 'novel-plan', 'novel-writer']) {
    const command = fs.readFileSync(path.join(root, '.claude/skills', name, 'SKILL.md'), 'utf8');
    assert.match(command, /read (?:the files|them) directly/i);
  }
});

test('NOVEL_WRITER_MCP validates before writing and No ignores settings and preserves the cache', t => {
  const root = makeProject(t);
  const tools = Object.keys(settings).join(',');
  assert.throws(() => install(root, tools, undefined, 'maybe'), error => {
    const output = failureOutput(error);
    assert.match(output, /NOVEL_WRITER_MCP.*yes.*no/);
    return true;
  });
  assert.deepEqual(fs.readdirSync(root), []);
  install(root, 'claude', undefined, '  ');
  const cache = path.join(root, 'novel-writer-english-mcp');
  const marker = path.join(cache, fs.readdirSync(cache)[0], 'keep');
  fs.writeFileSync(marker, 'cached');
  customise(root, Object.values(settings));
  const link = path.join(root, settings.codex);
  fs.unlinkSync(link);
  fs.symlinkSync(path.join(root, 'missing'), link, process.platform === 'win32' ? 'junction' : 'file');

  const output = install(root, tools, 'overwrite', ' No ');
  assert.doesNotMatch(output, /MCP configured/);
  assert.equal(fs.readFileSync(marker, 'utf8'), 'cached');
  for (const file of Object.values(settings)) {
    const dest = path.join(root, file);
    if (dest === link) assert.ok(fs.lstatSync(dest).isSymbolicLink());
    else assert.equal(fs.readFileSync(dest, 'utf8'), 'My changes');
  }
});

test('Antigravity alone gets a complete workflow and keeps other workspace MCP servers', t => {
  const root = makeProject(t);
  const file = path.join(root, '.agents/mcp_config.json');
  fs.mkdirSync(path.dirname(file));
  const other = { command: 'custom', args: ['keep'] };
  fs.writeFileSync(file, JSON.stringify({ mcpServers: { other, 'novel-writer': { command: 'old' } } }));
  install(root, 'antigravity');
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(config.mcpServers.other, other);
  const lookup = config.mcpServers['novel-writer'];
  assert.equal(lookup.command, process.platform === 'win32' ? 'cmd' : 'npx');
  assert.ok(lookup.args.includes('mcp'));
  assert.deepEqual(fs.readdirSync(path.join(root, '.agents/skills')).sort(), skills);
  assert.ok(fs.existsSync(path.join(root, '.agents/templates/specification/premise.md')));
  assert.ok(!fs.existsSync(path.join(root, '.codex')));
});

test('the tool picker selects Antigravity by default and leaves Gemini CLI unticked', async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, undefined, [['Which AI tools', '\r']]);
  assert.match(output, /Gemini CLI/);
  assert.ok(fs.existsSync(path.join(root, '.agents/mcp_config.json')));
  assert.ok(!fs.existsSync(path.join(root, '.gemini')));
});

test('Codex and Antigravity share one copy and one conflict decision per workflow file', async t => {
  const root = makeProject(t);
  const file = '.agents/skills/novel-plan/SKILL.md';
  customise(root, [file]);
  const output = await answerPrompts(root, 'antigravity,codex', [
    ['Conflict: ' + file, '\x1b[B\r'],
  ]);
  assert.match(output, /Kept 1 existing file\./);
  assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), 'My changes');
  for (const tool of ['codex', 'antigravity']) {
    assert.match(fs.readFileSync(path.join(root, settings[tool]), 'utf8'), /novel-writer/);
  }
});

test('reinstalling either tool alone preserves shared files and the other tool’s settings', t => {
  const root = makeProject(t);
  const first = install(root, 'codex,antigravity');
  assert.doesNotMatch(first, /Kept /);
  const workflow = () => fs.readdirSync(path.join(root, '.agents'), { recursive: true, encoding: 'utf8' })
    .filter(file => file !== 'mcp_config.json')
    .map(file => path.join(root, '.agents', file))
    .filter(file => fs.statSync(file).isFile())
    .map(file => [file, fs.readFileSync(file, 'utf8')]);
  const original = workflow();
  for (const [tool, other] of [['antigravity', 'codex'], ['codex', 'antigravity']]) {
    const config = path.join(root, settings[other]);
    const saved = fs.readFileSync(config, 'utf8') + '\n';
    fs.writeFileSync(config, saved);
    install(root, tool, 'overwrite');
    assert.deepEqual(workflow(), original);
    assert.equal(fs.readFileSync(config, 'utf8'), saved);
  }
});

// Captured from an actual four-tool installation of 6d836f2, independent of the Installer's list.
import legacy from './fixtures/legacy-install.json' with { type: 'json' };
const legacyFiles = new Map(legacy.flatMap(({ paths, description }) => paths.map(file => [file, description] as const)));

function editedFile(file: string, description = legacyFiles.get(file)) {
  if (!description) return 'My changes';
  const quoted = JSON.stringify(description);
  return file.endsWith('.toml')
    ? `description = ${quoted}\nprompt = "My changes"\n`
    : `---\ndescription: ${quoted}\n---\nMy changes`;
}

function seedUpgrade(root: string, files: Iterable<string>) {
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), editedFile(file));
  }
}

const oldFiles = [
  '.claude/commands/writer.md',
  '.opencode/commands/novel/utility-track-init.md',
  '.gemini/commands/novel/utility-guide-me.toml',
  '.agents/skills/commands/planner/SKILL.md',
  '.claude/skills/genre-knowledge/fantasy/SKILL.md',
  '.opencode/skills/quality-assurance/pre-write-checklist/SKILL.md',
  '.agents/skills/writing-techniques/namecraft/SKILL.md',
];
const authorFiles = [
  '.claude/commands/my-command.md',
  '.claude/commands/guide-me.md',
  '.claude/skills/genre-knowledge/my-genre/SKILL.md',
  '.claude/skills/genre-knowledge/fantasy/my-notes.md',
  '.agents/skills/commands/planner/notes.md',
  '.agents/skills/commands/my-command/SKILL.md',
  '.gemini/commands/novel/mine.toml',
  '.opencode/commands/novel/custom.md',
];
const backupDir = '.novel-writer-backup';
const allTools = Object.keys(settings).join(',');

// Complete published installs, captured by test/generate-upgrade.mjs.
const readInstalls = (line: string): Record<string, Record<string, string>> => JSON.parse(brotliDecompressSync(
  fs.readFileSync(new URL(`../../test/fixtures/installs-${line}.json.br`, import.meta.url))
).toString());
const installs = readInstalls('1.x');

const shipped = installs['1.6.0'];
const retiredCount = Object.keys(shipped).filter(file => {
  if (!file.startsWith('.')) return !fs.existsSync(path.join(source, file));
  const [, tree, name, ...rest] = file.split('/');
  if (tree === 'commands') return !skills.includes(path.parse(name).name);
  return !fs.existsSync(path.join(source, tree, name, ...rest));
}).length;

function installOld(t: TestContext, files = shipped) {
  const root = makeProject(t);
  for (const [file, bytes] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), bytes);
  }
  return root;
}

function projectFiles(root: string) {
  return fs.readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => !file.startsWith(backupDir) && fs.statSync(path.join(root, file)).isFile()).sort();
}

for (const version of ['1.4.0', '1.4.1', '1.5.0', '1.5.1', '1.6.0']) {
  test(`upgrading ${version} with Skip leaves a clean install and backs up every retired file`, t => {
    const files = installs[version];
    assert.ok(files, `Missing ${version} install fixture`);
    const root = installOld(t, files);
    const clean = makeProject(t);
    install(clean, allTools, undefined, 'no');
    const output = install(root, allTools, 'skip', 'no', 'yes');
    assert.doesNotMatch(output, /Kept |not recognised/);
    const current = projectFiles(clean);
    const settingsFiles = Object.values(settings).filter(file => file in files).map(file => path.normalize(file));
    assert.deepEqual(projectFiles(root), [...current, ...settingsFiles].sort());
    for (const file of current) {
      assert.deepEqual(fs.readFileSync(path.join(root, file)), fs.readFileSync(path.join(clean, file)), file);
    }
    const stamps = fs.readdirSync(path.join(root, backupDir));
    assert.equal(stamps.length, 1);
    const saved = path.join(root, backupDir, stamps[0]);
    const retired = Object.keys(files).filter(file => !current.includes(path.normalize(file)) && !Object.values(settings).includes(file));
    assert.deepEqual(projectFiles(saved), retired.map(file => path.normalize(file)).sort());
    for (const file of retired) {
      assert.equal(fs.readFileSync(path.join(saved, file), 'utf8'), files[file], file);
    }
  });
}

for (const [version, files] of Object.entries(readInstalls('2.x'))) {
  test(`updating ${version} replaces untouched files without asking and still protects edits`, t => {
    const clean = makeProject(t);
    install(clean, allTools, undefined, 'no');
    const root = installOld(t, files);
    const output = install(root, allTools, undefined, 'no');
    assert.doesNotMatch(output, /Kept |older/);
    assert.deepEqual(projectFiles(root), projectFiles(clean));
    for (const file of projectFiles(clean)) {
      assert.deepEqual(fs.readFileSync(path.join(root, file)), fs.readFileSync(path.join(clean, file)), file);
    }
    assert.ok(!fs.existsSync(path.join(root, backupDir)));

    const edited = installOld(t, files);
    customise(edited, customFiles);
    assert.match(install(edited, allTools, undefined, 'no'), new RegExp(`Kept ${customFiles.length} existing files`));
    for (const file of customFiles) assert.equal(fs.readFileSync(path.join(edited, file), 'utf8'), 'My changes', file);
  });

  test(`updating one tool from ${version} never calls the other tools’ current files old`, t => {
    const root = installOld(t, files);
    const other = '.agents/skills/novel-writer/SKILL.md';
    assert.doesNotMatch(install(root, 'claude', undefined, 'no'), /older/);
    assert.equal(fs.readFileSync(path.join(root, other), 'utf8'), files[other]);
  });
}

test('a CRLF checkout of 1.6.0 keeps original line endings in the backup and needs no conflict answers', t => {
  const files = Object.fromEntries(Object.entries(shipped).map(([file, text]) => [file, text.replace(/\r?\n/g, '\r\n')]));
  const root = installOld(t, files);
  const output = install(root, allTools, undefined, 'no', 'yes');
  assert.doesNotMatch(output, /Kept |not recognised/);
  assert.ok(output.includes(`Moved ${retiredCount} files`));
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  const file = '.claude/skills/novel-planner/SKILL.md';
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, file), 'utf8'), files[file]);
});

test('unattended cleanup lists only shipped paths and leaves them in place by default', t => {
  const root = makeProject(t);
  seedUpgrade(root, [...oldFiles, ...authorFiles]);
  assert.throws(() => install(root, allTools, undefined, undefined, 'move'), error => {
    const output = failureOutput(error);
    assert.match(output, /NOVEL_WRITER_CLEANUP.*yes.*no/);
    return true;
  });
  assert.ok(!fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
  for (const choice of [undefined, ' No ', ' ']) {
    const output = install(root, allTools, undefined, undefined, choice);
    for (const file of oldFiles) assert.ok(output.includes(path.normalize(file)), file);
    for (const file of authorFiles) assert.ok(!output.includes(path.normalize(file)), file);
    for (const file of [...oldFiles, ...authorFiles]) {
      assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file), file);
    }
    assert.ok(!fs.existsSync(path.join(root, backupDir)));
  }
});

test('cleanup moves edited files once, keeps extra files and removes only empty folders', t => {
  const root = makeProject(t);
  seedUpgrade(root, [...oldFiles, ...authorFiles]);
  const output = install(root, allTools, undefined, undefined, ' YeS ');
  const backups = fs.readdirSync(path.join(root, backupDir));
  assert.equal(backups.length, 1);
  assert.match(backups[0], /^\d{4}-\d\d-\d\dT/);
  const backup = path.join(backupDir, backups[0]);
  assert.ok(output.includes(backup));
  assert.ok(output.includes(`Moved ${oldFiles.length} files`));
  for (const file of oldFiles) {
    assert.equal(fs.readFileSync(path.join(root, backup, file), 'utf8'), editedFile(file), file);
    assert.ok(!fs.existsSync(path.join(root, file)), file);
  }
  for (const file of authorFiles) {
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file), file);
    assert.ok(!fs.existsSync(path.join(root, backup, file)), file);
  }
  assert.ok(!fs.existsSync(path.join(root, '.agents/skills/writing-techniques')));
  assert.ok(!fs.existsSync(path.join(root, '.opencode/skills/quality-assurance')));
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/novel-writer/SKILL.md')));
  const again = install(root, allTools, undefined, undefined, 'yes');
  assert.doesNotMatch(again, /older installation|novel-writer-backup/);
  assert.deepEqual(fs.readdirSync(path.join(root, backupDir)), backups);
});

test('cleanup asks once for all listed paths and Enter moves them', async t => {
  for (const [answer, move] of [['\r', true], ['n\r', false]] as const) {
    const root = makeProject(t);
    seedUpgrade(root, oldFiles);
    const output = await answerPrompts(root, allTools, [['Move these files to the backup?', answer]]);
    for (const file of oldFiles) {
      assert.ok(output.indexOf(file) >= 0 && output.indexOf(file) < output.indexOf('Move these files'), file);
      assert.equal(fs.existsSync(path.join(root, file)), !move);
    }
    assert.equal(fs.existsSync(path.join(root, backupDir)), move);
  }
});

test('an untouched 1.6.0 install needs only the cleanup confirmation', async t => {
  const root = installOld(t);
  const output = await answerPrompts(root, allTools, [['Move these files to the backup?', '\r']]);
  assert.doesNotMatch(output, /Conflict:/);
  assert.ok(output.includes(`Moved ${retiredCount} files`));
  assert.ok(!fs.existsSync(path.join(root, '.agents/skills/novel-writer/agents/openai.yaml')));
});

test('Skip all lists edited 1.6.0 skills and commands but still replaces untouched files', async t => {
  const root = installOld(t);
  const edited = ['.claude/skills/novel-editor/SKILL.md', '.agents/skills/novel-writer/SKILL.md',
    '.opencode/commands/novel-meta.md', '.gemini/commands/novel-guide-me.toml'];
  const template = '.claude/templates/knowledge/locations.md';
  for (const file of [...edited, template]) fs.appendFileSync(path.join(root, file), '\r\nMy note');
  const output = await answerPrompts(root, allTools, [
    ['Move these files to the backup?', '\r'],
    ['Conflict: ' + edited[0], '\x1b[A\r'],
  ]);
  const summary = output.slice(output.indexOf('Installation complete'));
  assert.match(summary, /may not match 2\.0/);
  for (const file of edited) assert.ok(summary.includes(file), file);
  for (const file of [...edited, template]) {
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), shipped[file] + '\r\nMy note');
  }
  const writer = '.claude/skills/novel-writer/SKILL.md';
  assert.ok(!summary.includes(writer));
  assert.notEqual(fs.readFileSync(path.join(root, writer), 'utf8'), shipped[writer]);
});

test('an edit to an untouched 1.6.0 file during a later prompt stops the upgrade before cleanup', async t => {
  const root = installOld(t);
  const writer = '.claude/skills/novel-writer/SKILL.md';
  customise(root, ['NOVEL_WORKFLOW.md']);
  const output = await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', '\r'],
    ['Conflict: NOVEL_WORKFLOW.md', '\r', () => customise(root, [writer])],
  ], 1);
  assert.match(output, /changed during installation/);
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  assert.equal(fs.readFileSync(path.join(root, writer), 'utf8'), 'My changes');
});

test('edited retired 1.6.0 files need a decision before moving, even with cleanup enabled', async t => {
  const root = installOld(t);
  const retired = '.claude/skills/novel-planner/SKILL.md';
  const keep = '.claude/templates/memory/constitution.md';
  for (const file of [retired, keep]) fs.appendFileSync(path.join(root, file), '\r\nMy note');
  const output = await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', '\r'],
    ['Conflict: ' + retired, '\r'],
    ['Conflict: ' + keep, '\x1b[B\r'],
  ]);
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, retired), 'utf8'), shipped[retired] + '\r\nMy note');
  assert.ok(!fs.existsSync(path.join(root, retired)));
  assert.equal(fs.readFileSync(path.join(root, keep), 'utf8'), shipped[keep] + '\r\nMy note');
  assert.ok(output.slice(output.indexOf('Installation complete')).includes(keep));
});

test('unattended Skip protects 1.6.0 edits and Overwrite saves them beside retired files', t => {
  const root = installOld(t);
  const edits = ['.agents/skills/novel-writer/SKILL.md', '.agents/skills/novel-planner/SKILL.md',
    '.agents/templates/knowledge/glossary.md', '.agents/skills/novel-writer/agents/openai.yaml', 'NOVEL_WORKFLOW.md'];
  const original = Buffer.from([0xff, 0, 13, 10]);
  for (const file of edits) fs.writeFileSync(path.join(root, file), original);
  const output = install(root, 'codex', undefined, 'no', 'yes');
  assert.match(output, /may not match 2\.0/);
  for (const file of edits) {
    assert.deepEqual(fs.readFileSync(path.join(root, file)), original);
    assert.ok(output.includes(path.normalize(file)), file);
  }
  const [first] = fs.readdirSync(path.join(root, backupDir));
  install(root, 'codex', 'overwrite', 'no', 'yes');
  const second = fs.readdirSync(path.join(root, backupDir)).find(stamp => stamp !== first);
  assert.ok(second);
  for (const file of edits) {
    assert.deepEqual(fs.readFileSync(path.join(root, backupDir, second, file)), original, file);
  }
});

test('unattended 1.6.0 upgrades warn when old commands remain and only update selected tools', t => {
  const root = installOld(t);
  const output = install(root, 'antigravity', undefined, 'no');
  assert.match(output, /old commands remain/i);
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  const policy = '.agents/skills/novel-writer/agents/openai.yaml';
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, policy), 'utf8'), shipped[policy]);
  assert.ok(!fs.existsSync(path.join(root, policy)));
  assert.ok(fs.existsSync(path.join(root, '.agents/skills/novel-planner/agents/openai.yaml')));
  const old = '.agents/skills/novel-planner/SKILL.md';
  assert.equal(fs.readFileSync(path.join(root, old), 'utf8'), shipped[old]);
  install(root, 'antigravity', undefined, 'no', 'yes');
  assert.ok(!fs.existsSync(path.join(root, old)));
  assert.ok(!fs.existsSync(path.join(root, '.agents/skills/novel-writer/agents/openai.yaml')));
  for (const [file, bytes] of Object.entries(shipped)) {
    if (!file.startsWith('.') || file.startsWith('.agents/')) continue;
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), bytes, file);
  }
});

test('refusing an install leaves all old files where they were', t => {
  const root = makeProject(t);
  seedUpgrade(root, [...oldFiles, settings.antigravity]);
  assert.throws(() => install(root, allTools, 'overwrite', 'yes', 'yes'), error => {
    const output = failureOutput(error);
    assert.match(output, /mcp_config.json/);
    return true;
  });
  for (const file of oldFiles) assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file));
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
});

test('cleanup waits for conflict decisions and rechecks settings before moving anything', async t => {
  const root = makeProject(t);
  seedUpgrade(root, [oldFiles[0], 'NOVEL_WORKFLOW.md']);
  const output = await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', 'y\r'],
    ['Skip all remaining', '\x1b[B\r', () => seedUpgrade(root, [settings.claude])],
  ], 1);
  assert.match(output, /\.mcp.json/);
  assert.equal(fs.readFileSync(path.join(root, oldFiles[0]), 'utf8'), editedFile(oldFiles[0]));
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  assert.ok(!fs.existsSync(path.join(root, '.claude/skills')));
});

test('a protected old folder stops cleanup before any files move', unixModes, t => {
  const root = makeProject(t);
  seedUpgrade(root, oldFiles);
  const dir = path.join(root, '.agents/skills/commands/planner');
  fs.chmodSync(dir, 0o555);
  try {
    assert.throws(() => install(root, allTools, 'overwrite', 'no', 'yes'), error => {
      const output = failureOutput(error);
      assert.match(output, /planner.*writable/i);
      return true;
    });
    assert.ok(!fs.existsSync(path.join(root, backupDir)));
    for (const file of oldFiles) assert.ok(fs.existsSync(path.join(root, file)));
  } finally {
    fs.chmodSync(dir, 0o755);
  }
});

test('cleanup ignores links at old paths and includes shared Codex files for Antigravity', t => {
  const root = makeProject(t);
  const outside = makeProject(t);
  seedUpgrade(root, [oldFiles[0], oldFiles[3]]);
  customise(outside, ['planner.md', 'romance/SKILL.md']);
  const planner = path.join(root, '.claude/commands/planner.md');
  if (process.platform === 'win32') fs.symlinkSync(outside, planner, 'junction');
  else fs.symlinkSync(path.join(outside, 'planner.md'), planner, 'file');
  fs.mkdirSync(path.join(root, '.claude/skills'));
  fs.symlinkSync(outside, path.join(root, '.claude/skills/genre-knowledge'), 'junction');
  const output = install(root, 'claude,antigravity', undefined, 'no', 'yes');
  assert.match(output, /Moved 2 files/);
  assert.ok(fs.lstatSync(path.join(root, '.claude/commands/planner.md')).isSymbolicLink());
  assert.ok(!fs.existsSync(path.join(root, oldFiles[3])));
  for (const file of ['planner.md', 'romance/SKILL.md']) {
    assert.equal(fs.readFileSync(path.join(outside, file), 'utf8'), editedFile(file));
  }
});

test('cleanup refuses a source directory replaced by a link during confirmation', async t => {
  const root = makeProject(t);
  const outside = makeProject(t);
  seedUpgrade(root, [oldFiles[0]]);
  customise(outside, ['writer.md']);
  const dir = path.join(root, '.claude/commands');
  await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', 'y\r', () => {
      fs.renameSync(dir, dir + '-saved');
      fs.symlinkSync(outside, dir, 'junction');
    }],
  ], 1);
  assert.equal(fs.readFileSync(path.join(outside, 'writer.md'), 'utf8'), 'My changes');
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
});

test('cleanup never follows a backup link or merges into an existing timestamp', async t => {
  for (const link of [true, false]) {
    const root = makeProject(t);
    const outside = makeProject(t);
    seedUpgrade(root, [oldFiles[0]]);
    let existing: string | undefined;
    await answerPrompts(root, 'claude', [
      ['Move these files to the backup?', 'y\r', output => {
        const match = output.match(/\.novel-writer-backup\/[\dTZ.-]+/);
        assert.ok(match, output);
        existing = path.join(root, match[0], oldFiles[0]);
        if (link) fs.symlinkSync(outside, path.join(root, backupDir), 'junction');
        else {
          fs.mkdirSync(path.dirname(existing), { recursive: true });
          fs.writeFileSync(existing, 'Previous backup');
        }
      }],
    ], 1);
    assert.deepEqual(fs.readdirSync(outside), []);
    if (!link) {
      assert.ok(existing);
      assert.equal(fs.readFileSync(existing, 'utf8'), 'Previous backup');
    }
    assert.equal(fs.readFileSync(path.join(root, oldFiles[0]), 'utf8'), editedFile(oldFiles[0]));
    assert.ok(!fs.existsSync(path.join(root, '.claude/skills')));
  }
});

test('a protected category does not turn removal of an empty folder into a failed install', unixModes, t => {
  const root = makeProject(t);
  const file = '.claude/skills/genre-knowledge/fantasy/SKILL.md';
  const category = path.join(root, '.claude/skills/genre-knowledge');
  seedUpgrade(root, [file]);
  fs.chmodSync(category, 0o555);
  try {
    const output = install(root, 'claude', 'overwrite', 'no', 'yes');
    assert.match(output, /Moved 1 file /);
    assert.ok(fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
    const [backup] = fs.readdirSync(path.join(root, backupDir));
    assert.equal(fs.readFileSync(path.join(root, backupDir, backup, file), 'utf8'), editedFile(file));
  } finally {
    if (fs.existsSync(category)) fs.chmodSync(category, 0o755);
  }
});

test('only descriptions shipped at the exact legacy path qualify for cleanup', t => {
  const root = makeProject(t);
  const writer = '.claude/commands/writer.md';
  const own = {
    [writer]: 'My own command from before any install',
    [oldFiles[1]]: editedFile(oldFiles[1], legacyFiles.get(writer)),
    [oldFiles[2]]: 'description = "Mine"\nprompt = "My prompt"',
    [oldFiles[3]]: '---\ndescription: [bad YAML\n---\nMy changes',
    [oldFiles[4]]: '---\ndescription: my own genre\n---',
    '.claude/commands/clarify.md': '---js\n{}\n---\nAuthor file',
  };
  const earlyPlanner = '.claude/commands/planner.md';
  seedUpgrade(root, [...Object.keys(own), earlyPlanner]);
  for (const [file, text] of Object.entries(own)) fs.writeFileSync(path.join(root, file), text);
  const early = editedFile(earlyPlanner, 'Step 4: Creates chapter structure, pacing, foreshadowing plan, and character arc mapping.');
  fs.writeFileSync(path.join(root, earlyPlanner), early);
  const output = install(root, allTools, 'skip', 'no', 'yes');
  assert.match(output, /not recognised.*left in place/i);
  assert.match(output, /Moved 1 file /);
  const [timestamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, timestamp, earlyPlanner), 'utf8'), early);
  for (const [file, text] of Object.entries(own)) {
    assert.ok(output.includes(path.normalize(file)), file);
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), text);
  }
});

test('the complete four-tool legacy install moves every file with its original bytes', t => {
  const root = makeProject(t);
  seedUpgrade(root, legacyFiles.keys());
  const planner = '.gemini/commands/novel/planner.toml';
  fs.writeFileSync(path.join(root, planner), editedFile(planner)
    .replace('prompt = ', '# Author note\r\nprompt=').replace('My changes', 'old \\q invalid prompt'));
  const before = [...legacyFiles.keys()].map(file => [path.normalize(file), fs.readFileSync(path.join(root, file), 'utf8')]);
  install(root, allTools, 'skip', 'no', 'yes');
  const [timestamp] = fs.readdirSync(path.join(root, backupDir));
  const folder = path.join(root, backupDir, timestamp);
  const moved = fs.readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(file => fs.statSync(path.join(folder, file)).isFile());
  assert.deepEqual(moved.sort(), before.map(([file]) => file).sort());
  for (const [file, bytes] of before) {
    assert.equal(fs.readFileSync(path.join(folder, file), 'utf8'), bytes);
    assert.ok(!fs.existsSync(path.join(root, file)), file);
  }
});

for (const [tool, dest, source] of [
  ['claude', '.claude/skills/novel-writer', '.claude/skills/writing-techniques/pacing-rhythm/SKILL.md'],
  ['codex', '.agents/skills/novel-plan', '.agents/skills/commands/planner/SKILL.md'],
]) {
  test(`cleanup refuses a ${tool} destination linked into old files before any change`, t => {
    const root = makeProject(t);
    seedUpgrade(root, [source]);
    const link = path.join(root, dest);
    const target = path.join(root, path.dirname(source));
    fs.symlinkSync(process.platform === 'win32' ? target : path.relative(path.dirname(link), target), link, 'junction');
    const before = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort();
    assert.throws(() => install(root, tool, 'skip', 'yes', 'yes'), error => {
      const output = failureOutput(error);
      assert.match(output, /cleanup.*destination.*link/i);
      assert.ok(output.includes(path.normalize(dest)));
      return true;
    });
    assert.deepEqual(fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).sort(), before);
    assert.equal(fs.readFileSync(path.join(link, 'SKILL.md'), 'utf8'), editedFile(source));
  });
}

test('cleanup also protects a skipped guide linked directly to an old file', t => {
  const root = makeProject(t);
  seedUpgrade(root, [oldFiles[0]]);
  if (!fileLink(t, path.join(root, oldFiles[0]), path.join(root, 'NOVEL_WORKFLOW.md'))) return;
  assert.throws(() => install(root, 'claude', 'skip', 'no', 'yes'), error => {
    const output = failureOutput(error);
    assert.match(output, /cleanup.*NOVEL_WORKFLOW.md.*link/i);
    return true;
  });
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
});

test('keeping a different guide warns about old names and explains how to replace it', t => {
  const root = makeProject(t);
  const file = path.join(root, 'NOVEL_WORKFLOW.md');
  const previous = 'Start with /planner. Installed MCP server name: novel-writer.';
  fs.writeFileSync(file, previous);
  seedUpgrade(root, [oldFiles[0]]);
  const output = install(root, 'claude', 'skip', 'no', 'yes');
  assert.equal(fs.readFileSync(file, 'utf8'), previous);
  assert.match(output, /kept.*NOVEL_WORKFLOW.md.*old command names/i);
  assert.match(output, /run.*again.*Overwrite.*NOVEL_WORKFLOW.md/i);
  assert.match(output, /Story Lookup was not added/i);
  assert.doesNotMatch(output, /See NOVEL_WORKFLOW.md/);
  install(root, 'claude', 'overwrite', 'no');
  const same = install(root, 'claude', 'skip', 'no');
  assert.doesNotMatch(same, /old command names/i);
  assert.match(same, /See NOVEL_WORKFLOW.md/);
  assert.match(same, /Story Lookup was not added/i);
});

for (const restoreFailure of [false, true]) {
  test(`an interrupted cleanup ${restoreFailure ? 'names the unrestored backup' : 'restores moved files'}`, t => {
    const root = makeProject(t);
    const files = ['clarify', 'constitution', 'editor'].map(name => '.claude/commands/' + name + '.md');
    seedUpgrade(root, files);
    // Reproduce a locked file after two successful moves, on every platform.
    const preload = path.join(root, 'locked.cjs');
    fs.writeFileSync(preload, `
      const fs = require('node:fs');
      const path = require('node:path');
      const rename = fs.renameSync;
      fs.renameSync = (from, to) => {
        const restoring = from.includes('.novel-writer-backup');
        if (path.basename(from) === 'editor.md' ||
            (restoring && ${restoreFailure} && path.basename(from) === 'constitution.md')) {
          throw new Error('Locked file ' + from);
        }
        return rename(from, to);
      };
    `);
    assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer],
      options(root, 'claude', 'skip', 'no', 'yes')), error => {
      const output = failureOutput(error);
      assert.match(output, /Locked file.*editor.md/);
      if (restoreFailure) {
        const [timestamp] = fs.readdirSync(path.join(root, backupDir));
        const remaining = path.join(backupDir, timestamp, files[1]);
        assert.ok(output.includes(remaining), output);
        assert.equal(fs.readFileSync(path.join(root, remaining), 'utf8'), editedFile(files[1]));
      } else {
        assert.match(output, /restored.*moved files/i);
      }
      return true;
    });
    for (const file of files) {
      if (restoreFailure && file === files[1]) continue;
      assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file));
    }
    assert.ok(!fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
  });
}

test('a lookup cache failure leaves the legacy installation intact', t => {
  const root = makeProject(t);
  seedUpgrade(root, oldFiles);
  customise(root, ['stories/book/specification.md']);
  fs.writeFileSync(path.join(root, 'novel-writer-english-mcp'), 'Author file');
  assert.throws(() => install(root, allTools, 'skip', 'yes', 'yes'));
  assert.ok(fs.existsSync(path.join(root, 'stories/book/specification.md')));
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  for (const file of oldFiles) assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file));
});

for (const scope of ['namespace', 'project']) {
  for (const kind of ['link', 'file']) {
    test(`lookup refuses a ${kind} at the ${scope} cache folder before cleanup`, t => {
      const root = makeProject(t);
      const outside = makeProject(t);
      install(root, 'claude');
      const namespace = path.join(root, 'novel-writer-english-mcp');
      const [key] = fs.readdirSync(namespace);
      const location = scope === 'namespace' ? namespace : path.join(namespace, key);
      fs.rmSync(location, { recursive: true });
      const marker = scope === 'namespace' ? path.join(outside, key, 'chapter.md') : path.join(outside, 'chapter.md');
      fs.mkdirSync(path.dirname(marker), { recursive: true });
      fs.writeFileSync(marker, 'Do not remove');
      if (kind === 'link') fs.symlinkSync(outside, location, 'junction');
      else fs.writeFileSync(location, 'My file');
      seedUpgrade(root, [oldFiles[0]]);
      assert.throws(() => install(root, 'claude', 'overwrite', 'yes', 'yes'), error => {
        const output = failureOutput(error);
        assert.match(output, /cache.*folder/i);
        assert.ok(output.includes(path.basename(location)));
        return true;
      });
      assert.ok(!fs.existsSync(path.join(root, backupDir)));
      assert.equal(fs.readFileSync(marker, 'utf8'), 'Do not remove');
      if (kind === 'link') assert.ok(fs.lstatSync(location).isSymbolicLink());
      else assert.equal(fs.readFileSync(location, 'utf8'), 'My file');
    });
  }
}

test('old files for an unselected tool get a single reminder and never move', t => {
  const root = makeProject(t);
  const unselected = [oldFiles[2], '.gemini/skills/genre-knowledge/mystery/SKILL.md'];
  seedUpgrade(root, [oldFiles[0], ...unselected]);
  const output = install(root, 'claude', 'overwrite', 'no', 'yes');
  const reminders = output.split('\n').filter(line => line.includes('Gemini CLI'));
  assert.equal(reminders.length, 1);
  assert.match(reminders[0], /run.*again.*selected.*tidy/i);
  assert.match(output, /Moved 1 file /);
  for (const file of unselected) {
    assert.ok(!output.includes(path.normalize(file)));
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), editedFile(file));
  }
});

test('empty and whitespace-only JSON settings accept Story Lookup for every tool', t => {
  const tools = Object.keys(settings).filter(key => key !== 'codex');
  const root = makeProject(t);
  for (const blank of ['', ' \t\r\n']) {
    for (const tool of tools) {
      const dest = path.join(root, settings[tool]);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, blank);
    }
    install(root, tools.join(','));
    for (const tool of tools) {
      const config = JSON.parse(fs.readFileSync(path.join(root, settings[tool]), 'utf8'));
      assert.ok((config.mcpServers ?? config.mcp)['novel-writer'], tool);
    }
  }
});

test('cleanup requires exact spelling of each legacy path component', t => {
  const root = makeProject(t);
  const variants = [
    ['.claude/commands/Writer.md', oldFiles[0]],
    ['.gemini/Commands/novel/utility-guide-me.toml', oldFiles[2]],
    ['.agents/skills/commands/planner/skill.md', oldFiles[3]],
  ];
  for (const [file, shipped] of variants) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), editedFile(shipped));
  }
  const output = install(root, allTools, 'skip', 'no', 'yes');
  assert.doesNotMatch(output, /older installation|not recognised/);
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  for (const [file] of variants) assert.ok(fs.existsSync(path.join(root, file)));
});

test('a destination that appeared during installation prevents cleanup and writes', async t => {
  const root = makeProject(t);
  seedUpgrade(root, [oldFiles[0], 'NOVEL_WORKFLOW.md']);
  const late = '.claude/skills/novel-plan/SKILL.md';
  const output = await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', 'y\r'],
    ['Skip all remaining', '\x1b[B\r', () => customise(root, [late])],
  ], 1);
  assert.match(output, /appeared during installation/);
  assert.equal(fs.readFileSync(path.join(root, late), 'utf8'), 'My changes');
  assert.equal(fs.readFileSync(path.join(root, oldFiles[0]), 'utf8'), editedFile(oldFiles[0]));
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  assert.ok(!fs.existsSync(path.join(root, settings.claude)));
});

test('Gemini recognises a matching description after an edited prompt', t => {
  const root = makeProject(t);
  const file = oldFiles[2];
  seedUpgrade(root, [file]);
  const edited = 'prompt = "Author prompt"\ndescription = ' + JSON.stringify(legacyFiles.get(file)) + '\n';
  fs.writeFileSync(path.join(root, file), edited);
  assert.match(install(root, 'gemini', 'skip', 'no', 'yes'), /Moved 1 file /);
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, file), 'utf8'), edited);
});

test('cleanup rechecks ownership if a file was replaced during confirmation', async t => {
  const root = makeProject(t);
  const file = path.join(root, oldFiles[0]);
  seedUpgrade(root, [oldFiles[0]]);
  const output = await answerPrompts(root, 'claude', [
    ['Move these files to the backup?', 'y\r', () => fs.writeFileSync(file, 'My own command')],
  ], 1);
  assert.match(output, /changed during installation/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'My own command');
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
});

for (const code of ['EBUSY', 'ENOENT']) {
  test(`optional folder removal tolerates ${code} after a move`, t => {
    const root = makeProject(t);
    seedUpgrade(root, [oldFiles[0]]);
    const preload = path.join(root, 'rmdir.cjs');
    fs.writeFileSync(preload, `require('node:fs').rmdirSync = () => {
      throw Object.assign(new Error('${code}'), { code: '${code}' });
    };`);
    execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude', 'skip', 'no', 'yes'));
    const [stamp] = fs.readdirSync(path.join(root, backupDir));
    assert.ok(fs.existsSync(path.join(root, backupDir, stamp, oldFiles[0])));
    assert.ok(fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
  });
}

test('an unreadable Gemini folder blocks only installs that select it', {
  skip: unixModes.skip || (process.getuid?.() === 0 && 'Root can read mode 000 folders'),
}, t => {
  const root = makeProject(t);
  seedUpgrade(root, [oldFiles[2]]);
  const dir = path.join(root, '.gemini');
  fs.chmodSync(dir, 0);
  try {
    assert.doesNotMatch(install(root, 'claude'), /Gemini CLI/);
    assert.ok(fs.existsSync(path.join(root, 'NOVEL_WORKFLOW.md')));
    assert.throws(() => install(root, 'gemini'), error => {
      const output = failureOutput(error);
      assert.match(output, /cannot read.*\.gemini/i);
      return true;
    });
  } finally {
    fs.chmodSync(dir, 0o755);
  }
});

test('a clean reinstall leaves identical files alone without questions or skipped counts', async t => {
  const root = makeProject(t);
  install(root, allTools);
  const guide = path.join(root, 'NOVEL_WORKFLOW.md');
  const before = fs.statSync(guide);
  const settingsTime = fs.statSync(path.join(root, settings.claude)).mtimeMs;
  const output = await answerPrompts(root, allTools, []);
  assert.doesNotMatch(output, /Kept |Conflict:|[1-9]\d* skipped/);
  assert.equal(fs.statSync(guide).mtimeMs, before.mtimeMs);
  assert.equal(fs.statSync(path.join(root, settings.claude)).mtimeMs, settingsTime);
});

for (const kind of ['regular', 'linked', 'different case']) {
  test(`Overwrite backs up every edited workflow file in a ${kind} tool folder`, t => {
    const root = makeProject(t);
    const folder = path.join(root, '.claude');
    if (kind === 'linked') {
      fs.mkdirSync(path.join(root, 'local'));
      fs.symlinkSync(path.join(root, 'local'), folder, 'junction');
    } else if (kind === 'different case') {
      fs.mkdirSync(path.join(root, '.Claude'));
      if (!fs.existsSync(folder)) return t.skip('case-sensitive filesystem');
    }
    install(root, 'claude', undefined, 'no');
    const files = ['.claude/skills/novel-writer/SKILL.md', '.claude/skills/novel-plan/SKILL.md',
      '.claude/information/writing/pacing.md', '.claude/templates/specification/spec.md'];
    const bytes = Buffer.from([0xff, 0, 10, 13]);
    for (const file of files) fs.writeFileSync(path.join(root, file), bytes);
    const output = install(root, 'claude', 'overwrite', 'no', 'no');
    assert.match(output, /Saved 4 edited/);
    const warnings = output.split('\n').filter(line => /older files.*not checked/i.test(line));
    assert.equal(warnings.length, kind === 'regular' ? 0 : 1);
    if (warnings.length) assert.match(warnings[0], /\.claude/i);
    const [stamp] = fs.readdirSync(path.join(root, backupDir));
    for (const file of files) {
      assert.deepEqual(fs.readFileSync(path.join(root, backupDir, stamp, file)), bytes, file);
      assert.notDeepEqual(fs.readFileSync(path.join(root, file)), bytes);
    }
  });
}

for (const [file, existing] of [['NOVEL_WORKFLOW.md', true], ['NOVEL_WORKFLOW.md', false], ['.mcp.json', true]] as const) {
  test(`a late ${existing ? 'edit to' : 'creation of'} ${file} survives after installation starts writing`, t => {
    const root = makeProject(t);
    const target = path.join(root, file);
    if (existing) fs.writeFileSync(target, '{}');
    const preload = path.join(root, 'late.cjs');
    fs.writeFileSync(preload, `
      const fs = require('node:fs');
      const link = fs.linkSync;
      fs.linkSync = (from, to) => {
        if (to === 'AGENTS.md') fs.writeFileSync('${file}', 'Late changes');
        return link(from, to);
      };
    `);
    assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer],
      options(root, 'claude', 'overwrite', 'yes')), error => failureOutput(error).includes(file));
    assert.equal(fs.readFileSync(target, 'utf8'), 'Late changes');
  });
}

test('a dangling AGENTS.md link never becomes a Claude import', t => {
  const root = makeProject(t);
  if (!fileLink(t, 'missing', path.join(root, 'AGENTS.md'))) return;
  install(root, 'claude');
  assert.ok(!fs.existsSync(path.join(root, 'CLAUDE.md')));
  assert.equal(fs.readlinkSync(path.join(root, 'AGENTS.md')), 'missing');
});

test('the Installer and Story Lookup distinguish unrelated stories from linked novels', async t => {
  const { listNovels, resolveStory } = await import('../src/mcp/story-library.js');
  const root = makeProject(t);
  customise(root, ['stories/news/report.md']);
  assert.deepEqual(listNovels(root), []);
  assert.throws(() => resolveStory(root), /No novels found/);
  assert.doesNotMatch(install(root, 'claude'), /stories\//);
  for (const name of ['stories', 'stories/link']) {
    const project = makeProject(t);
    customise(project, ['original/book/content/chapter.md']);
    const link = path.join(project, name);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(path.join(project, name === 'stories' ? 'original' : 'original/book'), link, 'junction');
    assert.throws(() => listNovels(project), /stories\/.*link.*novels\/.*by hand/i);
    assert.match(install(project, 'claude'), /stories\/.*link.*novels\/.*by hand/i);
    assert.ok(fs.lstatSync(link).isSymbolicLink());
    assert.ok(!fs.existsSync(path.join(project, 'novels')));
  }
});

test('a different stories folder substituted during a prompt stops every write', async t => {
  const root = makeProject(t);
  customise(root, ['stories/first/specification.md', 'NOVEL_WORKFLOW.md']);
  const output = await answerPrompts(root, 'claude', [
    ['Conflict: NOVEL_WORKFLOW.md', '\r', () => {
      fs.renameSync(path.join(root, 'stories'), path.join(root, 'saved'));
      customise(root, ['stories/second/specification.md']);
    }],
  ], 1);
  assert.match(output, /stories.*changed during installation/i);
  assert.deepEqual(fs.readdirSync(root).sort(), ['NOVEL_WORKFLOW.md', 'saved', 'stories']);
});

for (const fail of ['rename', 'cleanup']) {
  test(`a failed ${fail} leaves the original stories and old workflow in place`, t => {
    const root = makeProject(t);
    seedUpgrade(root, [oldFiles[0], '.claude/commands/editor.md']);
    customise(root, ['stories/book/specification.md']);
    const preload = path.join(root, 'locked.cjs');
    fs.writeFileSync(preload, `
      const fs = require('node:fs');
      const rename = fs.renameSync;
      fs.renameSync = (from, to) => {
        if (from === 'stories' && '${fail}' === 'rename') throw new Error('Folder busy');
        if (from.endsWith('writer.md') && '${fail}' === 'cleanup') {
          if (!fs.existsSync('novels/book/specification.md')) throw new Error('Wrong order');
          throw new Error('Locked command');
        }
        return rename(from, to);
      };
    `);
    assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer],
      options(root, 'claude', 'overwrite', 'yes', 'yes')), error => {
      assert.match(failureOutput(error), fail === 'rename' ? /close programs.*locked.*run.*again/i : /Locked command/);
      return true;
    });
    if (fail === 'rename') assert.ok(!fs.existsSync(path.join(root, backupDir)));
    assert.ok(!fs.existsSync(path.join(root, 'novels')));
    assert.equal(fs.readFileSync(path.join(root, 'stories/book/specification.md'), 'utf8'), 'My changes');
    assert.equal(fs.readFileSync(path.join(root, oldFiles[0]), 'utf8'), editedFile(oldFiles[0]));
    assert.ok(fs.existsSync(path.join(root, '.claude/commands/editor.md')));
  });
}

test('declining cleanup still asks about edited Codex policies on retained skills', async t => {
  const root = installOld(t);
  const move = '.agents/skills/novel-editor/agents/openai.yaml';
  const keep = '.agents/skills/novel-writer/agents/openai.yaml';
  customise(root, [move, keep]);
  const output = await answerPrompts(root, 'codex', [
    ['Move these files to the backup?', 'n\r'],
    ['Conflict: ' + move, '\r'],
    ['Conflict: ' + keep, '\x1b[B\r'],
  ]);
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, move), 'utf8'), 'My changes');
  assert.equal(fs.readFileSync(path.join(root, keep), 'utf8'), 'My changes');
  assert.ok(output.slice(output.indexOf('Installation complete')).includes(keep));
  assert.ok(fs.existsSync(path.join(root, '.agents/skills/novel-planner/SKILL.md')));
});

test('declining Story Lookup names stale settings for selected tools and the shared folder only', t => {
  for (const version of ['1.4.1', '1.5.1']) {
    const root = installOld(t, installs[version]);
    const output = install(root, 'antigravity,opencode,claude', 'skip', 'no', 'yes');
    const warnings = output.split('\n').filter(line => /still reads stories\//.test(line));
    for (const tool of ['codex', 'claude', 'opencode']) {
      assert.ok(warnings.some(line => line.includes(path.normalize(settings[tool]))), tool);
      assert.equal(fs.readFileSync(path.join(root, settings[tool]), 'utf8'), installs[version][settings[tool]]);
    }
    assert.equal(warnings.length, 3);
  }
  const root = makeProject(t);
  install(root, allTools);
  assert.doesNotMatch(install(root, allTools, undefined, 'no'), /still reads stories\//);
  fs.writeFileSync(path.join(root, settings.antigravity), '{"mcpServers":{"novel-writer":{"args":["novel-writer-english@1.6.0"]}}}');
  fs.writeFileSync(path.join(root, settings.gemini), '{"mcpServers":{"other":{"args":["novel-writer-english@1.6.0"]}}}');
  const output = install(root, 'codex,gemini', undefined, 'no');
  assert.match(output, /mcp_config\.json.*still reads stories\//);
  assert.doesNotMatch(output, /settings\.json.*still reads/);
});

test('an internal shared tool link still upgrades the policy of a retained Codex skill', t => {
  const root = makeProject(t);
  const file = '.agents/skills/novel-writer/agents/openai.yaml';
  const local = path.join(root, 'shared');
  fs.mkdirSync(local);
  fs.symlinkSync(local, path.join(root, '.agents'), 'junction');
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, shipped[file]);
  install(root, 'codex', 'skip', 'no', 'no');
  assert.ok(!fs.existsSync(target));
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, file), 'utf8'), shipped[file]);
});

test('a protected project root stops the rename before cleanup, even with a writable backup', unixModes, t => {
  const root = makeProject(t);
  install(root, 'claude', undefined, 'no');
  seedUpgrade(root, [oldFiles[0]]);
  customise(root, ['stories/book/specification.md']);
  fs.mkdirSync(path.join(root, backupDir));
  fs.chmodSync(root, 0o555);
  try {
    assert.throws(() => install(root, 'claude', 'skip', 'no', 'yes'), error => /writable/i.test(failureOutput(error)));
    assert.ok(fs.existsSync(path.join(root, oldFiles[0])));
    assert.ok(fs.existsSync(path.join(root, 'stories/book/specification.md')));
    assert.deepEqual(fs.readdirSync(path.join(root, backupDir)), []);
  } finally {
    fs.chmodSync(root, 0o700);
  }
});

test('updating Story Lookup changes only the launch fields in all five settings files', t => {
  const root = makeProject(t);
  const custom = { env: { COLOR: 'blue' }, timeout: 12345, trust: true, enabled: false, disabled_tools: ['list_chapters'] };
  const old = { command: 'old', args: ['old'], cwd: '/old' };
  for (const [key, file] of Object.entries(settings)) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (key === 'codex') {
      fs.writeFileSync(target, `[mcp_servers.novel-writer]
command = "old"
args = ["old"]
cwd = "/old"
enabled = false
disabled_tools = ["list_chapters"]
startup_timeout_sec = 12
[mcp_servers.novel-writer.env]
COLOR = "blue"
`);
    } else if (key === 'opencode') {
      fs.writeFileSync(target, JSON.stringify({ mcp: { 'novel-writer': {
        type: 'local', command: ['old'], cwd: '/old', environment: custom.env, enabled: false, timeout: 12345,
      } } }));
    } else fs.writeFileSync(target, JSON.stringify({ mcpServers: { 'novel-writer': { ...old, ...custom } } }));
  }
  install(root, allTools);
  const read = (key: string) => fs.readFileSync(path.join(root, settings[key]), 'utf8');
  for (const key of ['claude', 'gemini', 'antigravity']) {
    const { command, args, cwd, ...rest } = JSON.parse(read(key)).mcpServers['novel-writer'];
    assert.deepEqual(rest, custom, key);
    assert.notEqual(command, 'old');
    assert.ok(args.includes('mcp'));
    assert.equal(fs.realpathSync.native(cwd), fs.realpathSync.native(root));
  }
  const { command, cwd, ...rest } = JSON.parse(read('opencode')).mcp['novel-writer'];
  assert.deepEqual(rest, { type: 'local', environment: custom.env, enabled: false, timeout: 12345 });
  assert.ok(command.includes('mcp'));
  assert.equal(fs.realpathSync.native(cwd), fs.realpathSync.native(root));
  const codex = codexLookup(parseToml(read('codex')));
  assert.deepEqual(codex.env, custom.env);
  assert.equal(codex.enabled, false);
  assert.deepEqual(codex.disabled_tools, custom.disabled_tools);
  assert.equal(codex.startup_timeout_sec, 12);
  assert.ok(codex.args.includes('mcp'));
  assert.equal(fs.realpathSync.native(String(codex.cwd)), fs.realpathSync.native(root));
});

for (const tool of ['gemini', 'codex']) {
  test(`non-UTF-8 ${tool} settings stop installation before any changes`, t => {
    const root = makeProject(t);
    const file = path.join(root, settings[tool]);
    fs.mkdirSync(path.dirname(file));
    const text = tool === 'codex' ? 'model = "?"' : '{"model":"?"}';
    const bytes = Buffer.from(text);
    bytes[bytes.indexOf('?')] = 0xff;
    fs.writeFileSync(file, bytes);
    assert.throws(() => install(root, 'claude,' + tool), error => {
      const output = failureOutput(error);
      assert.ok(output.includes(path.basename(file)));
      assert.match(output, /UTF-8/);
      return true;
    });
    assert.deepEqual(fs.readFileSync(file), bytes);
    assert.deepEqual(fs.readdirSync(root), [path.dirname(settings[tool])]);
  });
}

for (const [file, token] of [['.claude/skills/novel-plan/SKILL.md', 'name: novel-plan'], ['.mcp.json', '"mcpServers"']]) {
  test(`a full disk leaves no incomplete ${file} or temporary file`, t => {
    const root = makeProject(t);
    const preload = path.join(root, 'full.cjs');
    fs.writeFileSync(preload, `
      const fs = require('node:fs');
      const write = fs.writeFileSync;
      fs.writeFileSync = (target, data, options) => {
        if (typeof data === 'string' && data.includes('${token}')) {
          write(target, data.slice(0, 7), options);
          throw new Error('Disk full');
        }
        return write(target, data, options);
      };
    `);
    assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude')),
      error => /Disk full/.test(failureOutput(error)));
    assert.ok(!fs.existsSync(path.join(root, file)));
    assert.ok(!projectFiles(root).some(file => file.endsWith('.tmp')));
    install(root, 'claude');
    assert.ok(fs.readFileSync(path.join(root, file), 'utf8').includes(token));
  });
}

for (const link of ['stories', 'stories/book']) {
  test(`linked ${link} beside novels/ stops before any writes`, t => {
    const root = makeProject(t);
    customise(root, ['original/book/content/ch1.md', 'novels/current/content/ch2.md']);
    const dest = path.join(root, link);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.symlinkSync(path.join(root, link === 'stories' ? 'original' : 'original/book'), dest, 'junction');
    const before = projectFiles(root);
    assert.throws(() => install(root, 'claude'), error => /stories\/.*novels\//.test(failureOutput(error)));
    assert.deepEqual(projectFiles(root), before);
    assert.ok(fs.lstatSync(dest).isSymbolicLink());
  });
}

test('skipping edited Codex skills keeps their original and customized policies without another prompt', async t => {
  const root = installOld(t);
  const editor = '.agents/skills/novel-editor/';
  const writer = '.agents/skills/novel-writer/';
  const policy = 'agents/openai.yaml';
  customise(root, [editor + 'SKILL.md', writer + 'SKILL.md', writer + policy]);
  const output = await answerPrompts(root, 'codex', [
    ['Move these files to the backup?', '\r'],
    ['Conflict: ' + editor + 'SKILL.md', '\x1b[A\r'],
  ]);
  assert.ok(!output.includes('Conflict: ' + writer + policy));
  assert.equal(fs.readFileSync(path.join(root, editor + policy), 'utf8'), shipped[editor + policy]);
  assert.equal(fs.readFileSync(path.join(root, writer + policy), 'utf8'), 'My changes');
  assert.ok(!fs.existsSync(path.join(root, '.agents/skills/novel-meta', policy)));
});

test('declining Story Lookup warns about old linked settings only inside the project', t => {
  const root = makeProject(t);
  const outside = makeProject(t);
  for (const [tool, dir] of [['claude', root], ['gemini', outside]]) {
    const target = path.join(dir, 'saved.json');
    fs.writeFileSync(target, installs['1.5.1']['.mcp.json']);
    const link = path.join(root, settings[tool]);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    if (!fileLink(t, target, link)) return;
  }
  const output = install(root, 'claude,gemini', 'skip', 'no');
  assert.match(output, /\.mcp\.json.*still reads stories\//);
  assert.doesNotMatch(output, /settings\.json.*still reads stories\//);
  assert.equal(fs.readFileSync(path.join(root, 'saved.json'), 'utf8'), installs['1.5.1']['.mcp.json']);
});

function shareFolders(root: string, tree: string) {
  const shared = path.join(root, '.agents', tree);
  fs.mkdirSync(shared, { recursive: true });
  fs.mkdirSync(path.join(root, '.claude'));
  fs.symlinkSync(shared, path.join(root, '.claude', tree), 'junction');
  return shared;
}

test('incompatible tool-specific content in linked skill folders stops before any change', t => {
  const root = makeProject(t);
  shareFolders(root, 'skills');
  customise(root, ['stories/book/specification.md']);
  seedUpgrade(root, [oldFiles[0]]);
  const before = projectFiles(root);
  assert.throws(() => install(root, 'claude,codex', 'overwrite', 'yes', 'yes'), error => {
    const output = failureOutput(error);
    assert.match(output, /different content/i);
    assert.match(output, /\.claude.*\.agents/);
    return true;
  });
  assert.deepEqual(projectFiles(root), before);
  assert.ok(!fs.existsSync(path.join(root, backupDir)));
  assert.ok(fs.existsSync(path.join(root, 'stories')));
});

test('identical files under linked tool folders are written only once', t => {
  const root = makeProject(t);
  const shared = shareFolders(root, 'templates');
  const output = install(root, 'claude,codex', 'overwrite', 'no');
  assert.ok(fs.existsSync(path.join(shared, 'specification/spec.md')));
  const count = (tree: string) => projectFiles(path.join(source, tree)).length;
  assert.ok(output.includes(`${count('skills') + count('information')} files copied`));
});

// Exercise the same CLI with a skill that needs no tool-specific paths.
test('linked copies differing only by the Codex hint use the shared version in either order', t => {
  const pkg = makeProject(t);
  for (const folder of ['dist/bin', 'dist/src/installer', 'src/installer/legacy-descriptions.json', 'package.json']) {
    fs.cpSync(path.join(source, '..', folder), path.join(pkg, folder), { recursive: true });
  }
  fs.symlinkSync(path.resolve('node_modules'), path.join(pkg, 'node_modules'), 'junction');
  for (const tree of ['skills/novel-example', 'information', 'templates']) fs.mkdirSync(path.join(pkg, 'src', tree), { recursive: true });
  fs.writeFileSync(path.join(pkg, 'src/skills/novel-example/SKILL.md'), '---\nname: novel-example\ndescription: Example\n---\nExample text.\n');
  for (const tools of ['codex,claude', 'claude,codex']) {
    const root = makeProject(t);
    const folder = shareFolders(root, 'skills');
    execFileSync(process.execPath, [path.join(pkg, 'dist/bin/install.js')], options(root, tools, 'skip', 'no'));
    const text = fs.readFileSync(path.join(folder, 'novel-example/SKILL.md'), 'utf8');
    assert.match(text, /Codex CLI.*\$novel-plan/);
    assert.ok(text.endsWith('Example text.\n'));
  }
});

test('publishing a completed file never replaces a name taken after the last check', t => {
  const root = makeProject(t);
  const preload = path.join(root, 'publish-race.cjs');
  fs.writeFileSync(preload, `
    const fs = require('node:fs');
    const link = fs.linkSync;
    fs.linkSync = (from, to) => {
      if (to === 'NOVEL_WORKFLOW.md') fs.writeFileSync(to, 'Author copy');
      return link(from, to);
    };
  `);
  assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude')),
    error => /NOVEL_WORKFLOW\.md/.test(failureOutput(error)));
  assert.equal(fs.readFileSync(path.join(root, 'NOVEL_WORKFLOW.md'), 'utf8'), 'Author copy');
  assert.ok(!projectFiles(root).some(file => file.endsWith('.tmp')));
});

for (const code of ['ENOTSUP', 'EPERM', 'ENOSYS']) {
  test(`new files are published intact when hard links fail with ${code}`, t => {
    const root = makeProject(t);
    const preload = path.join(root, 'no-links.cjs');
    fs.writeFileSync(preload, `
      require('node:fs').linkSync = () => {
        throw Object.assign(new Error('No hard links'), { code: '${code}' });
      };
    `);
    execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude'));
    assert.equal(fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
    assert.equal(fs.readFileSync(path.join(root, '.claude/skills/novel-plan/SKILL.md'), 'utf8'),
      fs.readFileSync(path.join(source, 'skills/novel-plan/SKILL.md'), 'utf8').replaceAll('[user_agent]', '.claude'));
    assert.ok(JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8')).mcpServers['novel-writer']);
    assert.ok(!projectFiles(root).some(file => file.endsWith('.tmp')));
  });
}

test('the rename fallback stops if the author took the name during a failed link', t => {
  const root = makeProject(t);
  const preload = path.join(root, 'fallback-race.cjs');
  fs.writeFileSync(preload, `
    const fs = require('node:fs');
    fs.linkSync = (from, to) => {
      fs.writeFileSync(to, 'Author copy');
      throw Object.assign(new Error('No hard links'), { code: 'ENOTSUP' });
    };
  `);
  assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude')),
    error => /AGENTS\.md appeared during installation/.test(failureOutput(error)));
  assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), 'Author copy');
  assert.ok(!projectFiles(root).some(file => file.endsWith('.tmp')));
});

test('an EEXIST from publication stops even if the competing file has gone', t => {
  const root = makeProject(t);
  const preload = path.join(root, 'exists.cjs');
  fs.writeFileSync(preload, `
    require('node:fs').linkSync = () => {
      throw Object.assign(new Error('File already existed'), { code: 'EEXIST' });
    };
  `);
  assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude', undefined, 'no')),
    error => /File already existed/.test(failureOutput(error)));
  assert.deepEqual(fs.readdirSync(root), ['exists.cjs']);
});

test('upgrades preserve originals and refresh settings without fchmod or a device ID', t => {
  const root = installOld(t);
  const guide = 'NOVEL_WORKFLOW.md';
  customise(root, [guide, 'stories/Book/content/1.md']);
  fs.writeFileSync(path.join(root, '.mcp.json'), '{"other":42}');
  const preload = path.join(root, 'share.cjs');
  fs.writeFileSync(preload, `
    const fs = require('node:fs');
    const stat = fs.lstatSync;
    fs.lstatSync = (...args) => {
      const item = stat(...args);
      if (item) item.ino = item.dev = 0;
      return item;
    };
    fs.fchmodSync = () => {
      throw Object.assign(new Error('No mode bits'), { code: 'ENOTSUP' });
    };
  `);
  execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude', 'overwrite', 'yes', 'yes'));
  const [stamp] = fs.readdirSync(path.join(root, backupDir));
  assert.equal(fs.readFileSync(path.join(root, backupDir, stamp, guide), 'utf8'), 'My changes');
  assert.equal(fs.readFileSync(path.join(root, 'novels/Book/content/1.md'), 'utf8'), 'My changes');
  const config = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8'));
  assert.equal(config.other, 42);
  assert.ok(config.mcpServers['novel-writer']);
});

test('a swapped stories folder is detected even when the volume supplies no inode numbers', t => {
  const root = makeProject(t);
  customise(root, ['stories/Book/content/1.md', 'replacement/Other/content/1.md']);
  const preload = path.join(root, 'no-inodes.cjs');
  fs.writeFileSync(preload, `
    const fs = require('node:fs');
    const stat = fs.lstatSync;
    let checked = false;
    fs.lstatSync = (file, ...args) => {
      if (file !== 'stories') return stat(file, ...args);
      if (checked) {
        fs.renameSync('stories', 'saved');
        fs.renameSync('replacement', 'stories');
      }
      checked = true;
      return Object.assign(stat(file, ...args), { ino: 0, birthtimeMs: 0, mtimeMs: 0 });
    };
  `);
  assert.throws(() => execFileSync(process.execPath, ['--require', preload, installer], options(root, 'claude')),
    error => /stories.*changed during installation/i.test(failureOutput(error)));
  assert.ok(fs.existsSync(path.join(root, 'stories/Other/content/1.md')));
  assert.ok(!fs.existsSync(path.join(root, 'novels')));
});

test('a tool folder with different capitalization gets one warning with its actual name', t => {
  const root = makeProject(t);
  customise(root, ['.Agents/skills/commands/plan/SKILL.md']);
  const output = install(root, 'codex,antigravity', 'skip', 'no');
  const warnings = output.split('\n').filter(line => /older files.*not checked/i.test(line));
  assert.equal(warnings.length, 1);
  assert.ok(warnings[0].includes('.Agents/'));
});
