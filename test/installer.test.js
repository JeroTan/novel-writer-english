import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { parse as parseToml } from 'smol-toml';

const installer = fileURLToPath(new URL('../bin/install.js', import.meta.url));
const commands = fileURLToPath(new URL('../src/commands/', import.meta.url));

function makeProject(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-install-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function options(root, tools, conflicts) {
  return {
    cwd: root,
    env: {
      ...process.env,
      TMPDIR: root, TEMP: root, TMP: root,
      NOVEL_WRITER_TOOLS: tools,
      NOVEL_WRITER_CONFLICTS: conflicts,
    },
    encoding: 'utf8',
    timeout: 15000,
  };
}

function install(root, tools, conflicts) {
  return execFileSync(process.execPath, [installer], options(root, tools, conflicts));
}

test('installing all tools preserves every Gemini command as valid TOML', t => {
  const root = makeProject(t);
  install(root, 'claude,gemini,opencode,codex');
  for (const dir of ['.claude', '.gemini', '.opencode', '.agents']) {
    assert.ok(fs.existsSync(path.join(root, dir, 'skills')), dir);
  }
  parseToml(fs.readFileSync(path.join(root, '.codex/config.toml'), 'utf8'));

  const dir = path.join(root, '.gemini/commands');
  const sources = fs.readdirSync(commands).filter(file => file.endsWith('.md'));
  assert.equal(sources.length, 29);
  const files = fs.readdirSync(dir).filter(file => file.endsWith('.toml'));
  assert.deepEqual(files.sort(), sources.map(file => file.replace(/\.md$/, '.toml')).sort());

  const installed = files.map(file => ({
    file,
    ...parseToml(fs.readFileSync(path.join(dir, file), 'utf8')),
  }));
  for (const { file, description, prompt } of installed) {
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

function customise(root, files) {
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), 'My changes');
  }
}

// Give Inquirer a real terminal via the Python standard library.
const interactive = { skip: !['darwin', 'linux'].includes(process.platform) };
async function answerPrompts(root, tools, answers, expectedCode = 0) {
  const child = spawn('python3', [
    '-c', 'import os, pty, sys; sys.exit(os.waitstatus_to_exitcode(pty.spawn(sys.argv[1:])))',
    process.execPath, installer,
  ], options(root, tools));
  let output = '';
  let pending = '';
  child.stdout.on('data', chunk => {
    output += chunk;
    pending += chunk;
    if (answers.length && pending.includes(answers[0][0])) {
      const [, keys, beforeAnswer] = answers.shift();
      beforeAnswer?.();
      child.stdin.write(keys);
      pending = '';
    }
  });
  child.stderr.on('data', chunk => { output += chunk; });
  const [code] = await once(child, 'close');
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
    assert.match(error.stdout, /NOVEL_WRITER_CONFLICTS.*skip.*overwrite/);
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
    assert.match(error.stdout, /NOVEL_WRITER_TOOLS/);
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
  assert.deepEqual(config.profiles, [{ name: 'draft' }, { name: 'edit' }]);
  assert.ok(first.startsWith(before));
  assert.ok(first.includes(after));
  assert.equal(config.mcp_servers['novel-writer'].env, undefined);
  assert.ok(config.mcp_servers['novel-writer'].args.includes('mcp'));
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
  assert.equal(parseToml(updated).mcp_servers['novel-writer'].env, undefined);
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
  assert.ok(parseToml(updated).mcp_servers['novel-writer'].args.includes('mcp'));
});

test('Codex refuses to write an invalid merge and preserves the original file', t => {
  const root = makeProject(t);
  const file = path.join(root, '.codex/config.toml');
  fs.mkdirSync(path.dirname(file));
  const original = 'mcp_servers = "not a table"\n';
  fs.writeFileSync(file, original);
  assert.throws(() => install(root, 'codex'), error => {
    assert.match(error.stdout, /TOML/);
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

for (const link of ['hard link', 'symbolic link']) {
  test(`Overwrite replaces each workflow ${link} without changing its target`, t => {
    const root = makeProject(t);
    const book = path.join(root, 'my-book.md');
    fs.writeFileSync(book, 'Author original manuscript');
    for (const file of customFiles) {
      const dest = path.join(root, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (link === 'hard link') fs.linkSync(book, dest);
      else fs.symlinkSync(book, dest, 'file');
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

const settings = {
  claude: '.mcp.json',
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
  fs.symlinkSync(original, link, 'file');

  assert.throws(() => install(root, 'codex,claude'), error => {
    assert.match(error.stdout, /\.mcp\.json.*symbolic link/);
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
    const snapshot = () => fs.readdirSync(root, { recursive: true })
      .sort().map(entry => {
        const item = path.join(root, entry);
        return [entry, fs.statSync(item).isFile() ? fs.readFileSync(item, 'utf8') : null];
      });
    const before = snapshot();
    assert.throws(() => install(root, 'claude,opencode,' + tool, 'overwrite'), error => {
      assert.ok(error.stdout.includes(path.basename(file)), error.stdout);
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
      assert.match(error.stdout, /config\.toml/);
      assert.match(error.stdout, /remove.*novel-writer/i);
      assert.match(error.stdout, /mcp_servers.*table.*run/i);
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
  fs.symlinkSync(target, guide, 'file');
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
    assert.equal(config.profiles.draft.model, 'writer');
    assert.ok(config.mcp_servers['novel-writer'].args.includes('mcp'));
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
    const before = fs.readdirSync(root, { recursive: true }).sort();

    assert.throws(() => install(root, 'claude,codex', 'overwrite'), error => {
      assert.ok(error.stdout.includes(path.normalize(folder)), error.stdout);
      assert.match(error.stdout, /link.*inside/i);
      return true;
    });
    assert.deepEqual(fs.readdirSync(root, { recursive: true }).sort(), before);
    assert.deepEqual(fs.readdirSync(outside), [file]);
    assert.equal(fs.readFileSync(target, 'utf8'), original);
  });
}

for (const [problem, name, setup] of [
  ['dangling directory link', '.codex', dest => fs.symlinkSync(dest + '-missing', dest, 'junction')],
  ['file in place of a folder', '.agents/skills/novel-planner', dest => fs.writeFileSync(dest, 'My file')],
  ['folder in place of a file', 'NOVEL_WORKFLOW.md', dest => fs.mkdirSync(dest)],
]) {
  test(`a ${problem} stops installation before any changes`, t => {
    const root = makeProject(t);
    const dest = path.join(root, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    setup(dest);
    const before = fs.readdirSync(root, { recursive: true }).sort();

    assert.throws(() => install(root, 'claude,codex', 'overwrite'), error => {
      assert.ok(error.stdout.includes(path.normalize(name)), error.stdout);
      return true;
    });
    assert.deepEqual(fs.readdirSync(root, { recursive: true }).sort(), before);
  });
}

const unixModes = { skip: process.platform === 'win32' };
for (const [name, choice, mode] of [
  ['.codex', 'overwrite', 0o555],
  ['.codex/config.toml', 'skip', 0o400],
  ['.agents/skills', 'overwrite', 0o555],
  ['NOVEL_WORKFLOW.md', 'overwrite', 0o444],
]) {
  test(`the Installer checks write access to ${name} before making changes`, unixModes, t => {
    const root = makeProject(t);
    const planner = '.claude/skills/novel-planner/SKILL.md';
    customise(root, [planner]);
    const dest = path.join(root, name);
    fs.mkdirSync(path.join(root, '.codex'));
    fs.writeFileSync(path.join(root, settings.codex), 'model = "private"\n');
    if (name === '.agents/skills') fs.mkdirSync(dest, { recursive: true });
    if (name === 'NOVEL_WORKFLOW.md') fs.writeFileSync(dest, 'Protected');
    const before = fs.readdirSync(root, { recursive: true }).sort();
    fs.chmodSync(dest, mode);
    try {
      assert.throws(() => install(root, 'claude,codex', choice), error => {
        assert.ok(error.stdout.includes(name), error.stdout);
        assert.match(error.stdout, /write|writable/i);
        return true;
      });
      assert.deepEqual(fs.readdirSync(root, { recursive: true }).sort(), before);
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

test('directory links resolve parent segments after following nested links', unixModes, t => {
  const root = makeProject(t);
  const outside = makeProject(t);
  const child = path.join(outside, 'child');
  fs.mkdirSync(child);
  fs.symlinkSync(child, path.join(root, 'redirect'));
  fs.symlinkSync('redirect/..', path.join(root, '.codex'));

  assert.throws(() => install(root, 'codex'), error => {
    assert.match(error.stdout, /link.*\.codex.*inside/i);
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

test('importing the package does not start an installation', t => {
  const root = makeProject(t);
  const entry = new URL('../bin/install.js', import.meta.url);
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', `await import('${entry.href}')`],
    options(root, 'claude'));
  assert.equal(output, '');
  assert.deepEqual(fs.readdirSync(root), []);
});

const toolDirs = { claude: '.claude', gemini: '.gemini', opencode: '.opencode', codex: '.agents' };

test('each tool gets all 26 automatic Novel Skills under their frontmatter names', t => {
  const root = makeProject(t);
  const output = install(root, Object.keys(toolDirs).join(','));
  const source = fileURLToPath(new URL('../src/skills/', import.meta.url));
  const names = fs.readdirSync(source, { recursive: true })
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
    for (const file of fs.readdirSync(root, { recursive: true })) {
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

test('Novel Command names and references agree across shipped content and documentation', () => {
  const names = fs.readdirSync(commands).filter(file => file.endsWith('.md'))
    .map(file => path.basename(file, '.md'));
  assert.equal(names.length, 29);
  for (const name of names) {
    assert.match(name, /^novel-(?!utility-)[a-z0-9-]+$/);
    assert.equal(matter.read(path.join(commands, name + '.md')).data.name, name);
  }

  const oldNames = names.map(name => name.slice('novel-'.length));
  const root = fileURLToPath(new URL('../', import.meta.url));
  const content = fs.readdirSync(path.join(root, 'src'), { recursive: true })
    .filter(file => /\.(md|json)$/.test(file)).map(file => path.join('src', file));
  const scripts = ['bin/install.js', 'bin/mcp-server.js', 'src/mcp/story-library.js'];
  for (const file of ['README.md', 'SKILL.md', ...scripts, ...content]) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    // Story Lookup can name a recovery target even on rarely encountered format errors.
    if (file === 'src/mcp/story-library.js') {
      for (const [, target] of source.matchAll(/\bcommand:\s*['"`]([^'"`]+)['"`]/g)) {
        assert.ok(names.includes(target), `${file} suggests unknown recovery command ${target}`);
      }
    }
    assert.doesNotMatch(source, /(?:^|[\s`"'(>\[*:])\/novel\//m, `${file} uses a folder-style command`);
    for (const [, target] of source.matchAll(/[/$]novel-command-cross-check[ \t]+[/$]?([a-z][\w-]*)/g)) {
      assert.ok(names.includes(target), `${file} cross-checks unknown command ${target}`);
    }
    // A bare word like "editor" can be a role. Check command labels and old compound names.
    for (const [, label, command] of source.matchAll(/`([a-z][\w-]*)`(\s+command\b)?/gi)) {
      if (command || label.startsWith('utility-') || (label.includes('-') && oldNames.includes(label))) {
        assert.ok(names.includes(label), `${file} names unknown command ${label}`);
      }
    }

    // Ignore file paths and the built-in MCP command. Codex also accepts $skill references.
    const references = source.matchAll(/(?:^|[\s`"'(>\[*:])(?:\/|\$(?=novel-))([a-z][\w-]*)(?![\w/*-])/gm);
    const seen = new Set();
    for (const [, name] of references) {
      if (name === 'mcp') continue;
      assert.ok(names.includes(name), `${file} refers to unknown /${name}`);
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
