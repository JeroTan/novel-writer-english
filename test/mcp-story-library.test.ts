import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { z } from 'zod';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { parse as parseJsonc } from 'jsonc-parser';
import { parse as parseToml } from 'smol-toml';
import { createNovelWorkflowServer } from '../bin/mcp-server.js';
import {
  buildMcpCommand,
  decodeProjectRoot,
  getMcpCachePath,
  installMcpConfig,
  resetMcpCache,
} from '../src/installer/mcp-config.js';
import { StoryLibrary, WorkflowDataError } from '../src/mcp/story-library.js';

function makeProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-mcp-'));
  const storyRoot = path.join(root, 'novels', 'clockwork-city');
  fs.mkdirSync(path.join(storyRoot, 'knowledge', 'journal'), { recursive: true });
  fs.mkdirSync(path.join(storyRoot, 'content', 'saga_0001', 'arc_0001'), { recursive: true });

  fs.writeFileSync(path.join(storyRoot, 'content', 'chapter_00002.md'), `# Chapter 2: The Broken Key

Mara studies the key in the Brass Market.
`);
  fs.writeFileSync(path.join(storyRoot, 'content', 'saga_0001', 'arc_0001', 'chapter_00001.md'), `# Chapter 1: Sparks in Brass

Mara enters the Brass Market.
`);
  fs.writeFileSync(path.join(storyRoot, 'content', 'saga_0001', 'arc_0001', 'chapter_00010.md'), `# Chapter 10: The Moon Archive

Mara confronts Hale in the archive.
`);
  fs.writeFileSync(path.join(storyRoot, 'content', 'saga_0001', 'arc_0001', 'chapter_00001.notes.md'), '# Chapter 1: Notes\n');
  fs.writeFileSync(path.join(storyRoot, 'content', 'saga_0001', 'index.md'), '# Saga index\n');
  fs.writeFileSync(path.join(storyRoot, 'content', 'saga_0001', 'arc_0001', 'chapter_00003.txt'), 'Not a Markdown chapter.\n');

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'character-profiles.md'), `# Character Profiles

## Mara Voss
- **Role**: Protagonist
- **Aliases/Nicknames**: Gearwitch
- **Core Motivation**: Find her missing brother.

## Inspector Hale
- **Role**: Rival investigator
- **Core Motivation**: Protect the city archive.
`);

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'locations.md'), `# Location Database

## Brass Market
- **Type**: District
- **Significance**: Mara finds the broken key here.
- **Sensory Details**: Hot oil, bells, and copper dust.

## Moon Archive
- **Type**: Library
- **Significance**: Hale guards the forbidden records.
`);

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'glossary.md'), `# Glossary

## World & Setting Terms

### Ghost Gear
- **Definition**: A machine part that remembers its last owner.
- **Context**: Illegal salvage.

## Cultural Terms & Slang

### Tock
- **Meaning**: A minute on the archive clock.
`);

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'journal', 'character-journal.json'), JSON.stringify({
    'Mara Voss': { events: [
      {
        timestamp: '2026-12-24T10:00:00Z', chapter: 3, description: 'Drops a coin and burns the map.',
        location: 'Moon Archive', condition: 'Bruised',
        items: [{ name: 'Coin', quantity: -1 }, { name: 'Map', quantity: -1 }],
        relationships: [{ with: 'Inspector Hale', now: 'Suspicious' }],
      },
      {
        timestamp: '2026-12-26T10:00:00Z', chapter: 1, description: 'Buys supplies.',
        location: 'Brass Market', condition: 'Well',
        items: [{ name: 'Coin', quantity: 3 }, { name: 'Map', quantity: 1 }, { name: 'Match', quantity: 1 }],
        relationships: [{ with: 'Inspector Hale', now: 'Strangers' }, { with: 'Ilya', now: 'Friends' }],
      },
      {
        timestamp: '2026-12-23T10:00:00Z', chapter: 3, storyTime: 'Day 2, dusk',
        description: 'Trades her last match for a key.',
        items: [{ name: 'Broken Key', quantity: 1 }, { name: 'Match', quantity: -1 }],
        relationships: [{ with: 'Inspector Hale', now: 'Allies' }],
      },
    ] },
    'Inspector Hale': { events: [
      { timestamp: '2026-12-24T12:00:00Z', chapter: 2, description: 'Guards the records.', location: 'Moon Archive' },
    ] },
  }));

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'journal', 'location-journal.json'), JSON.stringify({
    'Moon Archive': { events: [
      { timestamp: '2026-12-25T12:00:00Z', chapter: 3, description: 'Doors close.', present: ['Mara Voss', 'Ilya'], condition: 'Locked' },
    ] },
  }));
  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'journal', 'plot-journal.json'), JSON.stringify({
    'Missing brother': { status: 'open', events: [
      { timestamp: '2026-12-25T10:00:00Z', chapter: 1, description: 'A letter arrives.', type: 'planted' },
      { timestamp: '2026-12-25T11:00:00Z', chapter: 3, description: 'The handwriting matches.', type: 'hint' },
    ] },
  }));

  fs.writeFileSync(path.join(storyRoot, 'knowledge', 'strategies.md'), `# Strategies

## [Strategy Name]

## Memory Echo
- **Used by**: Mara Voss, Inspector Hale
- **What it does**: A gear plays back its last sound.
- **Limit or cost**: Cracks the gear.
- **Could be used for**: Finding a password.

## Forged Seal
- **Used by**: Inspector Hale
- **What it does**: Copies Mara Voss's signature.
- **Limit or cost**: Requires fresh wax.
`);

  return root;
}

test('story library lists and searches canonical files', t => {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const library = new StoryLibrary(root);

  assert.deepEqual(library.listNovels(), ['clockwork-city']);
  assert.equal(library.listCharacters().count, 2);
  assert.equal(library.searchCharacters('gearwitch').characters[0].name, 'Mara Voss');
  assert.equal(library.searchSettings('copper').settings[0].name, 'Brass Market');
  assert.equal(library.listGlossary('remember owner').glossary[0].name, 'Ghost Gear');
  assert.equal(library.characterStates('broken key').states[0].name, 'Mara Voss');
  assert.equal(library.validate().valid, true);
});

test('story library discovers flat and nested chapters with hierarchy metadata', t => {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const library = new StoryLibrary(root);

  const result = library.listChapters();

  assert.equal(result.novel, 'clockwork-city');
  assert.equal(result.count, 3);
  assert.equal(result.chapterFileCount, 3);
  assert.equal(result.uniqueChapterCount, 3);
  assert.equal(result.returned, 3);
  assert.equal(result.truncated, false);
  assert.equal(result.latestChapterNumber, 10);
  assert.equal(result.gapCount, 7);
  assert.deepEqual(result.gaps, [3, 4, 5, 6, 7, 8, 9]);
  assert.equal(result.gapsTruncated, false);
  assert.deepEqual(result.gapRanges, [{ start: 3, end: 9, count: 7 }]);
  assert.deepEqual(result.duplicates, []);
  assert.deepEqual(result.chapters.map(chapter => chapter.number), [1, 2, 10]);
  assert.deepEqual(result.chapters.map(chapter => chapter.title), [
    'Sparks in Brass',
    'The Broken Key',
    'The Moon Archive',
  ]);

  assert.deepEqual(result.chapters[0], {
    number: 1,
    title: 'Sparks in Brass',
    path: 'novels/clockwork-city/content/saga_0001/arc_0001/chapter_00001.md',
    relativeContentPath: 'saga_0001/arc_0001/chapter_00001.md',
    groupPath: 'saga_0001/arc_0001',
    hierarchy: [
      { type: 'saga', name: 'saga_0001' },
      { type: 'arc', name: 'arc_0001' },
    ],
  });
  assert.deepEqual(result.chapters[1], {
    number: 2,
    title: 'The Broken Key',
    path: 'novels/clockwork-city/content/chapter_00002.md',
    relativeContentPath: 'chapter_00002.md',
    groupPath: '',
    hierarchy: [],
  });

  const limited = library.listChapters(undefined, 2);
  assert.equal(limited.count, 3);
  assert.equal(limited.returned, 2);
  assert.equal(limited.truncated, true);
  assert.equal(limited.hasMore, true);
  assert.equal(limited.nextOffset, 2);
  assert.equal(limited.latestChapterNumber, 10);
  assert.deepEqual(limited.chapters.map(chapter => chapter.number), [1, 2]);

  const descending = library.listChapters(undefined, 2, 1, 'descending');
  assert.equal(descending.order, 'descending');
  assert.equal(descending.offset, 1);
  assert.deepEqual(descending.chapters.map(chapter => chapter.number), [2, 1]);
  assert.equal(descending.hasMore, false);
  assert.equal(descending.nextOffset, null);
});

test('story library handles ranges, duplicates, heading fallback, and large gaps safely', t => {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const contentRoot = path.join(root, 'novels', 'clockwork-city', 'content');
  const customRoot = path.join(contentRoot, 'volume_alpha', 'part_beta');
  fs.mkdirSync(customRoot, { recursive: true });

  fs.writeFileSync(path.join(contentRoot, 'saga_0001', 'arc_0001', 'chapter_00002.md'), '# Chapter 2: Duplicate\n');
  fs.writeFileSync(path.join(customRoot, '[20-22].md'), '# Chapter 20: Combined Chapters\n\nThe bell rang.\n');
  fs.writeFileSync(path.join(customRoot, 'finale.md'), '# Chapter 30 — Heading Fallback\n\nNo one came.\n');
  fs.writeFileSync(path.join(customRoot, 'chapter_01000.md'), '# Chapter 1000: Far Future\n\nThe clock stops.\n');
  fs.writeFileSync(path.join(customRoot, 'chapter_999999999999999999999.md'), '# Not a chapter\n');

  const result = new StoryLibrary(root).listChapters(undefined, 50);

  assert.equal(result.chapterFileCount, 7);
  assert.equal(result.uniqueChapterCount, 8);
  assert.equal(result.count, 8);
  assert.equal(result.latestChapterNumber, 1000);
  assert.equal(result.gapCount, 992);
  assert.equal(result.gaps.length, 100);
  assert.equal(result.gapsTruncated, true);
  assert.deepEqual(result.duplicates, [{
    start: 2,
    end: 2,
    paths: [
      'novels/clockwork-city/content/chapter_00002.md',
      'novels/clockwork-city/content/saga_0001/arc_0001/chapter_00002.md',
    ],
  }]);

  const range = result.chapters.find(chapter => chapter.endNumber === 22);
  assert.ok(range);
  assert.equal(range.number, 20);
  assert.equal(range.title, 'Combined Chapters');
  assert.deepEqual(range.hierarchy, [
    { type: 'group', name: 'volume_alpha' },
    { type: 'group', name: 'part_beta' },
  ]);

  const headingFallback = result.chapters.find(chapter => chapter.number === 30);
  assert.ok(headingFallback);
  assert.equal(headingFallback.relativeContentPath, 'volume_alpha/part_beta/finale.md');
});

test('chapter inventory flags files without prose and takes the latest number from written chapters', t => {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = path.join(root, 'novels', 'clockwork-city', 'content');
  for (const [file, text] of [
    ['3.md', '---\nMara ran.\n---\n'],
    ['4.md', '---\ntitle: Dawn\n---\n# Chapter 4\n\nShe ran.\n'],
    ['[11-12].md', '# Chapter 11\n' + '\n'.repeat(65536) + 'The next bell rang.'],
    ['13.md', ''],
    ['14.md', '\uFEFF \n\t\n'],
    ['15.md', '# Chapter 15: Dusk\n\n<!-- still drafting -->\n'],
    ['16.md', '# Chapter 16\n\n---\n\n*Mara takes the ferry.*\n'],
    ['[17-21].md', '# Chapter 17\n\n## A crossing\n'],
    ['22.md', '---\ntitle: Home\n---\n# Chapter 22\n'],
  ]) fs.writeFileSync(path.join(folder, file), text);
  const library = new StoryLibrary(root);
  const inventory = library.listChapters();
  assert.equal(inventory.latestChapterNumber, 12);
  assert.equal(inventory.count, 7);
  assert.equal(inventory.uniqueChapterCount, 7);
  assert.equal(inventory.chapterFileCount, 12);
  assert.deepEqual(inventory.gaps, [5, 6, 7, 8, 9]);
  assert.deepEqual(inventory.chapters.filter(c => c.empty).map(c => c.number), [13, 14, 15, 16, 17, 22]);
  assert.equal(library.listChapters(undefined, 1, 0, 'descending').latestChapterNumber, 12);

  fs.mkdirSync(path.join(root, 'novels', 'new', 'content'), { recursive: true });
  fs.writeFileSync(path.join(root, 'novels', 'new', 'content', '1.md'), '# Chapter 1\n');
  const empty = library.listChapters('new');
  assert.equal(empty.latestChapterNumber, null);
  assert.equal(empty.count, 0);
  assert.equal(empty.chapterFileCount, 1);
  assert.equal(empty.gapCount, 0);
});

test('empty files stay listed without filling or extending gaps between written chapters', async t => {
  const { root, client } = await connectStoryLookup(t);
  const content = path.join(root, 'novels', 'clockwork-city', 'content');
  fs.writeFileSync(path.join(content, '[3-9].md'), '# Chapter 3\n');
  fs.writeFileSync(path.join(content, '999.md'), '');
  const result = await client.callTool({ name: 'list_chapters', arguments: {} });
  const inventory = JSON.parse(resultText(result));
  assert.equal(inventory.count, 3);
  assert.equal(inventory.chapterFileCount, 5);
  assert.equal(inventory.latestChapterNumber, 10);
  assert.deepEqual(inventory.gaps, [3, 4, 5, 6, 7, 8, 9]);
  assert.equal(inventory.chapters[2].empty, true);
  assert.equal(inventory.chapters[4].empty, true);
});

test('descending chapter order uses represented range end', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-range-order-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const contentRoot = path.join(root, 'novels', 'range-story', 'content');
  fs.mkdirSync(contentRoot, { recursive: true });
  fs.writeFileSync(path.join(contentRoot, '[1-100].md'), '# Chapter 1: Collected Edition\n');
  fs.writeFileSync(path.join(contentRoot, 'chapter_00099.md'), '# Chapter 99: Single Chapter\n');

  const result = new StoryLibrary(root).listChapters(undefined, 1, 0, 'descending');

  assert.equal(result.chapters[0].number, 1);
  assert.equal(result.chapters[0].endNumber, 100);
});

test('story library returns an empty chapter inventory when content is missing', t => {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.rmSync(path.join(root, 'novels', 'clockwork-city', 'content'), { recursive: true, force: true });

  assert.deepEqual(new StoryLibrary(root).listChapters(), {
    novel: 'clockwork-city',
    contentRoot: 'novels/clockwork-city/content',
    count: 0,
    chapterFileCount: 0,
    uniqueChapterCount: 0,
    latestChapterNumber: null,
    gapCount: 0,
    gaps: [],
    gapsTruncated: false,
    gapRanges: [],
    gapRangesTruncated: false,
    duplicates: [],
    duplicateRangeCount: 0,
    duplicatesTruncated: false,
    offset: 0,
    order: 'ascending',
    returned: 0,
    truncated: false,
    hasMore: false,
    nextOffset: null,
    chapters: [],
  });
});

test('chapter lookup reports wrong bound project without exposing its absolute path', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-empty-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  assert.throws(
    () => new StoryLibrary(root).listChapters(),
    error => error instanceof WorkflowDataError
      && error.code === 'NOT_FOUND'
      && error.details.inspectedProject === path.basename(root)
      && error.details.expectedNovelsRoot === 'novels/'
      && !JSON.stringify(error.details).includes(path.dirname(root))
  );
});

test('installer merges MCP configs, keeps settings, and binds the installation root', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel &^%! writer config '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, '.mcp.json'), JSON.stringify({
    mcpServers: {
      'novel-writer': { command: 'old-command' },
      'keep-me': { command: 'keep-command' },
    },
  }, null, 2));
  fs.mkdirSync(path.join(root, '.gemini'), { recursive: true });
  fs.writeFileSync(path.join(root, '.gemini', 'settings.json'), `{
  // keep this
  "ui": { "theme": "GitHub" },
  "mcpServers": {
    "novel-writer": { "command": "old-command" },
    "keep-me": { "command": "keep-command" }
  }
}
`);
  fs.writeFileSync(path.join(root, 'opencode.json'), JSON.stringify({
    $schema: 'https://opencode.ai/config.json',
    theme: 'system',
    mcp: {
      servers: {
        'novel-writer': { type: 'local', command: ['old-command'] },
      },
      'keep-me': { type: 'local', command: ['keep-command'], enabled: true },
    },
  }, null, 2));
  fs.mkdirSync(path.join(root, '.codex'), { recursive: true });
  fs.writeFileSync(path.join(root, '.codex', 'config.toml'), `model = "gpt-test"

[mcp_servers.novel-writer]
command = "old-command"

[mcp_servers.novel-writer.env]
COLOR = "red"

[mcp_servers.keep-me]
command = "keep-command"
`);

  for (const tool of ['claude', 'gemini', 'opencode', 'codex'] as const) {
    installMcpConfig(tool, root, '9.8.7', 'linux');
    installMcpConfig(tool, root, '9.8.7', 'linux');
  }

  const assertProjectRootArgument = (args: string[]) => {
    const rootIndex = args.indexOf('--project-root-base64');
    assert.notEqual(rootIndex, -1);
    assert.match(args[rootIndex + 1], /^[A-Za-z0-9_-]+$/);
    assert.equal(Buffer.from(args[rootIndex + 1], 'base64url').toString('utf8'), root);
    assert.equal(args.includes('--project-root'), false);
    assert.equal(args.includes('--prefer-online'), true);
    const cacheIndex = args.indexOf('--cache');
    assert.notEqual(cacheIndex, -1);
    assert.equal(args[cacheIndex + 1], getMcpCachePath(root, 'linux'));
  };

  const claude = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8'));
  assertProjectRootArgument(claude.mcpServers['novel-writer'].args);
  assert.equal(claude.mcpServers['novel-writer'].cwd, undefined);
  assert.equal(claude.mcpServers['novel-writer'].command, 'npx');
  assert.equal(claude.mcpServers['keep-me'].command, 'keep-command');

  const gemini = fs.readFileSync(path.join(root, '.gemini', 'settings.json'), 'utf8');
  assert.match(gemini, /keep this/);
  assert.match(gemini, /"theme": "GitHub"/);
  assert.match(gemini, /novel-writer/);
  const geminiConfig = parseJsonc(gemini);
  assertProjectRootArgument(geminiConfig.mcpServers['novel-writer'].args);
  assert.equal(geminiConfig.mcpServers['novel-writer'].cwd, root);
  assert.equal(geminiConfig.mcpServers['novel-writer'].command, 'npx');
  assert.equal(geminiConfig.mcpServers['keep-me'].command, 'keep-command');

  const opencode = JSON.parse(fs.readFileSync(path.join(root, 'opencode.json'), 'utf8'));
  assert.deepEqual(opencode.mcp['novel-writer'].command.slice(0, 2), ['npx', '--yes']);
  assertProjectRootArgument(opencode.mcp['novel-writer'].command);
  assert.equal(opencode.mcp['novel-writer'].cwd, root);
  assert.equal(opencode.mcp['novel-writer'].enabled, undefined);
  assert.equal(opencode.mcp.servers, undefined);
  assert.deepEqual(opencode.mcp['keep-me'].command, ['keep-command']);
  assert.equal(opencode.theme, 'system');
  const codex = fs.readFileSync(path.join(root, '.codex', 'config.toml'), 'utf8');
  assert.equal((codex.match(/\[mcp_servers\.novel-writer\]/g) || []).length, 1);
  assert.match(codex, /model = "gpt-test"/);
  assert.match(codex, /COLOR = "red"/);
  assert.match(codex, /\[mcp_servers\.keep-me\]/);
  const servers = z.object({
    'novel-writer': z.object({ args: z.array(z.string()), cwd: z.string() }),
  }).parse(parseToml(codex).mcp_servers);
  assertProjectRootArgument(servers['novel-writer'].args);
  assert.equal(servers['novel-writer'].cwd, root);
});

test('Windows MCP command shell-proofs special characters in bound project root', () => {
  const root = path.resolve(os.tmpdir(), 'Novel &^%! Project With Spaces');
  const command = buildMcpCommand('9.8.7', 'win32', root);
  const rootIndex = command.args.indexOf('--project-root-base64');

  assert.equal(command.command, 'cmd');
  assert.deepEqual(command.args.slice(0, 2), ['/c', 'npx']);
  assert.equal(command.cwd, root);
  assert.notEqual(rootIndex, -1);
  assert.match(command.args[rootIndex + 1], /^[A-Za-z0-9_-]+$/);
  assert.equal(decodeProjectRoot(command.args[rootIndex + 1]), root);
  assert.throws(() => decodeProjectRoot('not+a+base64url'), /invalid/);
  assert.throws(() => decodeProjectRoot(Buffer.from('relative/path').toString('base64url')), /absolute/);
});

test('installer resets only the project-bound MCP cache', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-writer-cache-project-'));
  const cachePath = getMcpCachePath(root);
  const siblingCache = getMcpCachePath(`${root}-other`);
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(cachePath, { recursive: true, force: true });
    fs.rmSync(siblingCache, { recursive: true, force: true });
  });

  fs.mkdirSync(cachePath, { recursive: true });
  fs.writeFileSync(path.join(cachePath, 'broken-package.json'), 'broken');
  fs.mkdirSync(siblingCache, { recursive: true });
  fs.writeFileSync(path.join(siblingCache, 'keep.txt'), 'keep');

  assert.equal(resetMcpCache(root), cachePath);
  assert.equal(fs.existsSync(path.join(cachePath, 'broken-package.json')), false);
  assert.equal(fs.existsSync(cachePath), true);
  assert.equal(fs.readFileSync(path.join(siblingCache, 'keep.txt'), 'utf8'), 'keep');
});

function resultText(response: unknown) {
  return z.object({ content: z.array(z.object({ text: z.string() })) }).parse(response).content[0].text;
}

const novelList = z.object({
  count: z.number(),
  project: z.string(),
  novelsRoot: z.string(),
  novels: z.array(z.string()),
});

const chapterList = z.object({
  novel: z.string(),
  contentRoot: z.string(),
  count: z.number(),
  chapterFileCount: z.number(),
  chapters: z.array(z.object({ number: z.number() })),
  nextOffset: z.number().nullable(),
});

async function connectStoryLookup(t: TestContext) {
  const root = makeProject();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const server = createNovelWorkflowServer(root, 'test');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  t.after(async () => {
    await client.close();
    await server.close();
  });

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { root, client };
}

test('MCP server exposes and executes story lookup tools', async t => {
  const { root, client } = await connectStoryLookup(t);
  const tools = await client.listTools();
  assert.ok(tools.tools.every(tool => tool.annotations?.readOnlyHint && !tool.annotations.destructiveHint));
  assert.deepEqual(tools.tools.map(tool => tool.name).sort(), [
    'character_states',
    'list_chapters',
    'list_novels',
    'list_of_characters',
    'list_of_glossary',
    'list_of_settings',
    'list_of_strategies',
    'search_character',
    'search_journal',
    'search_settings',
    'validate_story_files',
  ]);

  const result = await client.callTool({ name: 'search_character', arguments: { query: 'Gearwitch' } });
  assert.equal(result.isError, undefined);
  const { characters } = z.object({
    characters: z.array(z.object({ name: z.string() })),
  }).parse(result.structuredContent);
  assert.equal(characters[0].name, 'Mara Voss');

  const novels = await client.callTool({ name: 'list_novels', arguments: {} });
  const inventory = novelList.parse(novels.structuredContent);
  assert.equal(inventory.count, 1);
  assert.equal(inventory.project, path.basename(root));
  assert.equal(inventory.novelsRoot, 'novels/');

  const chapters = await client.callTool({ name: 'list_chapters', arguments: {} });
  assert.equal(chapters.isError, undefined);
  const listing = chapterList.parse(chapters.structuredContent);
  assert.equal(listing.count, 3);
  assert.equal(listing.chapterFileCount, 3);
  assert.deepEqual(listing.chapters.map(chapter => chapter.number), [1, 2, 10]);

  const latestChapters = await client.callTool({
    name: 'list_chapters',
    arguments: { limit: 2, order: 'descending' },
  });
  const latest = chapterList.parse(latestChapters.structuredContent);
  assert.deepEqual(latest.chapters.map(chapter => chapter.number), [10, 2]);
  assert.equal(latest.nextOffset, 2);

  const missing = await client.callTool({ name: 'search_settings', arguments: { query: 'sunken palace' } });
  assert.equal(missing.isError, true);
  assert.match(resultText(missing), /NOT_FOUND/);
  assert.match(resultText(missing), /partial spelling/);
});

test('Story Lookup points to the relevant Novel Skills for missing or malformed files', async t => {
  const { root, client } = await connectStoryLookup(t);
  assert.match(client.getInstructions() ?? '', /\/novel-update-alignment/);
  assert.match(client.getInstructions() ?? '', /\/novel-specify/);
  for (const [file, name] of [
    ['character-profiles.md', 'list_of_characters'],
    ['locations.md', 'list_of_settings'],
    ['glossary.md', 'list_of_glossary'],
    ['strategies.md', 'list_of_strategies'],
  ]) {
    const source = path.join(root, 'novels', 'clockwork-city', 'knowledge', file);
    fs.unlinkSync(source);
    const missing = await client.callTool({ name, arguments: {} });
    assert.equal(missing.isError, true);
    const absent = JSON.parse(resultText(missing));
    assert.equal(absent.error, 'NOT_FOUND');
    assert.match(absent.recovery, /\/novel-specify/);

    fs.writeFileSync(source, 'invalid');
    const response = await client.callTool({ name, arguments: {} });
    assert.equal(response.isError, true, file);
    const error = JSON.parse(resultText(response));
    assert.equal(error.error, 'FORMAT_ERROR', file);
    assert.equal(error.details.command, 'novel-specify', file);
    assert.ok(error.message.includes(file));
    assert.match(error.recovery, /\/novel-update-alignment/);
    assert.match(error.recovery, /\/novel-specify/);
  }

  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal', 'character-journal.json');
  fs.writeFileSync(file, '{"Mara":');
  const response = await client.callTool({ name: 'character_states', arguments: { query: 'Mara' } });
  const error = JSON.parse(resultText(response));
  assert.equal(response.isError, true);
  assert.equal(error.error, 'FORMAT_ERROR');
  assert.match(error.message, /character-journal\.json.*not valid JSON/);
  assert.match(error.recovery, /\/novel-update-alignment/);
});

test('Story Lookup ignores hidden folders even when selecting the only novel', async t => {
  const { root, client } = await connectStoryLookup(t);
  fs.mkdirSync(path.join(root, 'novels', '.obsidian'));
  const list = await client.callTool({ name: 'list_novels', arguments: {} });
  assert.deepEqual(novelList.parse(list.structuredContent).novels, ['clockwork-city']);
  const chapters = await client.callTool({ name: 'list_chapters', arguments: {} });
  assert.equal(chapterList.parse(chapters.structuredContent).novel, 'clockwork-city');
});

test('Story Lookup opens exact folder names first and still accepts unique forgiving matches', async t => {
  const { root, client } = await connectStoryLookup(t);
  for (const [folder, number] of [['A-B', 4], ['A_B', 5]] as const) {
    const content = path.join(root, 'novels', folder, 'content');
    fs.mkdirSync(content, { recursive: true });
    fs.writeFileSync(path.join(content, `chapter_0000${number}.md`), `# Chapter ${number}: ${folder}\n`);
  }

  for (const [novel, folder, numbers] of [
    ['A-B', 'A-B', [4]],
    ['A_B', 'A_B', [5]],
    ['Clockwork City', 'clockwork-city', [1, 2, 10]],
  ] as const) {
    const result = await client.callTool({ name: 'list_chapters', arguments: { novel } });
    assert.equal(result.isError, undefined, resultText(result));
    const listing = chapterList.parse(result.structuredContent);
    assert.equal(listing.novel, folder);
    assert.deepEqual(listing.chapters.map(chapter => chapter.number), numbers);
  }
});

test('Story Lookup reports ambiguous names and lists only the matching folders', async t => {
  const { root, client } = await connectStoryLookup(t);
  for (const folder of ['A-B', 'A_B']) {
    fs.mkdirSync(path.join(root, 'novels', folder));
  }

  const result = await client.callTool({ name: 'list_chapters', arguments: { novel: 'A B' } });
  assert.equal(result.isError, true);
  const error = JSON.parse(resultText(result));
  assert.match(error.message, /ambiguous/i);
  assert.equal(error.error, 'INPUT_ERROR');
  assert.deepEqual(error.details.availableNovels.sort(), ['A-B', 'A_B']);
});

test('Story Lookup opens each folder returned by list_novels without altering its name', async t => {
  const { root, client } = await connectStoryLookup(t);
  const names = [' A-B', 'A-B', 'z'.repeat(121)];
  for (const [index, folder] of names.entries()) {
    const content = path.join(root, 'novels', folder, 'content');
    fs.mkdirSync(content, { recursive: true });
    fs.writeFileSync(path.join(content, `chapter_0000${index + 1}.md`), '# Test chapter\n');
  }
  const { structuredContent } = await client.callTool({ name: 'list_novels', arguments: {} });
  const { novels } = novelList.parse(structuredContent);
  assert.deepEqual(novels.slice().sort(), [...names, 'clockwork-city'].sort());
  for (const novel of novels) {
    const result = await client.callTool({ name: 'list_chapters', arguments: { novel } });
    assert.equal(result.isError, undefined, resultText(result));
    const listing = chapterList.parse(result.structuredContent);
    assert.equal(listing.novel, novel);
    assert.equal(listing.contentRoot, `novels/${novel}/content`);
  }
});

test('punctuation-only novel names require an exact match', async t => {
  const { root, client } = await connectStoryLookup(t);
  fs.mkdirSync(path.join(root, 'novels', '---'));
  const chapters = (novel: string) => client.callTool({ name: 'list_chapters', arguments: { novel } });
  const missing = await chapters('!!!');
  assert.equal(missing.isError, true, resultText(missing));
  assert.equal(JSON.parse(resultText(missing)).error, 'NOT_FOUND');
  const exact = await chapters('---');
  assert.equal(chapterList.parse(exact.structuredContent).novel, '---');
});

test('Story Lookup directs an author with only stories/ to the Installer without moving files', async t => {
  const { root, client } = await connectStoryLookup(t);
  fs.renameSync(path.join(root, 'novels'), path.join(root, 'stories'));
  for (const name of ['list_novels', 'list_chapters']) {
    const response = await client.callTool({ name, arguments: {} });
    assert.equal(response.isError, true);
    assert.match(resultText(response), /Installer.*stories\/.*novels\//);
    assert.equal(JSON.parse(resultText(response)).details.expectedNovelsRoot, 'novels/');
  }
  assert.deepEqual(fs.readdirSync(root), ['stories']);
});

test('Story Lookup points to conversion only for missing records with signs of a 1.x novel', async t => {
  const { root, client } = await connectStoryLookup(t);
  const novel = path.join(root, 'novels', 'clockwork-city');
  const calls = [
    ['character_states', { query: 'Mara' }],
    ['search_journal', { chapter: 3 }],
    ['list_of_strategies', {}],
    ['validate_story_files', {}],
  ] as const;
  const check = async (expectWarning: boolean) => {
    for (const [name, args] of calls) {
      const result = await client.callTool({ name, arguments: args });
      if (expectWarning) assert.match(resultText(result), /1\.x.*\/novel-update-alignment/, name);
      else assert.doesNotMatch(resultText(result), /1\.x/, name);
    }
  };
  const tracking = path.join(novel, 'tracking');
  fs.mkdirSync(tracking);
  await check(false);
  fs.unlinkSync(path.join(novel, 'knowledge', 'journal', 'character-journal.json'));
  fs.unlinkSync(path.join(novel, 'knowledge', 'strategies.md'));
  await check(true);
  const partial = await client.callTool({ name: 'search_journal', arguments: { chapter: 3 } });
  assert.equal(JSON.parse(resultText(partial)).count, 2);
  fs.rmdirSync(tracking);
  await check(false);
  for (const marker of ['specification.md', 'knowledge/strategic-reversals.md', 'creative-plan.md',
    'tasks.md', 'comics-plan.md', 'comics-task.md']) {
    fs.writeFileSync(path.join(novel, marker), '# Older file\n');
    await check(true);
    fs.unlinkSync(path.join(novel, marker));
  }
  for (const marker of ['sheets', 'comic']) {
    fs.mkdirSync(path.join(novel, marker));
    await check(true);
    fs.rmdirSync(path.join(novel, marker));
  }
});

test('Story Lookup lists real strategies and combines Used by with a text query', async t => {
  const { client } = await connectStoryLookup(t);
  const strategies = async (args: Record<string, string>) => {
    const result = await client.callTool({ name: 'list_of_strategies', arguments: args });
    assert.equal(result.isError, undefined, resultText(result));
    return z.object({
      strategies: z.array(z.object({ name: z.string(), fields: z.record(z.string(), z.string()) })),
    }).parse(result.structuredContent).strategies;
  };
  assert.deepEqual((await strategies({})).map(s => s.name), ['Memory Echo', 'Forged Seal']);
  assert.deepEqual((await strategies({ character: 'mára' })).map(s => s.name), ['Memory Echo']);
  const filtered = await strategies({ character: 'hale', query: 'wax' });
  assert.deepEqual(filtered.map(s => s.name), ['Forged Seal']);
  assert.equal(filtered[0].fields['Limit or cost'], 'Requires fresh wax.');
});

test('Story Lookup computes the same current state for character and item searches in chapter and list order', async t => {
  const { client } = await connectStoryLookup(t);
  const result = await client.callTool({ name: 'character_states', arguments: { query: 'broken key' } });
  assert.equal(result.isError, undefined, resultText(result));
  const { states } = JSON.parse(resultText(result));
  assert.equal(states.length, 1);
  assert.equal(states[0].name, 'Mara Voss');
  assert.deepEqual(states[0].currentStatus, {
    chapter: 3, timestamp: '2026-12-23T10:00:00Z', storyTime: 'Day 2, dusk',
    location: 'Moon Archive', condition: 'Bruised',
    items: [{ name: 'Coin', quantity: 2 }, { name: 'Broken Key', quantity: 1 }],
  });
  assert.deepEqual(states[0].relationships, [
    { with: 'Inspector Hale', now: 'Allies' }, { with: 'Ilya', now: 'Friends' },
  ]);
  const profile = await client.callTool({ name: 'search_character', arguments: { query: 'Gearwitch' } });
  assert.deepEqual(JSON.parse(resultText(profile)).characters[0].state.currentStatus, states[0].currentStatus);
  const spent = await client.callTool({ name: 'character_states', arguments: { query: 'map' } });
  assert.equal(JSON.parse(resultText(spent)).error, 'NOT_FOUND');
});

test('Story Lookup keeps flashbacks in all three Journals but out of present character states', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal');
  const past = {
    timestamp: '2026-12-26T11:00:00Z', chapter: 4, storyTime: 'Ten years earlier',
    description: 'Mara gives Hale the key.', flashback: true,
  };
  const memory = {
    ...past, location: 'Docks', condition: 'Well', items: [{ name: 'Key', quantity: -1 }],
    relationships: [{ with: 'Hale', now: 'Friends' }],
  };
  const present = {
    timestamp: '2026-12-26T10:00:00Z', chapter: 3, storyTime: 'Dusk', flashback: false,
    description: 'Mara still has the key.', location: 'Market', condition: 'Bruised',
    items: [{ name: 'Key', quantity: 1 }], relationships: [{ with: 'Hale', now: 'Rivals' }],
  };
  fs.writeFileSync(path.join(folder, 'character-journal.json'), JSON.stringify({
    Mara: { events: [present, memory] }, Hale: { events: [past] },
  }));
  fs.writeFileSync(path.join(folder, 'location-journal.json'), JSON.stringify({ Docks: { events: [past] } }));
  fs.writeFileSync(path.join(folder, 'plot-journal.json'), JSON.stringify({
    Key: { status: 'open', events: [{ ...past, type: 'hint' }] },
  }));
  const search = await client.callTool({ name: 'search_journal', arguments: { chapter: 4 } });
  const { events } = JSON.parse(resultText(search));
  assert.deepEqual(events.map((e: typeof past) => e.flashback), [true, true, true, true]);
  assert.equal(events[0].location, 'Docks');
  assert.equal(events[0].storyTime, past.storyTime);
  const result = await client.callTool({ name: 'character_states', arguments: { query: 'Hale' } });
  const { states, warnings } = JSON.parse(resultText(result));
  assert.equal(warnings, undefined);
  assert.equal(states.length, 1);
  assert.equal(states[0].name, 'Mara');
  assert.deepEqual(states[0].currentStatus, {
    chapter: 3, timestamp: present.timestamp, storyTime: 'Dusk', location: 'Market', condition: 'Bruised',
    items: present.items,
  });
  assert.deepEqual(states[0].relationships, present.relationships);
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  assert.equal(JSON.parse(resultText(report)).valid, true, resultText(report));
});

test('Story Lookup warns when an item total goes below zero even if it recovers later', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal', 'character-journal.json');
  const event = { timestamp: '2026-12-26T10:00:00Z', chapter: 1 };
  fs.writeFileSync(file, JSON.stringify({ Mara: { events: [
    { ...event, chapter: 2, description: 'Finds two coins.', items: [{ name: 'Coin', quantity: 2 }] },
    { ...event, description: 'Already has one coin.', items: [{ name: 'Coin', quantity: 1 }] },
    { ...event, description: 'Pays two coins.', items: [{ name: 'Coin', quantity: -2 }] },
  ] } }));
  const result = await client.callTool({ name: 'character_states', arguments: { query: 'Mara' } });
  const { states, warnings } = JSON.parse(resultText(result));
  assert.deepEqual(states[0].currentStatus.items, [{ name: 'Coin', quantity: 1 }]);
  assert.match(warnings[0], /character-journal\.json.*Mara.*Coin.*chapter 1/);
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  assert.deepEqual(JSON.parse(resultText(report)).warnings, warnings);
});

test('Story Lookup accepts [TBD] in required Knowledge fields', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  for (const file of ['character-profiles.md', 'locations.md', 'glossary.md', 'strategies.md']) {
    const source = path.join(folder, file);
    fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace(/^(- \*\*.+?\*\*: ).+$/gm, '$1[TBD]'));
  }
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  assert.equal(JSON.parse(resultText(report)).valid, true, resultText(report));
});

test('Story Lookup requires a Journal filter and pages matching events across all three kinds', async t => {
  const { client } = await connectStoryLookup(t);
  const search = (args: Record<string, unknown>) => client.callTool({ name: 'search_journal', arguments: args });
  const unfiltered = await search({ novel: 'clockwork-city', limit: 1 });
  assert.equal(unfiltered.isError, true);
  assert.match(resultText(unfiltered), /name.*chapter.*kind.*text/);

  const first = await search({ chapter: 3, limit: 2 });
  assert.equal(first.isError, undefined, resultText(first));
  const page = JSON.parse(resultText(first));
  assert.equal(page.count, 4);
  assert.equal(page.returned, 2);
  assert.equal(page.hasMore, true);
  assert.equal(page.nextOffset, 2);
  assert.deepEqual(page.events.map((event: { description: string }) => event.description),
    ['Drops a coin and burns the map.', 'Trades her last match for a key.']);

  const last = JSON.parse(resultText(await search({ chapter: 3, offset: page.nextOffset, limit: 2 })));
  assert.equal(last.hasMore, false);
  assert.equal(last.nextOffset, null);
  assert.equal(last.events[0].kind, 'location');
  assert.equal(last.events[0].name, 'Moon Archive');
  assert.equal(last.events[1].kind, 'plot');
  assert.equal(last.events[1].status, 'open');
  assert.equal(last.events[1].type, 'hint');

  const latest = JSON.parse(resultText(await search({ name: 'voss', order: 'descending' })));
  assert.deepEqual(latest.events.map((event: { chapter: number }) => event.chapter), [3, 3, 1]);
  const filtered = JSON.parse(resultText(await search({ kind: 'location', chapter: 3, name: 'moon', text: 'mára' })));
  assert.equal(filtered.count, 1);
  assert.equal(filtered.events[0].condition, 'Locked');
  const item = JSON.parse(resultText(await search({ text: 'broken key' })));
  assert.equal(item.count, 1);
  assert.equal(item.events[0].name, 'Mara Voss');
});

test('Story Lookup validates the seven Knowledge and Journal files and reports missing files separately', async t => {
  const { root, client } = await connectStoryLookup(t);
  const validate = async () => JSON.parse(resultText(await client.callTool({ name: 'validate_story_files', arguments: {} })));
  const initial = await validate();
  assert.equal(initial.valid, true);
  assert.deepEqual(initial.checks, [
    { file: 'character-profiles.md', status: 'valid', entries: 2 },
    { file: 'locations.md', status: 'valid', entries: 2 },
    { file: 'glossary.md', status: 'valid', entries: 2 },
    { file: 'strategies.md', status: 'valid', entries: 2 },
    { file: 'character-journal.json', status: 'valid', entries: 2 },
    { file: 'location-journal.json', status: 'valid', entries: 1 },
    { file: 'plot-journal.json', status: 'valid', entries: 1 },
  ]);

  const knowledge = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  fs.rmSync(path.join(knowledge, 'journal'), { recursive: true });
  fs.unlinkSync(path.join(knowledge, 'strategies.md'));
  const partial = await validate();
  assert.equal(partial.valid, true);
  assert.deepEqual(partial.checks.slice(3), [
    { file: 'strategies.md', status: 'missing' },
    { file: 'character-journal.json', status: 'missing' },
    { file: 'location-journal.json', status: 'missing' },
    { file: 'plot-journal.json', status: 'missing' },
  ]);
  const result = await client.callTool({ name: 'list_of_characters', arguments: {} });
  assert.equal(JSON.parse(resultText(result)).characters[0].hasState, false);
  assert.equal(fs.existsSync(path.join(knowledge, 'journal')), false);
});

test('Story Lookup identifies the file, entry and field of every malformed Knowledge file in one pass', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  fs.writeFileSync(path.join(folder, 'character-profiles.md'), '# Character Profiles\n## Mara\n');
  fs.writeFileSync(path.join(folder, 'locations.md'), '# Location Database\n## Chapel\n- **Type**: Building\n');
  fs.writeFileSync(path.join(folder, 'glossary.md'), '# Glossary\n## Machines\n### Ghost Gear\n');
  fs.writeFileSync(path.join(folder, 'strategies.md'), '# Strategies\n## Echo\n- **Used by**: Mara\n- **What it does**: Mimics speech.\n');
  const result = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const report = JSON.parse(resultText(result));
  assert.equal(report.valid, false);
  for (const [file, name, field] of [
    ['character-profiles.md', 'Mara', 'Role'],
    ['locations.md', 'Chapel', 'Significance'],
    ['glossary.md', 'Ghost Gear', 'Definition'],
    ['strategies.md', 'Echo', 'Limit or cost'],
  ]) {
    const check = report.checks.find((item: { file: string }) => item.file === file);
    assert.equal(check.status, 'invalid');
    assert.equal(check.details.entry, name);
    assert.ok(check.details.field.includes(field));
    for (const part of [file, name, field]) assert.ok(check.message.includes(part), check.message);
  }
});

test('Story Lookup skips ambiguous Journal entries and rejects duplicate keys at every depth', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal');
  const fields = '"timestamp":"2026-12-26T10:00:00Z","chapter":1,"description":"Leaves."';
  const clean = '{"events":[{' + fields + '}]}';
  for (const [kind, raw, field] of [
    ['character', '"Mara":' + clean + ',"M\\u0061ra":' + clean, 'Mara'],
    ['character', '"Mara":{"events":[],"events":[{' + fields + '}]}', 'events'],
    ['character', '"Mara":{"events":[{' + fields + ',"items":[{"name":"Key","quantity":1,"quantity":2}]}]}', 'events[0].items[0].quantity'],
    ['location', '"Mara":{"events":[{' + fields + ',"chapter":4}]}', 'events[0].chapter'],
    ['plot', '"Mara":{"status":"open","status":"resolved","events":[]}', 'status'],
  ]) {
    const file = kind + '-journal.json';
    const source = '{\n' + raw + (kind === 'plot' ? '' : ',"Hale":' + clean) + '\n}';
    fs.writeFileSync(path.join(folder, file), source);
    const search = await client.callTool({ name: 'search_journal', arguments: { kind } });
    const { warnings, events } = JSON.parse(resultText(search));
    assert.match(warnings[0], /duplicate key/i);
    for (const part of [file, 'Mara', field]) assert.ok(warnings[0].includes(part), warnings[0]);
    assert.deepEqual(events.map((event: { name: string }) => event.name), kind === 'plot' ? [] : ['Hale']);
    if (kind === 'character') {
      const lookup = await client.callTool({ name: 'character_states', arguments: { query: 'Mara' } });
      assert.deepEqual(JSON.parse(resultText(lookup)).warnings, warnings);
    }
    const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
    const { valid, checks } = JSON.parse(resultText(report));
    assert.equal(valid, false);
    const error = checks.find((check: { file: string }) => check.file === file);
    assert.equal(error.status, 'invalid');
    assert.equal(error.details.entry, 'Mara');
    assert.equal(error.details.line, 2);
    assert.equal(error.message, warnings[0]);
    assert.equal(fs.readFileSync(path.join(folder, file), 'utf8'), source);
  }
});

test('Story Lookup reports wrong types, missing fields and unknown Journal fields at their exact paths', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal');
  const event = { timestamp: '2026-12-23T10:00:00Z', chapter: 3, description: 'The door opens.' };
  for (const [kind, entry, field] of [
    ['character', { events: {} }, 'events'],
    ['character', { events: [event], inventory: [] }, 'inventory'],
    ['character', { events: [{ ...event, timestamp: 'dusk' }] }, 'events[0].timestamp'],
    ['character', { events: [{ ...event, chapter: 1.5 }] }, 'events[0].chapter'],
    ['character', { events: [{ ...event, flashback: 'true' }] }, 'events[0].flashback'],
    ['character', { events: [{ ...event, description: ' ' }] }, 'events[0].description'],
    ['character', { events: [{ ...event, items: [{ name: 'Key', quantity: 0 }] }] }, 'events[0].items[0].quantity'],
    ['character', { events: [{ ...event, items: [{ name: 'Green button', change: 1 }] }] }, 'events[0].items[0].quantity'],
    ['character', { events: [{ ...event, items: [{ name: 'Key', quantity: 1, cost: 2 }] }] }, 'events[0].items[0].cost'],
    ['character', { events: [{ ...event, relationships: [{ with: 'Ilya' }] }] }, 'events[0].relationships[0].now'],
    ['location', { events: [{ ...event, present: [false] }] }, 'events[0].present[0]'],
    ['location', { events: [event, { ...event, items: [] }] }, 'events[1].items'],
    ['plot', { events: [], status: 'closed' }, 'status'],
    ['plot', { events: [event], status: 'open' }, 'events[0].type'],
    ['plot', { events: [{ ...event, type: 'setup' }], status: 'resolved' }, 'events[0].type'],
  ] as const) {
    const file = kind + '-journal.json';
    fs.writeFileSync(path.join(folder, file), JSON.stringify({ Door: entry }));
    const result = await client.callTool({ name: 'validate_story_files', arguments: {} });
    const { checks } = JSON.parse(resultText(result));
    const error = checks.find((check: { file: string }) => check.file === file);
    assert.equal(error.status, 'invalid', field);
    assert.equal(error.code, 'FORMAT_ERROR');
    assert.equal(error.details.field, field);
    assert.equal(error.details.entry, 'Door');
    for (const part of [file, 'Door', field]) assert.ok(error.message.includes(part), error.message);
  }

  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const { checks, valid } = JSON.parse(resultText(report));
  assert.equal(valid, false);
  assert.deepEqual(checks.slice(4).map((check: { status: string }) => check.status), ['invalid', 'invalid', 'invalid']);
});

test('Story Lookup can list and search extra Strategy fields while validation identifies them', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'strategies.md');
  fs.appendFileSync(file, '- **Origin**: A locksmith taught Hale.\n');
  for (const args of [{}, { query: 'locksmith', character: 'Hale' }]) {
    const result = await client.callTool({ name: 'list_of_strategies', arguments: args });
    assert.equal(result.isError, undefined, resultText(result));
    const { warnings, strategies } = JSON.parse(resultText(result));
    assert.equal(warnings, undefined);
    assert.equal(strategies.length, args.query ? 1 : 2);
    assert.equal(strategies.at(-1).fields.Origin, 'A locksmith taught Hale.');
  }
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const { checks } = JSON.parse(resultText(report));
  const error = checks.find((check: { file: string }) => check.file === 'strategies.md');
  assert.equal(error.status, 'invalid');
  assert.equal(error.details.field, 'Origin');
  assert.match(error.message, /Forged Seal.*strategies\.md.*Origin/);
});

test('Story Lookup keeps the last known story time and ignores characters with no remaining events', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal', 'character-journal.json');
  fs.writeFileSync(file, JSON.stringify({
    'Mara Voss': { events: [
      { timestamp: '2026-12-23T10:00:00Z', chapter: 1, description: 'Wakes up.', storyTime: 'Dawn' },
      { timestamp: '2026-12-23T10:30:00Z', chapter: 1, description: 'Leaves home.' },
    ] },
    'Inspector Hale': { events: [] },
  }));
  const result = await client.callTool({ name: 'character_states', arguments: { query: 'Mara' } });
  const state = JSON.parse(resultText(result)).states[0].currentStatus;
  assert.equal(state.storyTime, 'Dawn');
  assert.equal(state.timestamp, '2026-12-23T10:30:00Z');
  const list = await client.callTool({ name: 'list_of_characters', arguments: {} });
  const { characters } = JSON.parse(resultText(list));
  assert.equal(characters[0].hasState, false);
  assert.equal(characters[1].hasState, true);
});

test('validation warns about filled fields hidden under bracketed headings but ignores unused templates', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  const templates = new URL('../../src/templates/knowledge/', import.meta.url);
  const files = [
    ['character-profiles.md', '## [The ferryman]\n- **Role**: Witness'],
    ['locations.md', '## [The pier]\n- **Type**: Dock'],
    ['glossary.md', '### [Fare]\n- **Definition**: A single coin.'],
    ['strategies.md', '## [Delay]\n- **Used by**: Mara'],
  ];
  const validate = async () => JSON.parse(resultText(await client.callTool({ name: 'validate_story_files', arguments: {} })));
  for (const [file] of files) fs.copyFileSync(new URL(file, templates), path.join(folder, file));
  assert.equal((await validate()).warnings, undefined);
  for (const [file, entry] of files) fs.appendFileSync(path.join(folder, file), '\n' + entry + '\n');
  const report = await validate();
  assert.equal(report.warnings.length, 4);
  for (const [file, entry] of files) {
    const warning = report.warnings.find((line: string) => line.includes(file));
    const heading = entry.split('\n')[0].replace(/^#+ /, '');
    assert.ok(warning.includes(heading), warning);
    assert.match(warning, /brackets/i);
  }
});

test('Story Lookup reads filled Knowledge templates and accepts empty Journal templates', async t => {
  const { root, client } = await connectStoryLookup(t);
  const templates = new URL('../../src/templates/knowledge/', import.meta.url);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  fs.cpSync(new URL('journal/', templates), path.join(folder, 'journal'), { recursive: true });
  const values: Record<string, string> = {
    Role: 'Protagonist',
    Type: 'Library',
    Significance: 'Mara finds a key here.',
    Definition: 'A gear that remembers its last owner.',
    'Used by': 'Mara Voss',
    'What it does': 'Plays back the last sound.',
    'Limit or cost': 'Cracks the gear.',
  };
  for (const [file, heading] of [
    ['character-profiles.md', 'Mara Voss'],
    ['locations.md', 'Moon Archive'],
    ['glossary.md', 'Ghost Gear'],
    ['strategies.md', 'Memory Echo'],
  ]) {
    const template = fs.readFileSync(new URL(file, templates), 'utf8');
    const filled = template.replace(/^(##+ )\[.+\]$/m, '$1' + heading)
      .replace(/^(- \*\*([^*]+)\*\*: )\[.+\]$/gm, (line, prefix, field) => values[field] ? prefix + values[field] : line);
    fs.writeFileSync(path.join(folder, file), filled);
  }
  const result = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const { valid, checks } = JSON.parse(resultText(result));
  assert.equal(valid, true, resultText(result));
  assert.deepEqual(checks.map((check: { entries: number }) => check.entries), [1, 1, 1, 1, 0, 0, 0]);
});

test('Story Lookup keeps incomplete Knowledge entries and their neighbors available on lists and searches', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  const man = 'The man with the bad elbow';
  fs.appendFileSync(path.join(folder, 'character-profiles.md'), '\n## ' + man + '\n- **Role**: \n- **Alias**: Whistler\n');
  fs.appendFileSync(path.join(folder, 'locations.md'), '\n## West pier\n- **Sound**: Gulls\n');
  fs.appendFileSync(path.join(folder, 'glossary.md'), '\n### Turnbell\n- **Origin**: Dockworkers\n');
  for (const [list, search, key, file, complete, partial, fields, detail, query] of [
    ['list_of_characters', 'search_character', 'characters', 'character-profiles.md', 'Mara Voss', man, ['Role'], 'Alias', 'Whistler'],
    ['list_of_settings', 'search_settings', 'settings', 'locations.md', 'Brass Market', 'West pier', ['Type', 'Significance'], 'Sound', 'Gulls'],
    ['list_of_glossary', 'list_of_glossary', 'glossary', 'glossary.md', 'Ghost Gear', 'Turnbell', ['Definition'], 'Origin', 'Dockworkers'],
  ] as const) {
    for (const [name, args, expected] of [
      [list, {}, partial], [search, { query }, partial], [search, { query: complete }, complete],
    ] as const) {
      const response = await client.callTool({ name, arguments: args });
      assert.equal(response.isError, undefined, resultText(response));
      const result = JSON.parse(resultText(response));
      const entry = result[key].find((item: { name: string }) => item.name === expected);
      assert.ok(entry, resultText(response));
      assert.equal(result.warnings.length, 1);
      for (const part of [file, partial, ...fields]) assert.ok(result.warnings[0].includes(part), result.warnings[0]);
      if (expected !== partial) continue;
      for (const field of fields) {
        assert.ok(entry[field.toLowerCase()] == null);
        assert.ok(entry.fields?.[field] == null);
      }
      assert.equal(entry.fields[detail], query);
    }
  }
});

test('a search that matches only a duplicate heading keeps its warning and the original stays readable', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  for (const [tool, key, file, name, duplicate] of [
    ['search_character', 'characters', 'character-profiles.md', 'Mara Voss', '## Mara Voss\n- **Role**: Impostor'],
    ['search_settings', 'settings', 'locations.md', 'Brass Market', '## Brass Market\n- **Type**: Impostor\n- **Significance**: A trick'],
    ['list_of_glossary', 'glossary', 'glossary.md', 'Tock', '### Tock\n- **Definition**: Impostor'],
    ['list_of_strategies', 'strategies', 'strategies.md', 'Memory Echo', '## Memory Echo\n- **Used by**: Impostor\n- **What it does**: Hides\n- **Limit or cost**: Time'],
  ]) {
    fs.appendFileSync(path.join(folder, file), '\n' + duplicate + '\n');
    for (const query of ['Impostor', name]) {
      const response = await client.callTool({ name: tool, arguments: { query } });
      assert.equal(response.isError, undefined, resultText(response));
      const result = JSON.parse(resultText(response));
      assert.match(result.warnings[0], /duplicate/i);
      for (const part of [file, name]) assert.ok(result.warnings[0].includes(part), result.warnings[0]);
      if (query === 'Impostor') assert.deepEqual(result[key], []);
      else assert.equal(result[key][0].name, name);
    }
  }
});

test('validation reports all entry problems in the same file, including Journal fields', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge');
  fs.appendFileSync(path.join(folder, 'character-profiles.md'), '\n## Mara Voss\n## The ferryman\n');
  fs.appendFileSync(path.join(folder, 'locations.md'), '\n## West pier\n## Tower\n- **Type**: Building\n');
  fs.writeFileSync(path.join(folder, 'glossary.md'), '# Glossary\n### Lost\n## Sounds\n### Bell\n### Bell\n- **Meaning**: A toll.\n');
  fs.appendFileSync(path.join(folder, 'strategies.md'), '\n## Delay\n- **Risk**: Time\n- **Cost**: \n## Rush\n');
  fs.writeFileSync(path.join(folder, 'journal', 'character-journal.json'), JSON.stringify({
    Mara: { events: [{ chapter: 'one', other: true, extra: 1 }] }, Hale: { events: false },
  }));
  const report = JSON.parse(resultText(await client.callTool({ name: 'validate_story_files', arguments: {} })));
  assert.equal(report.valid, false);
  for (const [file, expected] of [
    ['character-profiles.md', ['Mara Voss/name', 'Mara Voss/Role', 'The ferryman/Role']],
    ['locations.md', ['West pier/Type, Significance', 'Tower/Significance']],
    ['glossary.md', ['Lost/category', 'Lost/Definition, Meaning, Description or Full Name', 'Bell/Definition, Meaning, Description or Full Name', 'Bell/name']],
    ['strategies.md', ['Delay/Risk', 'Delay/Cost', 'Delay/Used by, What it does, Limit or cost', 'Rush/Used by, What it does, Limit or cost']],
    ['character-journal.json', ['Mara/events[0].timestamp', 'Mara/events[0].chapter', 'Mara/events[0].description',
      'Mara/events[0].other', 'Mara/events[0].extra', 'Hale/events']],
  ] as const) {
    const check = report.checks.find((item: { file: string }) => item.file === file);
    assert.equal(check.status, 'invalid');
    assert.deepEqual(check.errors.map(({ details }: { details: { entry: string; field: string } }) =>
      details.entry + '/' + details.field), expected, file);
  }
});

test('Story Lookup keeps an incomplete strategy and warns without hiding its neighbors', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'strategies.md');
  const incomplete = '## Silent Step\n- **Used by**: Mara Voss\n- **What it does**: Muffles footsteps.\n';
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('## Forged Seal', incomplete + '\n## Forged Seal'));
  const result = await client.callTool({ name: 'list_of_strategies', arguments: {} });
  assert.equal(result.isError, undefined, resultText(result));
  const { warnings, strategies } = JSON.parse(resultText(result));
  assert.deepEqual(strategies.map((entry: { name: string }) => entry.name), ['Memory Echo', 'Silent Step', 'Forged Seal']);
  assert.equal(strategies[1].fields['What it does'], 'Muffles footsteps.');
  assert.equal(strategies[1].fields['Limit or cost'], undefined);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /Silent Step.*strategies\.md.*Limit or cost/);
});

test('Only validation flags extra Journal fields, including nested keys', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal', 'character-journal.json');
  const journal = JSON.parse(fs.readFileSync(file, 'utf8'));
  const event = journal['Mara Voss'].events[0];
  event.sourceNote = 'Draft 2';
  event.name = 'Extra metadata';
  event.items[0].color = 'silver';
  fs.writeFileSync(file, JSON.stringify(journal));
  for (const [name, args] of [
    ['list_of_characters', {}],
    ['search_character', { query: 'Gearwitch' }],
    ['character_states', { query: 'Mara' }],
    ['search_journal', { name: 'Mara', chapter: 3 }],
  ] as const) {
    const response = await client.callTool({ name, arguments: args });
    assert.equal(response.isError, undefined, resultText(response));
    const result = JSON.parse(resultText(response));
    assert.equal(result.warnings, undefined);
    assert.ok(result.count > 0);
    if (name === 'character_states') assert.equal(result.states[0].currentStatus.items[0].quantity, 2);
    if (name === 'search_journal') assert.equal(result.events[0].name, 'Mara Voss');
  }
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const { checks } = JSON.parse(resultText(report));
  const error = checks.find((check: { file: string }) => check.file === 'character-journal.json');
  assert.equal(error.status, 'invalid');
  assert.equal(error.details.entry, 'Mara Voss');
  assert.equal(error.details.field, 'events[0].items[0].color');
});

test('Story Lookup returns readable entries and warns for each skipped Journal entry', async t => {
  const { root, client } = await connectStoryLookup(t);
  const folder = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'journal');
  const event = { timestamp: '2026-12-23T10:00:00Z', chapter: 3, description: 'The door opens.' };
  for (const [kind, badEntry] of [
    ['character', { events: [{ ...event, items: [{ name: 'Key', quantity: 'one' }] }] }],
    ['location', { events: [{ ...event, present: 'Mara' }] }],
    ['plot', { status: 'open', events: [event] }],
  ] as const) {
    const file = path.join(folder, kind + '-journal.json');
    const journal = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, JSON.stringify({ Door: badEntry, ...journal }));
  }

  for (const [name, args] of [
    ['list_of_characters', {}],
    ['search_character', { query: 'Gearwitch' }],
    ['character_states', { query: 'Mara' }],
    ['search_journal', { chapter: 3, limit: 1 }],
  ] as const) {
    const response = await client.callTool({ name, arguments: args });
    assert.equal(response.isError, undefined, resultText(response));
    const result = JSON.parse(resultText(response));
    assert.match(result.warnings[0], /character-journal\.json.*Door.*events\[0\]\.items\[0\]\.quantity/);
    if (name === 'search_journal') {
      assert.equal(result.count, 4);
      assert.equal(result.nextOffset, 1);
      assert.equal(result.events[0].name, 'Mara Voss');
      assert.match(result.warnings[1], /location-journal\.json.*Door.*present/);
      assert.match(result.warnings[2], /plot-journal\.json.*Door.*type/);
    } else {
      assert.equal(result.warnings.length, 1);
      if (name === 'character_states') assert.equal(result.states[0].currentStatus.location, 'Moon Archive');
      if (name === 'search_character') assert.equal(result.characters[0].state.currentStatus.location, 'Moon Archive');
      if (name === 'list_of_characters') assert.equal(result.count, 2);
    }
  }
});

test('read warnings stay short while validation lists every incomplete entry', async t => {
  const { root, client } = await connectStoryLookup(t);
  const file = path.join(root, 'novels', 'clockwork-city', 'knowledge', 'strategies.md');
  for (let i = 1; i <= 7; i++) fs.appendFileSync(file, `\n## Trick ${i}\n- **Used by**: Ilya\n`);
  const response = await client.callTool({ name: 'list_of_strategies', arguments: { character: 'Ilya' } });
  assert.equal(response.isError, undefined);
  const { warnings, strategies } = JSON.parse(resultText(response));
  assert.equal(strategies.length, 7);
  assert.equal(warnings.length, 6);
  assert.match(warnings[0], /Trick 1.*strategies\.md.*What it does/);
  assert.equal(warnings.at(-1), '2 more warnings.');
  const report = await client.callTool({ name: 'validate_story_files', arguments: {} });
  const check = JSON.parse(resultText(report)).checks.find((entry: { file: string }) => entry.file === 'strategies.md');
  assert.equal(check.errors.length, 7);
});
