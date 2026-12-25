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

  const dir = path.join(root, '.gemini/commands/novel');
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
    assert.equal(prompt, source.content.trim(), file);
  }
});

const customFiles = [
  '.claude/templates/memory/constitution.md',
  '.claude/commands/planner.md',
  '.claude/skills/genre-knowledge/romance/SKILL.md',
  '.agents/skills/commands/planner/SKILL.md',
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
  assert.ok(fs.existsSync(path.join(root, '.claude/commands/writer.md')));
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/genre-knowledge/fantasy/SKILL.md')));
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
  const skill = '.claude/skills/genre-knowledge/romance/SKILL.md';
  const guide = 'NOVEL_WORKFLOW.md';
  customise(root, [skill, guide]);
  const output = await answerPrompts(root, 'claude', [
    ['Skip all remaining', '\x1b[B\r'],
    ['Conflict: NOVEL_WORKFLOW.md', '\r'],
  ]);
  assert.ok(output.includes(skill));
  assert.equal(fs.readFileSync(path.join(root, skill), 'utf8'), 'My changes');
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/genre-knowledge/thriller/SKILL.md')));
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
    customise(root, ['.claude/commands/planner.md']);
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
    customise(root, ['.claude/commands/planner.md']);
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
  customise(root, ['.claude/commands/planner.md']);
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
  ['file in place of a folder', '.agents/skills/commands', dest => fs.writeFileSync(dest, 'My file')],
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
    const planner = '.claude/commands/planner.md';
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
