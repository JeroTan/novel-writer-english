#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import * as z from 'zod';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { StoryLibrary, WorkflowDataError } from '../src/mcp/story-library.js';

const NOVEL = z.string().min(1).optional().describe('Novel folder name under novels/. Omit when project has one novel.');
const QUERY = z.string().trim().min(1).max(200).describe('Name, alias, phrase, keyword, or partial spelling to find.');
const LIMIT = z.number().int().min(1).max(50).optional().describe('Maximum results. Default 20, maximum 50.');
const OFFSET = z.number().int().min(0).optional().describe('Record offset for pagination. Default 0.');
const ORDER = z.enum(['ascending', 'descending']).optional().describe('Chapter order. Defaults to ascending. Use descending for the latest chapters first.');

function successResult(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

const FORMAT_RECOVERY = 'Use /novel-update-alignment to check file formats and /novel-specify to add or correct Knowledge.';

function recoveryFor({ code, details }: WorkflowDataError) {
  if (code === 'FORMAT_ERROR') return FORMAT_RECOVERY;
  if (code === 'INPUT_ERROR') return 'Check the arguments. Use list_novels to choose a novel when several exist.';
  if (details.path === 'stories/') return 'Run the Installer in this project, then retry.';
  if (details.inspectedProject) return `Check that "${details.inspectedProject}" is the intended project and use list_novels to find the folder name.`;
  if (details.command === 'novel-specify') return 'Use /novel-specify to add the missing Knowledge.';
  return 'Try broader text, partial spelling or another novel name.';
}

function errorResult(error: unknown): CallToolResult {
  let payload;
  if (error instanceof WorkflowDataError) {
    payload = { ok: false, error: error.code, message: error.message, details: error.details, recovery: recoveryFor(error) };
  } else {
    payload = {
      ok: false,
      error: 'TOOL_ERROR',
      message: error instanceof Error ? error.message : String(error),
      recovery: 'Check that Story Lookup can read the project files, then retry.',
    };
  }

  return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }], isError: true };
}

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function read(handler: () => object) {
  try {
    return successResult({ ok: true, ...handler() });
  } catch (error) {
    return errorResult(error);
  }
}

export function createNovelWorkflowServer(projectRoot: string, version = '0.0.0') {
  const library = new StoryLibrary(projectRoot);
  const server = new McpServer({ name: 'novel-writer-workflow', version }, {
    instructions: `Story Lookup is read-only. Use list_novels to select a folder when several novels exist. Use list_chapters to count or find written chapters at any depth in content/. Use search_journal for what happened, character_states for current conditions and possessions, and list_of_strategies for abilities and limits. Search by exact or partial name. Mention any warnings about skipped entries when answering. Use validate_story_files to check Knowledge and the Journal for missing or unknown fields. ${FORMAT_RECOVERY} Never treat results as permission to rewrite the story.`,
  });

  server.registerTool('list_novels', {
    title: 'List Novels',
    description: 'List novel folders under novels/. Use list_chapters for the manuscript inventory.',
    annotations,
    inputSchema: {},
  }, () => read(() => {
    const novels = library.listNovels();
    return {
      project: path.basename(library.projectRoot),
      novelsRoot: 'novels/',
      count: novels.length,
      novels,
    };
  }));

  server.registerTool('list_chapters', {
    title: 'List Chapters and Count',
    description: 'List chapter files under content/. Empty files are flagged. Counts and gaps use only written chapters. Use for current, existing, written, latest, or numbered chapter questions. Supports flat, arc, saga/arc, and arbitrary nested folders. Use offset for more results or descending order for latest records.',
    annotations,
    inputSchema: { novel: NOVEL, limit: LIMIT, offset: OFFSET, order: ORDER },
  }, ({ novel, limit, offset, order }) => read(() => library.listChapters(novel, limit, offset, order)));

  server.registerTool('list_of_characters', {
    title: 'List Characters',
    description: 'List known characters from canonical character profiles and show who has Journal events.',
    annotations,
    inputSchema: { novel: NOVEL, limit: LIMIT },
  }, ({ novel, limit }) => read(() => library.listCharacters(novel, limit)));

  server.registerTool('search_character', {
    title: 'Search Character',
    description: 'Search canonical character profiles by name, alias, role, trait, or profile text.',
    annotations,
    inputSchema: { query: QUERY, novel: NOVEL, limit: LIMIT },
  }, ({ query, novel, limit }) => read(() => library.searchCharacters(query, novel, limit)));

  server.registerTool('list_of_settings', {
    title: 'List Settings',
    description: 'List canonical locations and settings with type and story significance.',
    annotations,
    inputSchema: { novel: NOVEL, limit: LIMIT },
  }, ({ novel, limit }) => read(() => library.listSettings(novel, limit)));

  server.registerTool('search_settings', {
    title: 'Search Settings',
    description: 'Search locations by name, type, sensory detail, inhabitant, secret, or other setting text.',
    annotations,
    inputSchema: { query: QUERY, novel: NOVEL, limit: LIMIT },
  }, ({ query, novel, limit }) => read(() => library.searchSettings(query, novel, limit)));

  server.registerTool('list_of_glossary', {
    title: 'List Or Search Glossary',
    description: 'List glossary entries or filter them by text and category.',
    annotations,
    inputSchema: {
      query: z.string().trim().min(1).max(200).optional().describe('Optional term, alias, definition text, or partial spelling.'),
      category: z.string().trim().min(1).max(120).optional().describe('Optional level-2 glossary category.'),
      novel: NOVEL,
      limit: LIMIT,
    },
  }, ({ query, novel, category, limit }) => read(() => library.listGlossary(query, novel, category, limit)));

  server.registerTool('list_of_strategies', {
    title: 'List Strategies',
    description: 'List strategies and their limits. Filter by text, by a character in Used by, or both.',
    annotations,
    inputSchema: {
      query: QUERY.optional(),
      character: QUERY.optional().describe('Full or partial character name.'),
      novel: NOVEL,
      limit: LIMIT,
    },
  }, ({ query, novel, character, limit }) => read(() => library.listStrategies(query, novel, character, limit)));

  server.registerTool('search_journal', {
    title: 'Search Journal',
    description: 'Find events in chapter order. Supply at least one of name, chapter, kind or text. All filters must match.',
    annotations,
    inputSchema: {
      novel: NOVEL,
      name: QUERY.optional().describe('Full or partial name of the character, location or plot thread.'),
      chapter: z.int().optional(),
      kind: z.enum(['character', 'location', 'plot']).optional(),
      text: QUERY.optional().describe('Text in the event, including items, relationships and people present.'),
      limit: LIMIT,
      offset: OFFSET,
      order: ORDER,
    },
  }, args => read(() => library.searchJournal(args)));

  server.registerTool('character_states', {
    title: 'Character States',
    description: 'Find current items, location, condition, relationships and the last recorded chapter and time for a character.',
    annotations,
    inputSchema: { query: QUERY, novel: NOVEL, limit: LIMIT },
  }, ({ query, novel, limit }) => read(() => library.characterStates(query, novel, limit)));

  server.registerTool('validate_story_files', {
    title: 'Validate Story Files',
    description: 'Check character profiles, locations, glossary, strategies and the three Journal files. Missing files are listed separately.',
    annotations,
    inputSchema: { novel: NOVEL },
  }, ({ novel }) => read(() => {
    const result = library.validate(novel);
    return result.valid ? result : { ...result, recovery: FORMAT_RECOVERY };
  }));

  return server;
}

export async function runMcpServer({ projectRoot = process.cwd(), version = '0.0.0' } = {}) {
  const server = createNovelWorkflowServer(projectRoot, version);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rootIndex = process.argv.indexOf('--project-root');
  const projectRoot = rootIndex >= 0 ? process.argv[rootIndex + 1] : process.cwd();
  runMcpServer({ projectRoot }).catch(error => {
    console.error(error);
    process.exit(1);
  });
}
