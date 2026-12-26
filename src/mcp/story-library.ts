import fs from 'node:fs';
import { findStories, legacyMarker, linkedStories } from '../installer/story-folders.js';
import path from 'node:path';
import { visit } from 'jsonc-parser';
import * as z from 'zod';

const PLACEHOLDER_NAME = /^\[[^\]]+\]$/;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const CHAPTER_HEADING_READ_BYTES = 64 * 1024;
const MAX_CHAPTER_NUMBER = 9_999_999;
const MAX_REPORTED_GAPS = 100;
const MAX_REPORTED_RANGES = 100;

export class WorkflowDataError extends Error {
  constructor(
    readonly code: 'FORMAT_ERROR' | 'NOT_FOUND' | 'INPUT_ERROR',
    message: string,
    readonly details: {
      command?: string;
      path?: string;
      line?: number;
      entry?: string;
      field?: string;
      inspectedProject?: string;
      expectedNovelsRoot?: string;
      availableNovels?: string[];
    } = {},
  ) {
    super(message);
    this.name = 'WorkflowDataError';
  }
}

function toPortablePath(projectRoot: string, filePath: string) {
  return path.relative(projectRoot, filePath).split(path.sep).join('/');
}

function readRequiredFile(projectRoot: string, filePath: string, command: string) {
  if (!fs.existsSync(filePath)) {
    throw new WorkflowDataError(
      'NOT_FOUND',
      `File not found: ${toPortablePath(projectRoot, filePath)}`,
      { command, path: toPortablePath(projectRoot, filePath) }
    );
  }

  return fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
}

function isPlaceholder(name: string, body: string[], file: string, warnings: string[]) {
  if (!PLACEHOLDER_NAME.test(name)) return false;
  if (Object.values(parseFields(body)).some(value => value && !PLACEHOLDER_NAME.test(value))) {
    warnings.push(`${path.basename(file)}: Story Lookup skips "${name}". Remove the brackets to include this entry.`);
  }
  return true;
}

function parseFields(lines: string[], includeEmpty = false) {
  const fields: Record<string, string> = {};

  for (const line of lines) {
    const match = line.match(/^\s*-\s+\*\*([^*]+)\*\*:\s*(.*)$/);
    if (!match) continue;
    const value = match[2].trim();
    if (value || includeEmpty) fields[match[1].trim()] = value;
  }

  return fields;
}

interface FileReport {
  warnings: string[];
  errors?: WorkflowDataError[];
}

// Reads return partial results with warnings. Validation collects every format error.
function reportProblem(report: FileReport, error: WorkflowDataError) {
  if (report.errors) report.errors.push(error);
  else report.warnings.push(error.message);
}

function warningSummary(warnings: string[]) {
  if (!warnings.length) return {};
  if (warnings.length <= 5) return { warnings };
  return { warnings: [...warnings.slice(0, 5), `${warnings.length - 5} more warnings.`] };
}

function readKnowledge(projectRoot: string, filePath: string, expectedTitle: string, report: FileReport) {
  const command = 'novel-specify';
  const source = readRequiredFile(projectRoot, filePath, command);
  const lines = source.split(/\r?\n/);
  const titleIndex = lines.findIndex(line => line.trim().startsWith('# '));

  if (titleIndex === -1 || lines[titleIndex].trim() !== `# ${expectedTitle}`) {
    const error = new WorkflowDataError(
      'FORMAT_ERROR',
      `${toPortablePath(projectRoot, filePath)} must start with "# ${expectedTitle}".`,
      { command, path: toPortablePath(projectRoot, filePath) }
    );
    if (!report.errors) throw error;
    report.errors.push(error);
  }
  return { lines, titleIndex };
}

function parseLevelTwoEntries(
  projectRoot: string,
  filePath: string,
  expectedTitle: string,
  requiredFields: string[],
  report: FileReport,
  optionalFields?: string[],
) {
  const { lines, titleIndex } = readKnowledge(projectRoot, filePath, expectedTitle, report);
  const headings = [];
  for (let index = titleIndex + 1; index < lines.length; index++) {
    const match = lines[index].match(/^##\s+(?!#)(.+?)\s*$/);
    if (match) headings.push({ name: match[1].trim(), index });
  }

  const entries = [];
  const seen = new Set<string>();
  for (let index = 0; index < headings.length; index++) {
    const heading = headings[index];
    const bodyLines = lines.slice(heading.index + 1, headings[index + 1]?.index);
    if (isPlaceholder(heading.name, bodyLines, filePath, report.warnings)) continue;

    const details = { command: 'novel-specify', path: toPortablePath(projectRoot, filePath), entry: heading.name, line: heading.index + 1 };
    const normalizedName = normalizeText(heading.name);
    const duplicate = seen.has(normalizedName);
    if (duplicate) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `Duplicate entry name "${heading.name}" in ${path.basename(filePath)} at line ${details.line}.`,
        { ...details, field: 'name' }
      ));
      if (!report.errors) continue;
    }

    const fields = parseFields(bodyLines, !!report.errors);
    if (report.errors && optionalFields) {
      const allowed = [...requiredFields, ...optionalFields];
      for (const unknown of Object.keys(fields).filter(field => !allowed.includes(field))) {
        report.errors.push(new WorkflowDataError(
          'FORMAT_ERROR',
          `Entry "${heading.name}" in ${details.path} has an unknown field **${unknown}**. Expected ${allowed.join(', ')}.`,
          { ...details, field: unknown }
        ));
      }
    }
    const missing = requiredFields.filter(field => !fields[field]);
    if (missing.length > 0) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `"${heading.name}" in ${path.basename(filePath)} is missing ${missing.join(', ')}.`,
        { ...details, field: missing.join(', ') }
      ));
    }
    if (duplicate) continue;
    seen.add(normalizedName);
    entries.push({
      name: heading.name,
      fields,
      text: bodyLines.join('\n').trim(),
      source: { path: details.path, line: details.line },
    });
  }

  return entries;
}

export function parseCharacterProfiles(projectRoot: string, storyRoot: string, report: FileReport = { warnings: [] }) {
  return parseLevelTwoEntries(
    projectRoot,
    path.join(storyRoot, 'knowledge', 'character-profiles.md'),
    'Character Profiles',
    ['Role'],
    report
  );
}

export function parseSettings(projectRoot: string, storyRoot: string, report: FileReport = { warnings: [] }) {
  return parseLevelTwoEntries(
    projectRoot,
    path.join(storyRoot, 'knowledge', 'locations.md'),
    'Location Database',
    ['Type', 'Significance'],
    report
  );
}

function parseStrategies(projectRoot: string, storyRoot: string, report: FileReport) {
  return parseLevelTwoEntries(
    projectRoot,
    path.join(storyRoot, 'knowledge', 'strategies.md'),
    'Strategies',
    ['Used by', 'What it does', 'Limit or cost'],
    report,
    ['Could be used for', 'Used in']
  );
}

export function parseGlossary(projectRoot: string, storyRoot: string, report: FileReport = { warnings: [] }) {
  const filePath = path.join(storyRoot, 'knowledge', 'glossary.md');
  const { lines, titleIndex } = readKnowledge(projectRoot, filePath, 'Glossary', report);

  let category = null;
  const headings = [];
  const boundaries = [];
  for (let index = titleIndex + 1; index < lines.length; index++) {
    const categoryMatch = lines[index].match(/^##\s+(?!#)(.+?)\s*$/);
    if (categoryMatch) {
      boundaries.push(index);
      category = categoryMatch[1].trim();
      continue;
    }

    const termMatch = lines[index].match(/^###\s+(?!#)(.+?)\s*$/);
    if (termMatch) {
      boundaries.push(index);
      headings.push({ name: termMatch[1].trim(), category, index });
    }
  }

  const entries = [];
  const seen = new Set<string>();
  for (let index = 0; index < headings.length; index++) {
    const heading = headings[index];
    const endIndex = boundaries.find(boundary => boundary > heading.index) ?? lines.length;
    const bodyLines = lines.slice(heading.index + 1, endIndex);
    if (isPlaceholder(heading.name, bodyLines, filePath, report.warnings)) continue;
    const details = {
      command: 'novel-specify', path: toPortablePath(projectRoot, filePath), entry: heading.name, line: heading.index + 1,
    };
    if (!heading.category) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `"${heading.name}" in glossary.md needs a level-2 category.`,
        { ...details, field: 'category' }
      ));
    }

    const identity = `${normalizeText(heading.category ?? '')}:${normalizeText(heading.name)}`;
    const duplicate = seen.has(identity);
    if (duplicate) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `Duplicate term "${heading.name}" in glossary.md at line ${details.line}.`,
        { ...details, field: 'name' }
      ));
      if (!report.errors) continue;
    }
    seen.add(identity);

    const fields = parseFields(bodyLines);
    const definition = fields.Definition || fields.Meaning || fields.Description || fields['Full Name'];
    if (!definition) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `"${heading.name}" in glossary.md needs Definition, Meaning, Description or Full Name.`,
        { ...details, field: 'Definition, Meaning, Description or Full Name' }
      ));
    }

    if (duplicate) continue;
    entries.push({
      name: heading.name,
      category: heading.category ?? undefined,
      definition,
      fields,
      text: bodyLines.join('\n').trim(),
      source: { path: details.path, line: details.line },
    });
  }

  return entries;
}

const journalText = z.string().regex(/\S/, 'Expected nonblank text.');
const eventFields = {
  timestamp: z.iso.datetime({ offset: true }),
  chapter: z.int(),
  description: journalText,
  storyTime: journalText.optional(),
  flashback: z.boolean().optional(),
};

function warnIfLegacy(storyRoot: string, warnings: string[]) {
  const strategies = 'knowledge/strategic-reversals.md';
  const marker = legacyMarker(storyRoot) ?? (fs.existsSync(path.join(storyRoot, strategies)) && strategies);
  if (!marker) return false;
  const notice = `This novel still uses 1.x files (${marker}). Use /novel-update-alignment to convert it.`;
  if (!warnings.includes(notice)) warnings.unshift(notice);
  return true;
}

function journalFile<Kind extends string, Schema extends z.ZodType>(kind: Kind, schema: Schema) {
  const file = `journal/${kind}-journal.json`;
  return {
    kind,
    file,
    read: (projectRoot: string, storyRoot: string, report: FileReport) => {
      const filePath = path.join(storyRoot, 'knowledge', file);
      if (!fs.existsSync(filePath)) {
        warnIfLegacy(storyRoot, report.warnings);
        return [];
      }
      return readJournal(projectRoot, filePath, schema, report);
    },
  };
}

function journalFiles(mode: 'read' | 'validate') {
  const object = mode === 'validate' ? z.strictObject : z.object;
  const characterJournal = journalFile('character', object({
    events: z.array(object({
      ...eventFields,
      location: journalText.optional(),
      condition: journalText.optional(),
      items: z.array(object({
        name: journalText,
        quantity: z.int().refine(value => value !== 0, 'Expected a nonzero quantity.'),
      })).optional(),
      relationships: z.array(object({ with: journalText, now: journalText })).optional(),
    })),
  }));

  return [
    characterJournal,
    journalFile('location', object({
      events: z.array(object({
        ...eventFields,
        present: z.array(journalText).optional(),
        condition: journalText.optional(),
      })),
    })),
    journalFile('plot', object({
      status: z.enum(['open', 'resolved']),
      events: z.array(object({
        ...eventFields,
        type: z.enum(['planted', 'hint', 'payoff']),
      })),
    })),
  ] as const;
}

const journals = journalFiles('read');
const [characterJournal] = journals;
const validationJournals = journalFiles('validate');

interface JournalSearch {
  novel?: string;
  name?: string;
  chapter?: number;
  kind?: typeof journals[number]['kind'];
  text?: string;
  limit?: number;
  offset?: number;
  order?: 'ascending' | 'descending';
}

// JSON.parse keeps only the last value for a repeated key. Check the source before using any entry.
function ambiguousJournalEntries(source: string, file: string, report: FileReport) {
  const objects: Set<string>[] = [];
  const ambiguous = new Set<string>();
  visit(source, {
    onObjectBegin() { objects.push(new Set()); },
    onObjectEnd() { objects.pop(); },
    onObjectProperty(key, _offset, _length, startLine, _column, getPath) {
      const keys = objects[objects.length - 1];
      if (!keys.has(key)) {
        keys.add(key);
        return;
      }
      const [name = key, ...parent] = getPath();
      const entry = String(name);
      const field = [...parent, key].join('.').replace(/\.(\d+)/g, '[$1]');
      const line = startLine + 1;
      ambiguous.add(entry);
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR',
        `${file}, line ${line}, "${entry}": duplicate key "${field}". Check both values before editing.`,
        { command: 'novel-update-alignment', path: file, entry, field, line }
      ));
    },
  });
  return ambiguous;
}

function readJournal<S extends z.ZodType>(projectRoot: string, filePath: string, schema: S, report: FileReport) {
  const details = { command: 'novel-update-alignment', path: toPortablePath(projectRoot, filePath) };
  const source = readRequiredFile(projectRoot, filePath, details.command);
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch (error) {
    throw new WorkflowDataError(
      'FORMAT_ERROR',
      `${details.path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      details
    );
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new WorkflowDataError('FORMAT_ERROR', `${details.path} must contain an object keyed by name.`, details);
  }

  const ambiguous = ambiguousJournalEntries(source, details.path, report);
  const entries = [];
  for (const [name, value] of Object.entries(data)) {
    if (ambiguous.has(name) && !report.errors) continue;
    if (!name.trim()) {
      reportProblem(report, new WorkflowDataError(
        'FORMAT_ERROR', `${details.path} has a blank entry name.`, { ...details, entry: name, field: 'name' }
      ));
      if (!report.errors) continue;
    }
    const result = z.safeParse(schema, value);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const paths = issue.code === 'unrecognized_keys' ? issue.keys.map(key => [...issue.path, key]) : [issue.path];
        for (const issuePath of paths) {
          const field = issuePath.join('.').replace(/\.(\d+)/g, '[$1]') || 'entry';
          reportProblem(report, new WorkflowDataError(
            'FORMAT_ERROR',
            `${details.path}, "${name}", ${field}: ${issue.message}`,
            { ...details, entry: name, field }
          ));
        }
        if (!report.errors) break;
      }
      continue;
    }
    if (ambiguous.has(name) || !name.trim()) continue;
    entries.push({ name, entry: result.data, source: { path: details.path } });
  }
  return entries;
}

export function parseCharacterStates(projectRoot: string, storyRoot: string, warnings: string[] = []) {
  return characterStatesFrom(characterJournal.read(projectRoot, storyRoot, { warnings }), warnings);
}

function characterStatesFrom(records: ReturnType<typeof characterJournal.read>, warnings: string[]) {
  const states = [];
  for (const { name, entry, source } of records) {
    const events = entry.events.filter(event => !event.flashback).sort((a, b) => a.chapter - b.chapter);
    const last = events.at(-1);
    if (!last) continue;

    const quantities = new Map<string, number>();
    const relationships = new Map<string, string>();
    let location: string | undefined;
    let condition: string | undefined;
    let storyTime: string | undefined;
    for (const event of events) {
      storyTime = event.storyTime ?? storyTime;
      location = event.location ?? location;
      condition = event.condition ?? condition;
      for (const item of event.items ?? []) {
        const previous = quantities.get(item.name) ?? 0;
        const total = previous + item.quantity;
        if (previous >= 0 && total < 0) {
          warnings.push(`${source.path}, ${name}: ${item.name} drops below zero in chapter ${event.chapter}.`);
        }
        quantities.set(item.name, total);
      }
      for (const change of event.relationships ?? []) relationships.set(change.with, change.now);
    }

    states.push({
      name,
      currentStatus: {
        chapter: last.chapter,
        timestamp: last.timestamp,
        storyTime,
        location,
        condition,
        items: [...quantities].filter(([, quantity]) => quantity > 0).map(([name, quantity]) => ({ name, quantity })),
      },
      relationships: [...relationships].map(([person, now]) => ({ with: person, now })),
      source,
    });
  }
  return states;
}

export function normalizeText(value: string) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

interface SearchEntry {
  name: string;
  category?: string;
  fields?: Record<string, string>;
  text?: string;
}

function scoreEntry(entry: SearchEntry, query: string) {
  const normalizedQuery = normalizeText(query);
  const normalizedName = normalizeText(entry.name);
  const haystack = normalizeText(`${entry.name} ${entry.category || ''} ${JSON.stringify(entry.fields || {})} ${entry.text || ''}`);
  const tokens = normalizedQuery.split(' ').filter(Boolean);

  if (normalizedName === normalizedQuery) return 1000;
  if (normalizedName.startsWith(normalizedQuery)) return 900;
  if (normalizedName.includes(normalizedQuery)) return 800;
  if (haystack.includes(normalizedQuery)) return 700;
  if (tokens.length > 0 && tokens.every(token => haystack.includes(token))) return 600 + tokens.length;
  if (tokens.some(token => normalizedName.includes(token))) return 400;
  if (tokens.some(token => haystack.includes(token))) return 200;
  return 0;
}

function boundedLimit(limit?: number) {
  const numeric = Number(limit || DEFAULT_LIMIT);
  if (!Number.isFinite(numeric)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(numeric)));
}

function page<T>(records: T[], limit?: number, offset = 0) {
  const start = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  const selected = records.slice(start, start + boundedLimit(limit));
  const next = start + selected.length;
  return {
    selected,
    pagination: {
      offset: start,
      returned: selected.length,
      truncated: selected.length < records.length,
      hasMore: next < records.length,
      nextOffset: next < records.length ? next : null,
    },
  };
}

function textValues(value: unknown): string {
  if (value && typeof value === 'object') return Object.values(value).map(textValues).join(' ');
  return String(value ?? '');
}

function hasChapterProse(text: string) {
  const body = text
    .replace(/^---[ \t]*\r?\n(?=[\w-]+:)[\s\S]*?\n---[ \t]*(?:\r?\n|$)/, '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/(?:^|\n)---\s+\*[^*]+\*\s*$/, '');
  return body.split(/\r?\n/).some(line => {
    const trimmed = line.trim();
    return trimmed && !/^(?:#{1,6}(?:\s|$)|-{3,}$|\*{3,}$|_{3,}$|\[Chapter body\]$)/.test(trimmed);
  });
}

function readChapterHeader(filePath: string) {
  const descriptor = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(CHAPTER_HEADING_READ_BYTES);
    const bytesRead = fs.readSync(descriptor, buffer, 0, buffer.length, 0);
    const beginning = buffer.subarray(0, bytesRead).toString('utf8').replace(/^\uFEFF/, '');
    const hasProse = hasChapterProse(beginning)
      || (bytesRead === buffer.length && hasChapterProse(fs.readFileSync(descriptor, 'utf8').replace(/^\uFEFF/, '')));
    return { ...parseChapterHeading(beginning), empty: !hasProse };
  } finally {
    fs.closeSync(descriptor);
  }
}

function isAuxiliaryChapterFile(fileName: string) {
  return fileName.startsWith('.')
    || /\.notes\.md$/i.test(fileName)
    || /^(?:_main|readme|index)\.md$/i.test(fileName);
}

function parseChapterNumber(value: string) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 && number <= MAX_CHAPTER_NUMBER ? number : null;
}

function parseChapterFileName(fileName: string) {
  if (!/\.md$/i.test(fileName) || isAuxiliaryChapterFile(fileName)) return null;
  const stem = fileName.replace(/\.md$/i, '').trim();

  const prefixedRange = stem.match(/^(?:chapter|ch)[\s_-]*(\d+)\s*(?:-|–|—|to)\s*(\d+)(?:$|[\s_-].*)/i);
  if (prefixedRange) {
    const number = parseChapterNumber(prefixedRange[1]);
    const endNumber = parseChapterNumber(prefixedRange[2]);
    if (number !== null && endNumber !== null && endNumber >= number) return { number, endNumber };
  }

  const bracketedRange = stem.match(/^\[(\d+)\s*(?:-|–|—|to)\s*(\d+)\](?:$|[\s_-].*)/i);
  if (bracketedRange) {
    const number = parseChapterNumber(bracketedRange[1]);
    const endNumber = parseChapterNumber(bracketedRange[2]);
    if (number !== null && endNumber !== null && endNumber >= number) return { number, endNumber };
  }

  const prefixed = stem.match(/^(?:chapter|ch)[\s_-]*(\d+)(?:$|[\s_-].*)/i);
  if (prefixed) {
    const number = parseChapterNumber(prefixed[1]);
    if (number !== null) return { number, endNumber: null };
  }

  const numeric = stem.match(/^(\d+)(?:$|[\s_-].*)/);
  if (numeric) {
    const number = parseChapterNumber(numeric[1]);
    if (number !== null) return { number, endNumber: null };
  }

  return null;
}

function parseChapterHeading(beginning: string) {
  const headingLine = beginning
    .split(/\r?\n/)
    .find(line => /^#\s+(?!#)/.test(line));
  if (!headingLine) return { number: null, title: null };

  const heading = headingLine.replace(/^#\s+/, '').trim();
  const chapterMatch = heading.match(/^(?:chapter|ch)\s*(\d+)(?:\s*[:\-–—]\s*(.+))?$/i);
  if (!chapterMatch) return { number: null, title: heading || null };

  return {
    number: parseChapterNumber(chapterMatch[1]),
    title: chapterMatch[2]?.trim() || null,
  };
}

function collectMarkdownFiles(root: string) {
  if (!fs.existsSync(root)) return [];

  const files: string[] = [];
  const visit = (directory: string) => {
    const entries = fs.readdirSync(directory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }));

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(entryPath);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) files.push(entryPath);
    }
  };

  visit(root);
  return files;
}

function classifyHierarchy(segments: string[]) {
  return segments.map(name => ({
    type: /^sagas?(?:[\s_-]|$)/i.test(name)
      ? 'saga'
      : /^arcs?(?:[\s_-]|$)/i.test(name)
        ? 'arc'
        : 'group',
    name,
  }));
}

interface Chapter {
  number: number;
  empty?: boolean;
  endNumber?: number;
  headingNumber?: number;
  numberMismatch?: boolean;
  title: string | null;
  path: string;
  relativeContentPath: string;
  groupPath: string;
  hierarchy: ReturnType<typeof classifyHierarchy>;
}

function chapterRecord(projectRoot: string, contentRoot: string, filePath: string) {
  const fileName = path.basename(filePath);
  if (isAuxiliaryChapterFile(fileName)) return null;

  const fileNameData = parseChapterFileName(fileName);
  const headingData = readChapterHeader(filePath);
  const number = fileNameData?.number ?? headingData.number;
  if (number === null) return null;
  const relativeContentPath = toPortablePath(contentRoot, filePath);
  const groupSegments = relativeContentPath.split('/').slice(0, -1);
  const record: Chapter = {
    number,
    ...(headingData.empty && { empty: true }),
    title: headingData.title,
    path: toPortablePath(projectRoot, filePath),
    relativeContentPath,
    groupPath: groupSegments.join('/'),
    hierarchy: classifyHierarchy(groupSegments),
  };

  if (fileNameData?.endNumber !== null && fileNameData?.endNumber !== undefined) {
    record.endNumber = fileNameData.endNumber;
  }
  if (fileNameData && headingData.number !== null && fileNameData.number !== headingData.number) {
    record.headingNumber = headingData.number;
    record.numberMismatch = true;
  }

  return record;
}

export function discoverChapters(projectRoot: string, storyRoot: string) {
  const contentRoot = path.join(storyRoot, 'content');
  const chapters = collectMarkdownFiles(contentRoot)
    .map(filePath => chapterRecord(projectRoot, contentRoot, filePath))
    .filter(chapter => chapter !== null)
    .sort((left, right) => left.number - right.number
      || left.relativeContentPath.localeCompare(right.relativeContentPath, undefined, { numeric: true }));

  return { contentRoot, chapters };
}

function summarizeChapterNumbers(chapters: Chapter[]) {
  const intervals = chapters
    .map(chapter => ({
      start: chapter.number,
      empty: chapter.empty,
      end: chapter.endNumber !== undefined && chapter.endNumber >= chapter.number
        ? chapter.endNumber
        : chapter.number,
      path: chapter.path,
    }))
    .sort((left, right) => left.start - right.start || left.end - right.end || left.path.localeCompare(right.path));

  const merged: { start: number; end: number }[] = [];
  for (const interval of intervals) {
    // Empty files still belong in the inventory and duplicate-path warnings.
    if (interval.empty) continue;
    const previous = merged.at(-1);
    if (!previous || interval.start - previous.end > 1) {
      merged.push({ start: interval.start, end: interval.end });
    } else {
      previous.end = Math.max(previous.end, interval.end);
    }
  }

  const gaps = [];
  const gapRanges = [];
  let gapCount = 0;
  for (let index = 1; index < merged.length; index++) {
    const start = merged[index - 1].end + 1;
    const end = merged[index].start - 1;
    const count = end - start + 1;
    gapCount += count;
    if (gapRanges.length < MAX_REPORTED_RANGES) gapRanges.push({ start, end, count });
    for (let number = start; number <= end && gaps.length < MAX_REPORTED_GAPS; number++) gaps.push(number);
  }

  const events = new Map<number, { add: string[]; remove: string[] }>();
  const eventAt = (point: number) => {
    const event = events.get(point) ?? { add: [], remove: [] };
    events.set(point, event);
    return event;
  };
  for (const interval of intervals) {
    eventAt(interval.start).add.push(interval.path);
    eventAt(interval.end + 1).remove.push(interval.path);
  }

  const duplicateRanges = [];
  let duplicateRangeCount = 0;
  const activePaths = new Set<string>();
  const eventPoints = [...events.keys()].sort((left, right) => left - right);
  for (let index = 0; index < eventPoints.length - 1; index++) {
    const point = eventPoints[index];
    const event = eventAt(point);
    for (const filePath of event.remove) activePaths.delete(filePath);
    for (const filePath of event.add) activePaths.add(filePath);

    const end = eventPoints[index + 1] - 1;
    if (activePaths.size < 2 || end < point) continue;
    duplicateRangeCount++;
    if (duplicateRanges.length < MAX_REPORTED_RANGES) {
      duplicateRanges.push({ start: point, end, paths: [...activePaths].sort() });
    }
  }

  return {
    uniqueChapterCount: merged.reduce((count, interval) => count + interval.end - interval.start + 1, 0),
    latestChapterNumber: merged.at(-1)?.end ?? null,
    gapCount,
    gaps,
    gapsTruncated: gapCount > gaps.length,
    gapRanges,
    gapRangesTruncated: merged.length - 1 > gapRanges.length,
    duplicates: duplicateRanges,
    duplicateRangeCount,
    duplicatesTruncated: duplicateRangeCount > duplicateRanges.length,
  };
}

function searchText(query: string) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    throw new WorkflowDataError('INPUT_ERROR', 'Search text cannot be empty.');
  }

  return normalizedQuery;
}

function searchEntries<T extends SearchEntry>(entries: T[], query: string, limit?: number) {
  const normalizedQuery = searchText(query);
  return entries
    .map(entry => ({ entry, score: scoreEntry(entry, normalizedQuery) }))
    .filter(result => result.score > 0)
    .sort((left, right) => right.score - left.score || left.entry.name.localeCompare(right.entry.name))
    .slice(0, boundedLimit(limit))
    .map(({ entry, score }) => ({ ...entry, matchScore: score }));
}

export function listNovels(projectRoot: string) {
  const novelsRoot = path.join(projectRoot, 'novels');
  if (!fs.existsSync(novelsRoot)) {
    const stories = findStories(projectRoot);
    if (stories) {
      throw new WorkflowDataError('NOT_FOUND', stories === 'linked' ? linkedStories : 'Run the Installer to move stories/ to novels/.', {
        path: 'stories/',
        expectedNovelsRoot: 'novels/',
      });
    }
    return [];
  }

  return fs.readdirSync(novelsRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name)
    .sort((left, right) => left.localeCompare(right));
}

export function resolveStory(projectRoot: string, requestedNovel?: string) {
  const resolvedRoot = path.resolve(projectRoot);
  const novels = listNovels(resolvedRoot);
  if (novels.length === 0) {
    throw new WorkflowDataError('NOT_FOUND', 'No novels found under novels/.', {
      inspectedProject: path.basename(resolvedRoot),
      expectedNovelsRoot: 'novels/',
    });
  }

  let novel;
  if (requestedNovel !== undefined && novels.includes(requestedNovel)) {
    novel = requestedNovel;
  } else if (requestedNovel) {
    const normalized = normalizeText(requestedNovel);
    const matches = normalized && /[\p{L}\p{N}]/u.test(requestedNovel)
      ? novels.filter(candidate => normalizeText(candidate) === normalized)
      : [];
    if (matches.length > 1) {
      throw new WorkflowDataError('INPUT_ERROR', `Novel "${requestedNovel}" is ambiguous. Pass an exact folder name.`, {
        availableNovels: matches,
      });
    }
    if (matches.length === 0) {
      throw new WorkflowDataError('NOT_FOUND', `Novel "${requestedNovel}" not found.`, {
        inspectedProject: path.basename(resolvedRoot),
        availableNovels: novels,
      });
    }
    [novel] = matches;
  } else if (novels.length === 1) {
    [novel] = novels;
  } else {
    throw new WorkflowDataError('INPUT_ERROR', 'Multiple novels found. Pass novel explicitly.', {
      availableNovels: novels,
    });
  }

  return { novel, storyRoot: path.join(resolvedRoot, 'novels', novel) };
}

export class StoryLibrary {
  readonly projectRoot: string;

  constructor(projectRoot: string) {
    this.projectRoot = path.resolve(projectRoot);
  }

  listNovels() {
    return listNovels(this.projectRoot);
  }

  listChapters(novel?: string, limit?: number, offset = 0, order: 'ascending' | 'descending' = 'ascending') {
    const story = resolveStory(this.projectRoot, novel);
    const { contentRoot, chapters } = discoverChapters(this.projectRoot, story.storyRoot);
    const chapterFileCount = chapters.length;
    const summary = summarizeChapterNumbers(chapters);
    const normalizedOrder = order === 'descending' ? 'descending' : 'ascending';
    const orderedChapters = normalizedOrder === 'descending'
      ? [...chapters].sort((left, right) => (right.endNumber ?? right.number) - (left.endNumber ?? left.number)
        || right.number - left.number
        || right.relativeContentPath.localeCompare(left.relativeContentPath, undefined, { numeric: true }))
      : chapters;
    const { selected, pagination } = page(orderedChapters, limit, offset);

    return {
      novel: story.novel,
      contentRoot: toPortablePath(this.projectRoot, contentRoot),
      count: summary.uniqueChapterCount,
      chapterFileCount,
      ...summary,
      order: normalizedOrder,
      ...pagination,
      chapters: selected,
    };
  }

  listCharacters(novel?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const profiles = parseCharacterProfiles(this.projectRoot, story.storyRoot, { warnings });
    const states = parseCharacterStates(this.projectRoot, story.storyRoot, warnings);
    const stateNames = new Set(states.map(state => state.name));
    const profileNames = new Set(profiles.map(profile => profile.name));
    const results = [
      ...profiles.map(profile => ({
        name: profile.name,
        role: profile.fields.Role ?? null,
        ...(!profile.fields.Role && { fields: profile.fields, text: profile.text }),
        hasState: stateNames.has(profile.name),
        source: profile.source,
      })),
      ...states.filter(state => !profileNames.has(state.name)).map(state => ({
        name: state.name, role: null, hasState: true, source: state.source,
      })),
    ];

    results.sort((left, right) => left.name.localeCompare(right.name));
    return {
      novel: story.novel,
      count: results.length,
      characters: results.slice(0, boundedLimit(limit)),
      ...warningSummary(warnings),
    };
  }

  searchCharacters(query: string, novel?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const profiles = parseCharacterProfiles(this.projectRoot, story.storyRoot, { warnings });
    const matches = searchEntries(profiles, query, limit);
    if (!matches.length && !warnings.length) throw new WorkflowDataError('NOT_FOUND', `No character matched "${query}".`);

    const states = parseCharacterStates(this.projectRoot, story.storyRoot, warnings);
    const stateMap = new Map(states.map(state => [state.name, state]));

    return {
      novel: story.novel,
      count: matches.length,
      characters: matches.map(match => ({ ...match, state: stateMap.get(match.name) || null })),
      ...warningSummary(warnings),
    };
  }

  listSettings(novel?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const settings = parseSettings(this.projectRoot, story.storyRoot, { warnings })
      .map(({ name, fields, text, source }) => ({
        name, type: fields.Type ?? null, significance: fields.Significance ?? null, source,
        ...((!fields.Type || !fields.Significance) && { fields, text }),
      }))
      .sort((left, right) => left.name.localeCompare(right.name));
    return { novel: story.novel, count: settings.length, settings: settings.slice(0, boundedLimit(limit)), ...warningSummary(warnings) };
  }

  searchSettings(query: string, novel?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const matches = searchEntries(parseSettings(this.projectRoot, story.storyRoot, { warnings }), query, limit);
    if (!matches.length && !warnings.length) throw new WorkflowDataError('NOT_FOUND', `No setting matched "${query}".`);
    return { novel: story.novel, count: matches.length, settings: matches, ...warningSummary(warnings) };
  }

  listGlossary(query?: string, novel?: string, category?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    let entries = parseGlossary(this.projectRoot, story.storyRoot, { warnings });
    if (category) {
      const normalizedCategory = normalizeText(category);
      entries = entries.filter(entry => normalizeText(entry.category ?? '').includes(normalizedCategory));
    }
    const glossary = query
      ? searchEntries(entries, query, limit)
      : entries.slice(0, boundedLimit(limit)).map(entry => ({
        name: entry.name,
        category: entry.category,
        definition: entry.definition,
        ...((!entry.category || !entry.definition) && { fields: entry.fields, text: entry.text }),
        source: entry.source,
      }));
    if (!glossary.length && !warnings.length) throw new WorkflowDataError('NOT_FOUND', 'No glossary entries matched request.');
    return { novel: story.novel, count: glossary.length, glossary, ...warningSummary(warnings) };
  }

  listStrategies(query?: string, novel?: string, character?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    if (!fs.existsSync(path.join(story.storyRoot, 'knowledge', 'strategies.md')) && warnIfLegacy(story.storyRoot, warnings)) {
      return { novel: story.novel, count: 0, strategies: [], warnings };
    }
    let entries = parseStrategies(this.projectRoot, story.storyRoot, { warnings });
    if (character) {
      const name = searchText(character);
      entries = entries.filter(entry => normalizeText(entry.fields['Used by']).includes(name));
    }
    const strategies = query ? searchEntries(entries, query, limit) : entries.slice(0, boundedLimit(limit));
    if (!strategies.length && !warnings.length) throw new WorkflowDataError('NOT_FOUND', 'No strategies matched the request.');
    return { novel: story.novel, count: strategies.length, strategies, ...warningSummary(warnings) };
  }

  searchJournal({ novel, name, chapter, kind, text, limit, offset, order = 'ascending' }: JournalSearch) {
    if (!name && chapter === undefined && !kind && !text) {
      throw new WorkflowDataError('INPUT_ERROR', 'Filter the Journal by name, chapter, kind or text.');
    }
    const story = resolveStory(this.projectRoot, novel);
    const subject = name && searchText(name);
    const phrase = text && searchText(text);
    const matches = [];
    const warnings: string[] = [];
    for (const journal of journals) {
      if (kind && journal.kind !== kind) continue;
      for (const record of journal.read(this.projectRoot, story.storyRoot, { warnings })) {
        if (subject && !normalizeText(record.name).includes(subject)) continue;
        const { entry, source } = record;
        for (const [index, event] of entry.events.entries()) {
          if (chapter !== undefined && event.chapter !== chapter) continue;
          if (phrase && !normalizeText(textValues(event)).includes(phrase)) continue;
          matches.push({
            kind: journal.kind,
            name: record.name,
            ...('status' in entry ? { status: entry.status } : {}),
            ...event,
            source: { ...source, index },
          });
        }
      }
    }

    // Stable sort keeps the order of events within each chapter.
    matches.sort((a, b) => order === 'descending' ? b.chapter - a.chapter : a.chapter - b.chapter);
    const { selected, pagination } = page(matches, limit, offset);
    return { novel: story.novel, count: matches.length, order, ...pagination, events: selected, ...warningSummary(warnings) };
  }

  characterStates(query: string, novel?: string, limit?: number) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const states = parseCharacterStates(this.projectRoot, story.storyRoot, warnings);
    const searchable = states.map(state => ({ ...state, text: textValues([state.currentStatus, state.relationships]) }));
    const matches = searchEntries(searchable, query, limit);
    if (!matches.length && !warnings.length) throw new WorkflowDataError('NOT_FOUND', `No character state matched "${query}".`);
    return { novel: story.novel, count: matches.length, states: matches, ...warningSummary(warnings) };
  }

  validate(novel?: string) {
    const story = resolveStory(this.projectRoot, novel);
    const warnings: string[] = [];
    const check = (relativePath: string, parse: (report: FileReport) => unknown[]) => {
      const file = path.basename(relativePath);
      if (!fs.existsSync(path.join(story.storyRoot, 'knowledge', relativePath))) {
        if (file === 'strategies.md' || relativePath.startsWith('journal/')) warnIfLegacy(story.storyRoot, warnings);
        return { file, status: 'missing' };
      }
      const errors: WorkflowDataError[] = [];
      try {
        const entries = parse({ warnings, errors }).length;
        if (!errors.length) return { file, status: 'valid', entries };
      } catch (error) {
        if (!(error instanceof WorkflowDataError)) throw error;
        errors.push(error);
      }
      const problems = errors.map(({ code, message, details }) => ({ code, message, details }));
      return { file, status: 'invalid', ...problems[0], errors: problems };
    };

    const checks = [
      check('character-profiles.md', report => parseCharacterProfiles(this.projectRoot, story.storyRoot, report)),
      check('locations.md', report => parseSettings(this.projectRoot, story.storyRoot, report)),
      check('glossary.md', report => parseGlossary(this.projectRoot, story.storyRoot, report)),
      check('strategies.md', report => parseStrategies(this.projectRoot, story.storyRoot, report)),
      ...validationJournals.map(journal => check(journal.file, report => {
        if (journal.kind !== 'character') return journal.read(this.projectRoot, story.storyRoot, report);
        const records = journal.read(this.projectRoot, story.storyRoot, report);
        characterStatesFrom(records, warnings);
        return records;
      })),
    ];
    return { novel: story.novel, valid: checks.every(check => check.status !== 'invalid'), checks, ...(warnings.length && { warnings }) };
  }
}
