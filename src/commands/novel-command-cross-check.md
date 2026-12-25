---
name: novel-command-cross-check
description: "Cross-check a project file created by a workflow command against the current command instructions and suggest revisions when the file format is stale."
tools:
  - "*"
kind: local
argument-hint: "[command name, e.g. novel-planner | novel-writer | novel-meta]"
---

# User Input: $ARGUMENTS

## Objective

Check whether an existing project file created by a workflow command still follows the current command instructions. Use this when the package workflow has changed and the user's novel files may need format updates.

## Execution Steps

### 1. Choose Command And Target

Ask which command to cross-check if `$ARGUMENTS` does not name one.

Accept command names with or without a leading slash or dollar sign:
- `novel-planner`
- `/novel-planner`
- `novel-writer chapter 3`
- `novel-comics-planner`
- `novel-scene-maker`
- `/novel-character-sheets-prompt`
- `/novel-meta`

Normalize the command name by removing any leading slash or dollar sign.

If multiple novels exist under `./stories/`, ask which novel to use.

If the command creates or updates multiple files, ask which file or range to check unless the user already specified it.

### 2. Identify Current Expected Format

Use the current workflow instruction for the named command as the source of truth.

If running from the package repository, you may read:
- `src/commands/[command].md`

When the command uses templates, also read the relevant template:
- `[user_agent]/templates/**`
- `src/templates/**` if running from the package repository

If the package repository is not available, infer the expected format from the active command or skill instruction already available in the user's assistant environment.

### 3. Find Project Files Created By That Command

Use this target map:

- `/novel-constitution` -> `./memory/constitution.md`
- `/novel-specify` -> `./stories/[novel-name]/specification.md`, optional `./stories/[novel-name]/specification/`, and `./stories/[novel-name]/knowledge/`
- `/novel-clarify` -> `./stories/[novel-name]/specification.md`, optional `./stories/[novel-name]/specification/`, and any updated files in `./stories/[novel-name]/knowledge/`
- `/novel-planner` -> `./stories/[novel-name]/creative-plan.md`, optional `./stories/[novel-name]/creative-plan/`, and `./stories/[novel-name]/tracking/`
- `/novel-task-manager` -> `./stories/[novel-name]/tasks.md` and optional `./stories/[novel-name]/tasks/`
- `/novel-writer` -> selected chapter file(s) found recursively in `./stories/[novel-name]/content/`
- `/novel-editor` -> selected chapter file(s) found recursively in `./stories/[novel-name]/content/`
- `/novel-reviewer` -> `./stories/[novel-name]/tasks.md`, optional `./stories/[novel-name]/tasks/`, `./stories/[novel-name]/knowledge/`, `./stories/[novel-name]/tracking/`, and reviewed chapter files when relevant
- `/novel-drafter` -> selected draft file(s) under `./draft/`, `./draft/chapters/`, `./draft/contents/`, or the user-defined draft output path
- `/novel-scene-maker` -> selected scene draft file(s) under `./draft/`, related chapter/arc draft folders, `./draft/scenes/`, or the user-defined draft output path
- `/novel-meta` -> `./stories/[novel-name]/meta.json`
- `/novel-track-init` and `/novel-track` -> files in `./stories/[novel-name]/tracking/`
- `/novel-timeline` -> `./stories/[novel-name]/tracking/timeline.json`
- `/novel-relations` -> `./stories/[novel-name]/tracking/relationships.json`
- `/novel-comics-planner` -> `./stories/[novel-name]/comics-plan.md`
- `/novel-comics-task` -> `./stories/[novel-name]/comics-task.md`
- `/novel-comics-chapter-pages-prompt` -> selected page prompt file(s) in `./stories/[novel-name]/comic/`
- `/novel-comics-revise-prompt` -> selected revised prompt file(s) in `./stories/[novel-name]/comic/` or `./stories/[novel-name]/sheets/`
- `/novel-character-sheets-prompt` -> selected file(s) in `./stories/[novel-name]/sheets/characters/`
- `/novel-settings-sheets-prompt` -> selected file(s) in `./stories/[novel-name]/sheets/place/`
- `/novel-object-sheets-prompt` -> selected file(s) in `./stories/[novel-name]/sheets/object/`
- `/novel-npc-sheets-prompt` -> selected file(s) in `./stories/[novel-name]/sheets/npc/`

For utilities that do not create a persistent file by default, explain that there is no standard project file to cross-check and ask the user for a specific file if needed.

### 4. Compare File Format

Compare the project file against the current command's required output shape:
- Required headings and section order
- Required metadata fields
- Required status markers, pacing tags, tables, or lists
- Required JSON keys and nesting
- File naming conventions
- Required side-effect files, such as `knowledge/` or `tracking/`
- Newer workflow additions that older files may miss
- Anti-God-File split mode for `specification/`, `creative-plan/`, or `tasks/` when any active file would exceed about 500 lines

Do not treat story-specific content differences as stale format. Only flag content when it conflicts with the command's structural requirements or required workflow state.

For `/novel-specify`, specifically check whether `specification.md` uses the current lean format:
- Contains Definition, Logline, Core Premise, Core Purpose, Story Promise, Core Cast Snapshot, World Snapshot, Knowledge Map, and Open Clarifications when needed
- Keeps character, world, location, faction, magic/technology, glossary, strategic reversal, and voice details brief in the specification
- Uses the Knowledge Map to point to `./knowledge/character-profiles.md`, `./knowledge/character-voices.md`, `./knowledge/locations.md`, `./knowledge/world-setting.md`, `./knowledge/glossary.md`, and `./knowledge/strategic-reversals.md`
- Does not use an old "Full Specification" section as the home for all detailed canon
- Has `./stories/[novel-name]/knowledge/` with `character-profiles.md`, `character-voices.md`, `locations.md`, `world-setting.md`, `glossary.md`, and `strategic-reversals.md`
- `character-voices.md` includes Banter Role, Exposition Role, Humor Style, Pressure Response, and Status Behavior fields
- `character-profiles.md` keeps exact `# Character Profiles`, unique `## Character Name` entries, and `- **Role**: value` for every real character
- `locations.md` keeps exact `# Location Database`, unique `## Location Name` entries, and Type and Significance fields for every real setting
- `glossary.md` keeps exact `# Glossary`, level-2 categories, level-3 term entries, and a Definition, Meaning, Description, or Full Name field per term
- MCP-readable field lines use `- **Field**: value`; rich detail remains inside the matching heading section rather than replacing canonical headings with tables
- Important names still marked `[TBD]`, `[TENTATIVE]`, unnamed, or generic are documented as unresolved rather than silently invented
- If `specification.md` is over about 500 lines or split mode exists, `specification.md` is only a short index, `specification/_main.md` exists, shards are listed in read order, and no shard is becoming a new god file

For `/novel-planner`, specifically check whether `creative-plan.md` uses the current format:
- Definition, created date, updated date, current saga/arc position, and planning mode
- Nested `Saga -> Arc -> Chapters` hierarchy, or `Arc -> Chapters` when there is no saga
- Structural Approach
- Pacing & Tension as compact bullets that list chapter(s)
- Any required section or field may use `[N/A] — [brief reason]` if truly not applicable
- Strategic Reversal / Contest Design as a concise arc section, using `[N/A] — [brief reason]` when not applicable
- Foreshadowing Plan
- Character Arc Mapping
- Chapter headings nested under the active arc with pacing tag
- Chapter Summary, Flow, and Continuity Notes
- Unnamed important arcs, factions, places, systems, abilities, artifacts, and concepts use `[TBD]` or `[TENTATIVE]`, or include name options when the user asked for naming help
- Batch plan sections with Adds To and Definition
- If `creative-plan.md` is over about 500 lines or split mode exists, `creative-plan.md` is only a short index, `creative-plan/_main.md` exists, saga/arc/batch/chapter shards are listed in read order, and no shard is becoming a new god file

For `/novel-task-manager`, specifically check whether `tasks.md` uses the current format:
- Header has total chapters planned, chapters written, and last updated
- No estimated total words, per-chapter word estimates, or effort estimates
- Tasks preserve the planner's `Saga -> Arc -> Chapter` order, or `Arc -> Chapter` when there is no saga
- Chapter tasks are one-line task-management entries: `- [ ] **Chapter [N]: [Title]** — brief chapter explanation`
- Chapter tasks do not duplicate planner Summary, Flow, Pacing & Tension, Foreshadowing, Character Arc Mapping, or Continuity Notes
- Batch sections include `Adds To`
- Status markers are `[ ]`, `[FOR_REVIEW]`, and `[DONE]`
- Contains `## Review & Editing Log`, initially `No editor/reviewer entries yet.` or populated by `/novel-editor` and `/novel-reviewer`
- Does not create separate character profile, worldbuilding, review, or editing task items
- If `tasks.md` is over about 500 lines or split mode exists, `tasks.md` is only a short dashboard, `tasks/_main.md` exists, task shards are listed in read order, review/editing history can live in `tasks/review-editing-log.md`, and no shard is becoming a new god file

For `/novel-track-init` and `/novel-track`, specifically check whether tracking JSON uses the current installed templates:
- Every tracking file parses as valid JSON and keeps canonical top-level keys
- `character-state.json` has `"schemaVersion": "1.0"`, string `novel` and `lastUpdated`, object `protagonist` with string `name` and object `currentStatus`, and object `supportingCharacters`
- Character data is added inside canonical structures instead of renaming required keys

For `/novel-meta`, specifically check whether `meta.json` uses the current format:
- Required keys exist: `title`, `author`, `description`, `status`, `genre`, `tags`, `work-type`, `language`, `publishedAt`, and `updatedAt`
- `status` is one of `ongoing`, `completed`, or `hiatus`
- `genre`, `tags`, and `work-type` are arrays even when they contain one value
- `genre` values use the allowed display spelling: `Action`, `Adventure`, `Comedy`, `Contemporary`, `Drama`, `Fantasy`, `Historical`, `Horror`, `Mystery`, `Psychological`, `Romance`, `Satire`, `Sci-fi`, `Short Story`, `Thriller`, `Tragedy`
- `work-type` values use the allowed display spelling: `Original Ideas`, `Original Work`, `Doujin`, `AI Assisted`, `AI-generated`
- `tags` values use the allowed Royal Road-style display spelling from `/novel-meta`
- Dates use `YYYY-MM-DD`

For `/novel-comics-planner`, specifically check whether `comics-plan.md` uses the current format:
- Header has Definition, Created, Updated, Comic Format, Source Chapters, and Layout Guidance Source
- Contains Adaptation Principles
- Comic chapters identify Source, Adaptation Decision, Target Pages, Visual Promise, Continuity Spine, and Required Sheets
- Each page has Purpose, Content, Continuity In, Panels / Scroll Beats, Dialogue Layer, Bubble Rhythm / Placement, Transition Indicator, Continuity Out, Layout Notes, and References
- Source novel chapters are visible for every comic chapter/page
- Continuous pages inherit previous page state: location, time, character positions, clothing/injury state, props, lighting, mood, and unresolved action/dialogue
- Discontinuous pages include a visible transition indicator, such as "Next day," "Few years later," "Elsewhere," "Meanwhile," a location caption, or an establishing beat
- Dialogue Layer shows speaker lines, captions/thoughts, subtext, and line purpose; sparse source prose may add faithful comic-native dialogue without new canon facts
- Bubble Rhythm / Placement uses scene staging to show missed, whispered, interrupted, or off-panel lines without explicit meta-notes about who hears what

For `/novel-comics-task`, specifically check whether `comics-task.md` uses the current format:
- Header has Created, Updated, and Source Plan
- Uses chapter sections with page checklist entries
- Each page task has a compact Continuity note: opening state, continues from Page N, transition label, or handoff
- Page status markers are `[ ]`, `[PROMPTED]`, `[REVISED]`, and `[DONE]`
- Contains Sheet Tasks and Revision Log

For `/novel-comics-chapter-pages-prompt`, specifically check whether page prompt files use the current format:
- Frontmatter includes novel, comic_chapter, page, source_chapters, created, updated, and prompt_type
- Headline follows `# Chapter [N] Page [N] — [Prompt Headline]`
- Body is clean prompt text, not a table
- Prompt includes sheet references, page/panel or scroll beats, dialogue/caption text, bubble rhythm and placement, scene staging for missed/whispered/interrupted lines, camera/framing, mood, continuity in/out, and transition indicator only when needed
- Prompt matches previous page Continuity Out and next page Continuity In when those exist
- Prompt adds or recommends a bridging page when compression would break scene flow
- Prompt uses dialogue unless deliberate silence is stronger and explained
- Prompt does not use blank/tiny/muffled/indistinct bubbles for important dialogue unless the words are intentionally hidden for mystery or background texture
- Prompt does not include explicit meta-notes such as "Reader sees/hears," "Heard by," or "Not heard by"

For sheet prompt utilities, specifically check whether files use the current format:
- Frontmatter includes novel, sheet_type, subject, created, updated, and prompt_type
- One headline identifies sheet type and subject
- Body is clean prompt text, not a table
- Character sheets include labeled front/side/back views, expressions, and detail callouts
- Setting sheets include key angles, landmarks, scale, lighting, mood, materials, and continuity notes
- Object sheets include multiple views, functional details, materials, scale, variants, and continuity notes
- NPC/general sheets include front/side/back views, variants, anatomy/silhouette, outfit/equipment, behavior, palette, and continuity notes

### 5. Output Report

Output:

```markdown
# Command Output Cross-Check: /[command]

| File | Status | Notes |
|------|--------|-------|
| [path] | current | Matches current command format |
| [path] | revise | Missing chapter Flow and compact pacing list |

## Recommended Revisions

1. [Concrete format update]
2. [Concrete format update]
```

Status values:
- `current` — no meaningful format update needed
- `revise` — file exists but uses an older or incomplete workflow format
- `missing` — expected file or side-effect file not found

### 6. Revision Guidance

If a file is stale, suggest revising it before continuing that workflow command.

Do not overwrite automatically unless the user explicitly asks.

If the user asks to revise:
- Preserve the user's story facts, prose, decisions, and custom notes.
- Knowledge files are the canonical rich-detail store. When updating format, preserve existing detail and only restructure, relabel, or add missing fields.
- Only restructure, relabel, or add missing required sections.
- Mark unknown values as `[TBD]`, `[TENTATIVE]`, or `[Needs User Input]`.
- For JSON files, preserve existing IDs and values unless a key is required by the current template.
