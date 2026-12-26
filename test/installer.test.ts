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
import matter from 'gray-matter';
import { parse as parseToml } from 'smol-toml';

const installer = fileURLToPath(new URL('../bin/install.js', import.meta.url));
const commands = fileURLToPath(new URL('../../src/commands/', import.meta.url));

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

test('installing all tools preserves every Gemini command as valid TOML', t => {
  const root = makeProject(t);
  install(root, 'claude,gemini,opencode,codex,antigravity');
  for (const dir of ['.claude', '.gemini', '.opencode', '.agents']) {
    assert.ok(fs.existsSync(path.join(root, dir, 'skills')), dir);
  }
  parseToml(fs.readFileSync(path.join(root, '.codex/config.toml'), 'utf8'));

  const dir = path.join(root, '.gemini/commands');
  const sources = fs.readdirSync(commands).filter(file => file.endsWith('.md'));
  assert.equal(sources.length, 29);
  const files = fs.readdirSync(dir).filter(file => file.endsWith('.toml'));
  assert.deepEqual(files.sort(), sources.map(file => file.replace(/\.md$/, '.toml')).sort());

  for (const file of files) {
    const { description, prompt } = parseToml(fs.readFileSync(path.join(dir, file), 'utf8'));
    assert.ok(typeof prompt === 'string', file);
    const source = matter.read(path.join(commands, path.basename(file, '.toml') + '.md'));
    assert.equal(description, source.data.description, file);
    assert.match(prompt, /# User Input: {{args}}/, file);
    assert.equal(prompt, source.content.trim().replaceAll('$ARGUMENTS', '{{args}}'), file);
  }
});

const customFiles = [
  '.claude/templates/memory/constitution.md',
  '.claude/skills/novel-planner/SKILL.md',
  '.claude/skills/genre-knowledge-romance/SKILL.md',
  '.agents/skills/novel-planner/SKILL.md',
  'NOVEL_WORKFLOW.md',
];

function customise(root: string, files: string[]) {
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), 'My changes');
  }
}

// Give Inquirer a real terminal via the Python standard library.
const interactive = { skip: !['darwin', 'linux'].includes(process.platform) && 'Requires Python’s Unix pty module' };
type Answer = [prompt: string, keys: string, beforeAnswer?: (output: string) => void];

async function answerPrompts(root: string, tools: string | undefined, answers: Answer[], expectedCode = 0) {
  const child = spawn('python3', [
    '-c', 'import os, pty, sys; sys.exit(os.waitstatus_to_exitcode(pty.spawn(sys.argv[1:])))',
    process.execPath, installer,
  ], options(root, tools, undefined, answers.some(([prompt]) => prompt === lookupQuestion) ? undefined : 'yes'));
  let rawOutput = '';
  let pending = '';
  child.stdout.on('data', chunk => {
    rawOutput += chunk;
    // A terminal escape sequence can span chunks, so strip it after buffering.
    pending += chunk;
    if (answers.length && stripVTControlCharacters(pending).replace(/\s+/g, ' ').includes(answers[0][0])) {
      const [, keys, beforeAnswer] = answers[0];
      answers.shift();
      beforeAnswer?.(stripVTControlCharacters(rawOutput));
      child.stdin.write(keys);
      pending = '';
    }
  });
  child.stderr.on('data', chunk => { rawOutput += chunk; });
  const [code] = await once(child, 'close');
  const output = stripVTControlCharacters(rawOutput);
  assert.equal(code, expectedCode, output);
  assert.equal(answers.length, 0, output);
  if (!expectedCode) assert.match(output, /Installation complete/, output);
  return output;
}

test('Skip all remaining keeps custom files across tools and installs missing files', interactive, async t => {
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
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/genre-knowledge-fantasy/SKILL.md')));
  assert.ok(fs.existsSync(path.join(root, '.claude/templates/memory/personal-voice.md')));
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

test('with tools preselected, Skip applies only to the named file', interactive, async t => {
  const root = makeProject(t);
  const skill = '.claude/skills/genre-knowledge-romance/SKILL.md';
  const guide = 'NOVEL_WORKFLOW.md';
  customise(root, [skill, guide]);
  const output = await answerPrompts(root, 'claude', [
    ['Skip all remaining', '\x1b[B\r'],
    ['Conflict: NOVEL_WORKFLOW.md', '\r'],
  ]);
  assert.ok(output.includes(skill));
  assert.equal(fs.readFileSync(path.join(root, skill), 'utf8'), 'My changes');
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/genre-knowledge-thriller/SKILL.md')));
  assert.notEqual(fs.readFileSync(path.join(root, guide), 'utf8'), 'My changes');
});

function codexLookup(config: Record<string, unknown>) {
  return z.object({
    'novel-writer': z.looseObject({ args: z.array(z.string()) }),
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
OLD = "remove-me"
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
  assert.equal(codexLookup(config).env, undefined);
  assert.ok(codexLookup(config).args.includes('mcp'));
  assert.doesNotMatch(first, /old-command|remove-me/);

  install(root, 'codex');
  assert.equal(fs.readFileSync(file, 'utf8'), first);
});

test('reinstalling Codex keeps Author settings inside old markers and removes stale subtables outside', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  install(root, 'codex');
  const previous = fs.readFileSync(file, 'utf8');
  const settings = '# custom tool\n[mcp_servers.other]\ncommand = "other"\n';
  const edited = previous.replace('# <<<', settings + '# <<<');
  fs.writeFileSync(file, edited + '[mcp_servers.novel-writer.env]\nOLD = "stale"\n');
  install(root, 'codex');
  const updated = fs.readFileSync(file, 'utf8');
  assert.ok(updated.includes(settings));
  assert.equal(codexLookup(parseToml(updated)).env, undefined);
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
    customise(root, ['.claude/skills/novel-planner/SKILL.md']);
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

test('Overwrite all remaining replaces several files after one answer across tools', interactive, async t => {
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
  test(`Codex merges ${state} settings saved during a prompt`, interactive, async t => {
    const root = makeProject(t);
    customise(root, ['.claude/skills/novel-planner/SKILL.md']);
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

test('a settings link created during a prompt is left intact', interactive, async t => {
  const root = makeProject(t);
  customise(root, ['.claude/skills/novel-planner/SKILL.md']);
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
  ['.claude/templates/memory', 'constitution.md'],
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
  ['file in place of a folder', '.agents/skills/novel-planner', (dest: string) => fs.writeFileSync(dest, 'My file')],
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
    const planner = '.claude/skills/novel-planner/SKILL.md';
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

test('an Author can skip a protected guide but cannot overwrite it at the prompt', interactive, async t => {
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
    assert.ok(fs.existsSync(path.join(root, '.claude/skills/novel-planner/SKILL.md')));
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

const toolDirs = { claude: '.claude', gemini: '.gemini', opencode: '.opencode', codex: '.agents', antigravity: '.agents' };

test('each tool gets all 26 automatic Novel Skills under their frontmatter names', t => {
  const root = makeProject(t);
  const output = install(root, Object.keys(toolDirs).join(','));
  const source = fileURLToPath(new URL('../../src/skills/', import.meta.url));
  const names = fs.readdirSync(source, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('SKILL.md'))
    .map(file => matter.read(path.join(source, file)).data.name);
  assert.equal(new Set(names).size, 26);
  for (const dir of Object.values(toolDirs)) {
    for (const name of names) {
      const folder = path.join(root, dir, 'skills', name);
      const { data } = matter.read(path.join(folder, 'SKILL.md'));
      assert.equal(data.name, name);
      assert.ok(!data['disable-model-invocation'], name);
      assert.ok(!fs.existsSync(path.join(folder, 'agents/openai.yaml')), name);
    }
  }
  assert.equal(output.match(/26 Novel Skills\b/g)?.length, 4);
});

const genres = ['fantasy', 'horror', 'mystery', 'romance', 'scifi', 'thriller'];

test('the setting detector routes six genres to shipped Novel Skills and keeps unsupported genres detectable', t => {
  const root = makeProject(t);
  install(root, 'claude');
  const detector = fs.readFileSync(path.join(root, '.claude/skills/setting-detector/SKILL.md'), 'utf8');
  for (const genre of genres) {
    const keyword = genre === 'scifi' ? 'sci-fi' : genre;
    const mapping = detector.split('\n').find(line => line.includes('"' + keyword + '"'));
    assert.ok(mapping?.includes(`[user_agent]/skills/genre-knowledge-${genre}/SKILL.md`), genre);
  }
  for (const keyword of ['historical', 'wuxia', 'cultivation', 'revenge', 'regression']) {
    assert.ok(detector.includes('"' + keyword + '"'), keyword);
  }
  assert.match(detector, /no genre file is shipped/i);
  assert.match(detector, /constitution and specification/i);
});

test('every skill path and shipped template or genre file resolves for every tool', t => {
  for (const [tool, dir] of Object.entries(toolDirs)) {
    const root = makeProject(t);
    install(root, tool);
    let checkedGenre = false;
    for (const file of fs.readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(md|toml|json|yaml)$/.test(file)) continue;
      const text = fs.readFileSync(path.join(root, file), 'utf8');
      for (const token of text.split(/[\s`"'<>(),|]+/)) {
        const reference = token.replace(/^\.\//, '').replace(/\.$/, '');
        if (reference.startsWith('skills/') || reference.endsWith('/SKILL.md')) {
          assert.ok(reference.startsWith('[user_agent]/skills/'), `${file} has a nonportable skill path ${reference}`);
        }

        // Project files are created by the Author. Check package files and stale genre links.
        const bundled = reference.startsWith('[user_agent]/') || reference.startsWith('templates/');
        const knowledgeFile = reference.startsWith('knowledge-base/') && reference.endsWith('.md');
        if (!bundled && !knowledgeFile) continue;
        const target = reference.replace('[user_agent]', dir).replace(/\/\*\*$/, '/');
        const placeholder = /\[(?:detected-)?genre\]|\*/;
        const dynamic = placeholder.test(target);
        if (dynamic) checkedGenre = true;
        for (const genre of dynamic ? genres : ['']) {
          const expanded = target.replace(placeholder, genre);
          assert.ok(fs.existsSync(path.join(root, expanded)), `${file} refers to missing ${expanded}`);
        }
      }
    }
    assert.ok(checkedGenre, tool);
  }
});

test('Novel Command names and references agree across shipped content and documentation', t => {
  const names = fs.readdirSync(commands).filter(file => file.endsWith('.md'))
    .map(file => path.basename(file, '.md'));
  assert.equal(names.length, 29);
  for (const name of names) {
    assert.match(name, /^novel-(?!utility-)[a-z0-9-]+$/);
    assert.equal(matter.read(path.join(commands, name + '.md')).data.name, name);
  }

  const oldNames = [...legacyFiles.keys()].filter(file => file.startsWith('.claude/commands/'))
    .map(file => path.basename(file, '.md'));
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const content = fs.readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
    // Historical descriptions intentionally quote old commands and never appear as instructions.
    .filter(file => file !== path.join('installer', 'legacy-descriptions.json') && /\.(md|json)$/.test(file))
    .map(file => path.join('src', file));
  const scripts = ['bin/install.ts', 'bin/cli.ts', 'bin/mcp-server.ts', 'src/mcp/story-library.ts'];
  const installed = makeProject(t);
  install(installed, Object.keys(toolDirs).join(','), undefined, 'no');
  const rendered = fs.readdirSync(installed, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.(md|yaml|toml|json)$/.test(file))
    .map(file => path.join(installed, file));
  for (const file of ['README.md', 'SKILL.md', ...scripts, ...content, ...rendered]) {
    const raw = fs.readFileSync(path.resolve(root, file), 'utf8');
    const source = file.endsWith('.toml') ? Object.values(parseToml(raw)).join('\n') : raw;
    // Story Lookup can name a recovery target even on rarely encountered format errors.
    if (file === 'src/mcp/story-library.ts') {
      for (const [, target] of source.matchAll(/\bcommand:\s*['"`]([^'"`]+)['"`]/g)) {
        assert.ok(names.includes(target), `${file} suggests unknown recovery command ${target}`);
      }
    }
    assert.doesNotMatch(source, /(?:^|[\s`"'(>\[*:])\/novel\//m, `${file} uses a folder-style command`);
    for (const [, target] of source.matchAll(/[/$]novel-command-cross-check[ \t]+[/$]?([a-z][\w-]*)/g)) {
      assert.ok(!oldNames.includes(target), `${file} cross-checks old command ${target}`);
    }
    // A bare word like "editor" can be a role. Check command labels and old compound names.
    for (const [, label, command] of source.matchAll(/`([a-z][\w-]*)`(\s+command\b)?/gi)) {
      if (command || label.includes('-')) {
        assert.ok(!oldNames.includes(label), `${file} names old command ${label}`);
      }
    }

    // Ignore file paths and the built-in MCP command. Codex also accepts $skill references.
    const references = source.matchAll(/(?:^|[\s`"'(>\[*:])([/$])([a-z][\w-]*)(?![\w/-]|\*(?!\*))/gm);
    const seen = new Set<string>();
    for (const [, prefix, name] of references) {
      if (name === 'mcp') continue;
      if (prefix === '$' && !name.startsWith('novel-') && !oldNames.includes(name)) continue;
      assert.ok(names.includes(name), `${file} refers to unknown ${prefix}${name}`);
      seen.add(name);
    }
    if (file === 'README.md' || file.endsWith('NOVEL_WORKFLOW.md')) {
      assert.deepEqual([...seen].sort(), [...names].sort(), file);
    }
  }
});

test('all 29 Novel Commands use only the native location, with explicit invocation and Author input', t => {
  const root = makeProject(t);
  install(root, Object.keys(toolDirs).join(','));
  const names = fs.readdirSync(commands).filter(file => file.endsWith('.md'))
    .map(file => path.basename(file, '.md'));
  for (const dir of Object.values(toolDirs)) {
    const skills = path.join(root, dir, 'skills');
    const customCommands = path.join(root, dir, 'commands');
    const asSkill = dir === '.claude' || dir === '.agents';
    assert.equal(fs.readdirSync(skills).length, asSkill ? 55 : 26, dir);
    if (asSkill) {
      assert.ok(!fs.existsSync(customCommands), dir);
    } else {
      const extension = dir === '.gemini' ? '.toml' : '.md';
      assert.deepEqual(fs.readdirSync(customCommands).sort(), names.map(name => name + extension).sort());
    }
    if (dir === '.gemini') continue; // TOML prompts are checked separately.
    for (const name of names) {
      const file = asSkill ? path.join(skills, name, 'SKILL.md') : path.join(customCommands, name + '.md');
      const { data, content } = matter.read(file);
      assert.equal(data.name, asSkill ? name : undefined, file);
      assert.equal(data['disable-model-invocation'], true, file);
      assert.match(content, /# User Input: \$ARGUMENTS/, file);
      if (dir === '.agents') {
        const yaml = fs.readFileSync(path.join(skills, name, 'agents/openai.yaml'), 'utf8');
        assert.equal(matter('---\n' + yaml + '\n---\n').data.policy.allow_implicit_invocation, false);
        assert.ok(content.includes('Treat text after `/' + name + '`'), file);
        const lead = content.split('# User Input:')[0];
        assert.match(lead, /another Novel Command/, file);
        assert.match(lead, /\$novel-.*in Codex CLI/, file);
        assert.match(lead, /\/novel-.*elsewhere/, file);
      }
    }
  }
});

test('Codex Authors can find the explicit skill invocation in the next steps and guide', t => {
  const root = makeProject(t);
  const output = install(root, 'codex');
  assert.match(output, /\$novel-constitution/);
  const guide = fs.readFileSync(path.join(root, 'NOVEL_WORKFLOW.md'), 'utf8');
  assert.match(guide, /\$novel-planner plan next 5 chapters/);
});

test('requirement keywords work without unshipped files and style guides are optional', t => {
  const root = makeProject(t);
  install(root, 'claude');
  const skill = (name: string) => fs.readFileSync(path.join(root, '.claude/skills', name, 'SKILL.md'), 'utf8');
  const detector = skill('requirement-detector');
  assert.doesNotMatch(detector, /requirements\//);
  assert.match(detector, /"fast paced".*skills\/pacing-rhythm\/SKILL.md/);
  assert.match(detector, /"emotional".*skills\/emotional-interiority\/SKILL.md/);
  for (const keyword of ['angst', 'sweet', 'literary', 'authentic']) {
    assert.ok(detector.includes('"' + keyword + '"'));
  }
  assert.match(skill('novel-writer'), /optional.*knowledge-base\/styles\//i);
});

const lookupQuestion = 'Add the story lookup MCP? It lets your AI agent look up your characters, places, glossary and chapters directly instead of searching through files. It is read-only and never changes your story.';

test('Story Lookup prompt explains the choice and defaults to Yes', interactive, async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, 'claude', [[lookupQuestion, '\r']]);
  assert.match(output, /MCP configured/);
  assert.ok(fs.existsSync(path.join(root, settings.claude)));
});

test('declining Story Lookup installs workflows without settings, cache or claims of setup', interactive, async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, Object.keys(settings).join(','), [[lookupQuestion, 'n\r']]);
  for (const file of Object.values(settings)) assert.ok(!fs.existsSync(path.join(root, file)), file);
  assert.ok(!fs.existsSync(path.join(root, 'novel-writer-english-mcp')));
  assert.doesNotMatch(output, /MCP configured|MCP tools are discovered/);
  const guide = fs.readFileSync(path.join(root, 'NOVEL_WORKFLOW.md'), 'utf8');
  assert.doesNotMatch(guide, /Installed MCP|Installer adds project MCP/);
  for (const name of ['novel-guide-me', 'novel-planner', 'novel-writer']) {
    const command = fs.readFileSync(path.join(root, '.claude/skills', name, 'SKILL.md'), 'utf8');
    assert.match(command, /(?:otherwise|unavailable,) .*files directly/i);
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
  assert.equal(fs.readdirSync(path.join(root, '.agents/skills')).length, 55);
  assert.ok(fs.existsSync(path.join(root, '.agents/templates/memory/constitution.md')));
  assert.ok(!fs.existsSync(path.join(root, '.codex')));
});

test('the tool picker selects Antigravity by default and leaves Gemini CLI unticked', interactive, async t => {
  const root = makeProject(t);
  const output = await answerPrompts(root, undefined, [['Which AI tools', '\r']]);
  assert.match(output, /Gemini CLI/);
  assert.ok(fs.existsSync(path.join(root, '.agents/mcp_config.json')));
  assert.ok(!fs.existsSync(path.join(root, '.gemini')));
});

test('Codex and Antigravity share one copy and one conflict decision per workflow file', interactive, async t => {
  const root = makeProject(t);
  const file = '.agents/skills/novel-planner/SKILL.md';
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
  assert.match(first, /Kept 0 existing files/);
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
  assert.match(output, /Moved 7 files/);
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

test('cleanup asks once for all listed paths and Enter keeps them', interactive, async t => {
  for (const [answer, move] of [['\r', false], ['y\r', true]] as const) {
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

test('cleanup waits for conflict decisions and rechecks settings before moving anything', interactive, async t => {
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

test('cleanup refuses a source directory replaced by a link during confirmation', interactive, async t => {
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

test('cleanup never follows a backup link or merges into an existing timestamp', interactive, async t => {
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

test('the complete four-tool legacy install moves all 208 files with their original bytes', t => {
  const root = makeProject(t);
  assert.equal(legacyFiles.size, 208);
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
  ['claude', '.claude/skills/pacing-rhythm', '.claude/skills/writing-techniques/pacing-rhythm/SKILL.md'],
  ['codex', '.agents/skills/novel-planner', '.agents/skills/commands/planner/SKILL.md'],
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
  fs.writeFileSync(path.join(root, 'novel-writer-english-mcp'), 'Author file');
  assert.throws(() => install(root, allTools, 'skip', 'yes', 'yes'));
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

test('a destination that appeared during installation prevents cleanup and writes', interactive, async t => {
  const root = makeProject(t);
  seedUpgrade(root, [oldFiles[0], 'NOVEL_WORKFLOW.md']);
  const late = '.claude/skills/novel-planner/SKILL.md';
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

test('cleanup rechecks ownership if a file was replaced during confirmation', interactive, async t => {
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
