#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import * as z from 'zod';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { StoryLibrary, WorkflowDataError } from '../src/mcp/story-library.js';

const NOVEL = z.string().min(1).optional().describe('Novel folder name under stories/. Omit when project has one novel.');
const QUERY = z.string().trim().min(1).max(200).describe('Name, alias, phrase, keyword, or partial spelling to find.');
const LIMIT = z.number().int().min(1).max(50).optional().describe('Maximum results. Default 20; maximum 50.');
const OFFSET = z.number().int().min(0).optional().describe('Chapter-record offset for pagination. Default 0.');
const ORDER = z.enum(['ascending', 'descending']).optional().describe('Chapter order. Default ascending; use descending to retrieve latest chapters first.');

function successResult(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

function errorResult(error: unknown): CallToolResult {
  let payload;
  if (error instanceof WorkflowDataError) {
    const recovery = error.code === 'FORMAT_ERROR'
      ? `File format may not match workflow. Run /novel-command-cross-check ${error.details.command || ''}. If format is current, reinstall workflow tooling and follow NOVEL_WORKFLOW.md.`
      : error.code === 'NOT_FOUND'
        ? error.details.inspectedProject
          ? `MCP inspected project "${error.details.inspectedProject}". Open the intended novel project or reinstall there, then retry. For search misses, try broader text, partial spelling, or the correct novel name.`
          : 'Requested data may not exist. Try broader text, partial spelling, another context term, or correct novel name.'
        : 'Check tool arguments and use list_novels when project contains multiple novels.';
    payload = { ok: false, error: error.code, message: error.message, details: error.details, recovery };
  } else {
    payload = {
      ok: false,
      error: 'TOOL_ERROR',
      message: error instanceof Error ? error.message : String(error),
      recovery: 'Workflow tool may be damaged. Reinstall novel-writer-english and follow NOVEL_WORKFLOW.md to verify MCP setup.',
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
    instructions: 'Read-only story lookup. Use list_chapters for any question about current, existing, written, latest, or numbered chapters; it recursively scans content/ at any depth. list_novels only selects story folders and never proves chapter presence. validate_story_files checks knowledge/tracking formats, not manuscript chapters. Use list_novels first when several novels exist. Use exact or partial names for search. FORMAT_ERROR means project files need /novel-command-cross-check. Never treat tool output as permission to rewrite canon.',
  });

  server.registerTool('list_novels', {
    title: 'List Novels',
    description: 'List novel folders available under stories/ for story selection. Does not list or count chapters; use list_chapters for manuscript inventory.',
    annotations,
    inputSchema: {},
  }, () => read(() => {
    const novels = library.listNovels();
    return {
      project: path.basename(library.projectRoot),
      storiesRoot: 'stories/',
      count: novels.length,
      novels,
    };
  }));

  server.registerTool('list_chapters', {
    title: 'List Chapters and Count',
    description: 'Recursively list and count written manuscript chapters under a novel content/ folder. Use for current, existing, written, latest, or numbered chapter questions. Supports flat, arc, saga/arc, and arbitrary nested folders. Use offset for more results or descending order for latest records.',
    annotations,
    inputSchema: { novel: NOVEL, limit: LIMIT, offset: OFFSET, order: ORDER },
  }, ({ novel, limit, offset, order }) => read(() => library.listChapters(novel, limit, offset, order)));

  server.registerTool('list_of_characters', {
    title: 'List Characters',
    description: 'List known characters from canonical character profiles and indicate tracked state availability.',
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

  server.registerTool('character_states', {
    title: 'Character States',
    description: 'Find current physical, mental, location, possession, skill, knowledge, arc, or supporting-character state.',
    annotations,
    inputSchema: { query: QUERY, novel: NOVEL, limit: LIMIT },
  }, ({ query, novel, limit }) => read(() => library.characterStates(query, novel, limit)));

  server.registerTool('validate_story_files', {
    title: 'Validate Story Files',
    description: 'Check MCP-readable knowledge and character-state formats only. Does not inspect manuscript chapters; use list_chapters for chapter inventory.',
    annotations,
    inputSchema: { novel: NOVEL },
  }, ({ novel }) => read(() => library.validate(novel)));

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
