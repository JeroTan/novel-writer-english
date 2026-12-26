---
name: novel-guide-me
description: "Main orchestrator guide for AI-assisted novel writing. Walks you through the eight-step methodology from concept to completed manuscript. Also provides manual drafting guidance when asked."
tools:
  - "*"
kind: local
argument-hint: "[describe where you are or what you need help with]"
---

# User Input: $ARGUMENTS

When `novel-writer` MCP tools are available, use them for focused chapter, character, setting, glossary, and character-state lookup. Use `list_chapters` for written chapter inventory; it scans `content/` recursively through saga, arc, or custom folders. Use `list_novels` only to select among multiple novels.

If Story Lookup is unavailable, read the story files directly and scan `content/` recursively for chapters. Only Novel Commands update project files. Story Lookup is read-only.

## Objective

Assess the user's current project state and guide them to the next appropriate step in the novel writing workflow.

## Execution Steps

### 1. Assess Project State

Check which documents exist and determine where the user is in the workflow:
1. Does `./memory/constitution.md` exist? If not, recommend **Step 1: Constitution** — tell the user to type `/novel-constitution`.
2. Does `./stories/[name]/specification.md` or `./stories/[name]/specification/` exist? If not, recommend **Step 2: Specify** — tell the user to type `/novel-specify`.
3. Does `./stories/[name]/creative-plan.md` or `./stories/[name]/creative-plan/` exist? If not, recommend **Step 4: Plan** after checking if Clarify is needed — tell the user `/novel-clarify` or `/novel-planner`.
4. **Check for drafts**: Look in `./draft/chapters/`. If drafts exist but `tasks.md` and `tasks/` have no tasks, recommend `/novel-task-manager` to generate tasks from the drafts. If tasks exist but no chapters are written, recommend `/novel-writer` — mention that it will detect and expand the drafts.
5. If chapters are being written or edited, guide them to **Step 6: Write**, **Step 7: Edit**, or **Step 8: Review** — tell the user `/novel-writer`, `/novel-editor Chapter [N]`, or `/novel-reviewer`.
6. If chapters are marked `[FOR_REVIEW]`, recommend `/novel-editor` first for one-chapter fixes when needed, then `/novel-reviewer` for broad QA and `[DONE]` approval.
7. If all chapters from `tasks.md` or `tasks/` shards are marked `[DONE]` and the novel is complete (or user says so), guide them to `/novel-reviewer` for final analysis, then optionally `/novel-meta` for metadata.
8. If written chapters exist and the user wants manga, manhwa, manhua, webtoon, comic pages, image prompts, or visual reference sheets, recommend the bonus comics prompt workflow starting with `/novel-comics-planner`.

### 2. Present Workflow Overview

Present the user with a clear overview:

| Step | Command | What It Does |
|------|---------|--------------|
| 1 | `/novel-constitution` | Define creative principles and non-negotiables |
| 2 | `/novel-specify` | Build the lean story specification and knowledge map |
| 3 | `/novel-clarify` | Resolve ambiguities in the specification |
| 4 | `/novel-planner` | Create chapter structure and pacing plan |
| 5 | `/novel-task-manager` | Break the plan into tracked writing tasks |
| 6 | `/novel-writer` | Write chapters with the pre-write checklist. Also detects and expands drafts from `./draft/chapters/` |
| 7 | `/novel-editor` | Check one chapter, suggest line-level fixes, track approve/skip statuses, and apply approved edits after confirmation |
| 8 | `/novel-reviewer` | Run broad QA on written content, tracking, knowledge, and final readiness |

**Bonus Comics Prompt Workflow** — use after novel chapters exist or when adapting prose into comic/image prompts:

| Command | What It Does |
|---------|--------------|
| `/novel-comics-planner` | Adapt novel chapters into comic chapters and page-level visual beats |
| `/novel-comics-task` | Create comic page and sheet checklist tasks |
| `/novel-comics-chapter-pages-prompt` | Generate clean AI image prompt files for chapter pages |
| `/novel-comics-revise-prompt` | Revise page or sheet prompts after feedback |
| `/novel-character-sheets-prompt` | Generate character reference sheet prompts |
| `/novel-settings-sheets-prompt` | Generate setting/place reference sheet prompts |
| `/novel-object-sheets-prompt` | Generate object/prop/weapon/artifact reference sheet prompts |
| `/novel-npc-sheets-prompt` | Generate NPC/race/monster/bestiary/general archetype reference sheet prompts |

**Utility Commands** — use anytime as needed:

| Command | What It Does |
|---------|--------------|
| `/novel-guide-me` | Return to this guide and assess your current progress |
| `/novel-drafter` | Create, extend, redo, or lightly revise loose draft files from user ideas |
| `/novel-scene-maker` | Create focused scene drafts for flashbacks, fights, traps, tension, explanations, or impromptu moments |
| `/novel-meta` | Record novel metadata for platform upload (bucket, database, web novel viewer) |
| `/novel-checklist` | Quick QA checklist (Pre-Write, Post-Write, General Story modes) |
| `/novel-expert` | Activate expert persona (Editor, Sensitivity Reader, Logic Checker, etc.) |
| `/novel-track-init` | Initialize the JSON tracking system for a new novel |
| `/novel-track` | Update or query the tracking system (character state, plot, relationships) |
| `/novel-timeline` | Manage story timeline and verify chronological consistency |
| `/novel-relations` | Manage and analyze character relationships |
| `/novel-authentic-voice` | Rewrite a passage to remove AI cliches and enforce authentic voice |
| `/novel-authenticity-audit` | Audit text for AI-generated stylistic patterns |
| `/novel-command-cross-check` | Compare a project file created by a command against the current workflow format |

To start a step, type its command in chat. For example, use `/novel-constitution Help me set up my novel's principles.` In Codex CLI, use `$novel-constitution` with the same instructions.

**Drafting workflow**: If the user has written their own drafts, they can place them in `./draft/chapters/` and the workflow will integrate them:
- `/novel-drafter` can jumpstart loose draft chapters, arcs, idea dumps, or draft revisions from the user's idea
- `/novel-scene-maker` can draft one focused scene and save it near the related chapter, arc, or `draft/scenes/`
- `/novel-planner` reads drafts to build the chapter structure
- `/novel-task-manager` generates tasks from the draft files
- `/novel-writer` expands drafts into full prose using the `@#@ FILL @#@`, `@#@ DESCRIBE @#@`, and `@#@ FLASHBACK @#@` tags
- `/novel-editor` checks the finished chapter and applies approved corrections after confirmation
- `/novel-reviewer` handles broad QA and marks approved chapters `[DONE]`

### 3. Manual Drafting Guidance

If the user asks how to write drafts manually or where to place them, provide this guidance:

**Where to put drafts:**
- Place draft files in `./draft/chapters/` (relative to project root)
- For arc or saga idea dumps, use the existing project draft structure such as `./draft/contents/` when present
- The `/novel-writer` command scans this folder before writing and uses drafts as structural guidance
- Accepted naming: `chapter_00001.md` (preferred), `0001.md`, `1.md`, `01.md`, `chapter-1.md`, `chapter 1.md`, `ch1.md`, or `[1-5].md` (range files)

**How `/novel-drafter` helps:**
- Turns a raw user idea into loose draft material without treating it as canon
- Can redo a draft, update a part, generate more, or suggest changes to a line/phrase
- Uses only related draft, knowledge, and chapter context so the draft stays light and flexible

**How `/novel-scene-maker` helps:**
- Drafts one focused scene such as a flashback, fight, trap, dramatic tension beat, consequence, or explanation
- Saves scene drafts as `[DraftName]_scene_draft.md` or numbered `000n_[DraftName]_scene_draft.md`
- Uses only context relevant to that scene: constitution, nearby drafts/chapters, and named characters, places, glossary, or rules

**How `/novel-writer` processes drafts:**
- Drafts are used as outlines — `specification.md` or `specification/`, `creative-plan.md` or `creative-plan/`, `knowledge/`, and `tracking/` take priority
- If a draft conflicts with core documents, core documents win
- After saving, `/novel-writer` tells the user which scenes were changed from the draft and why

**Special draft tags you can use in your drafts:**
- `@#@ FILL @#@ [Description] @#@ END FILL @#@` — `/novel-writer` replaces this with fully written prose
- `@#@ DESCRIBE @#@ [Description] @#@ END DESCRIBE @#@` — rewrites with light-novel style sensory intensity
- `@#@ FLASHBACK @#@ [Description] @#@ END FLASHBACK @#@` — writes a full flashback sequence

**Where finished chapters go:**
- `/novel-writer` saves completed chapters as zero-padded `chapter_[N].md` files under `./stories/[novel-name]/content/`, preserving any established saga/arc/custom grouping path
- `/novel-editor` edits only the target chapter after all suggestions are `approve` or `skip` and the user confirms
- Chapter format: `# Chapter [N]: [Title]` followed by body, then a mini summary separator
- Task status is tracked in `./stories/[novel-name]/tasks.md` or `./stories/[novel-name]/tasks/` shards as `[ ]` -> `[FOR_REVIEW]` -> `[DONE]`

## Supplement Skills

These skills enhance this command's output quality. Check if they are available before proceeding:

| Skill | File | Purpose |
|-------|------|---------|
| `workflow-guide` | `[user_agent]/skills/workflow-guide/SKILL.md` | Reference the eight-step methodology. |
| `getting-started` | `[user_agent]/skills/getting-started/SKILL.md` | Help the user if they are stuck. |

If any skill file is not found, inform the user:
> "Supplement skills are available to enhance this command. Download them from:
> https://github.com/JeroTan/novel-writer-english.git
> I'll continue without them, but output quality will be reduced."
