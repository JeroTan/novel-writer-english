# Version History

> **Format Note**: This file is additive only. New versions are appended below existing content. Existing entries are never modified or removed.

---

## v1.0.0 — 2026-04-04

**Initial Release — English Translation & Re-Architecture**

Translated and re-architected the original Chinese [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) by wordflowlab into a platform-agnostic English system.

### Added

**Core System**
- Seven-step methodology: Constitution → Specify → Clarify → Plan → Tasks → Write → Analyze
- Root `SKILL.md` with full methodology reference, companion sub-skill tables, markers reference, and project size guidelines
- `metadata.json` with project metadata
- `README.md` with platform setup guides, Quick Start (Skills / Agents / Commands), comparison table

**8 VS Code Agents** (`agents/*.agent.md`)
- `novel-writer.agent.md` — main orchestrator with handoffs to all 7 step agents
- `constitution.agent.md` — Step 1: creative principles
- `specify.agent.md` — Step 2: story specification (logline → full spec)
- `clarify.agent.md` — Step 3: resolve ambiguities
- `planner.agent.md` — Step 4: chapter structure and pacing
- `task-manager.agent.md` — Step 5: task breakdown with markers
- `writer.agent.md` — Step 6: chapter writing with 9-item pre-write checklist
- `reviewer.agent.md` — Step 7: quality analysis (framework + content)

**8 Gemini CLI Agents** (`.gemini/agents/*.md`)
- Mirrored all 8 VS Code agents in Gemini CLI-compatible format
- Slug names, `tools: ["*"]`, `kind: local`, no `handoffs` (uses `@agent-name` text prompts instead)

**13 Copy-Paste Commands** (`commands/*.md`)
- `constitution.md`, `specify.md`, `clarify.md`, `plan.md`, `tasks.md`, `write.md`, `analyze.md`
- `checklist.md`, `expert.md`, `track-init.md`, `track.md`, `timeline.md`, `relations.md`

**15 Gemini CLI Commands** (`.gemini/commands/novel/*.toml`)
- Mirrored all 13 copy-paste commands in TOML format
- Added `authentic-voice.toml` and `authenticity-audit.toml` from plugin

**16 Sub-Skills** (`skills/**/SKILL.md`)
- Quality Assurance (8): `pre-write-checklist`, `consistency-checker`, `forgotten-elements`, `style-detector`, `setting-detector`, `requirement-detector`, `getting-started`, `workflow-guide`
- Genre Knowledge (6): `fantasy`, `romance`, `thriller`, `horror`, `mystery`, `scifi`
- Writing Techniques (2): `dialogue-techniques`, `scene-structure`

**Plugin** (`plugins/authentic-voice/`)
- `commands/authentic-voice.md` — rewrite passages to remove AI clichés
- `commands/authenticity-audit.md` — audit text for AI-generated patterns
- `experts/authentic-editor.md` — ruthless literary editor persona
- `config.yaml` and `README.md`

**Knowledge Base** (`knowledge-base/`)
- Genres (9): fantasy, historical, horror, mystery, revenge, romance, scifi, thriller, wuxia
- Styles (5): conversational, literary, minimal, ornate, web-serial
- Requirements (6): authentic-voice, fast-paced, romance-angst, romance-sweet, serious-literature, strong-emotion

**Templates** (`templates/`)
- Tracking templates: character-state, plot-tracker, relationships, timeline, validation-rules
- Knowledge and memory templates

**Documentation** (`docs/`)
- Platform setup guides: vscode-copilot, cursor, windsurf, claude-code, gemini-cli, generic-ai
- Commands guide, getting started, project structure, skills guide

**Scripts** (`scripts/`)
- Bash and PowerShell helper scripts

**Other**
- `ATTRIBUTION.md` — credits to original wordflowlab project
- `CHANGELOG.md` — formal changelog
- `LICENSE` — MIT

---

## v2.0.0 — 2026-04-11 (old numbering before the npm package)

**Reader Feedback Overhaul — Emotional Depth, Character Psychology, Pacing Control & Forced Skill Usage**

Based on feedback from a personal reader who tested AI-generated novel chapters, identified and fixed 4 critical quality problems in the output. Also restructured agent architecture to force mandatory skill usage instead of passive skill checking.

### Reader Feedback — The 4 Problems

1. **Excessive Sentence Fragments** — AI generated too many dramatic two-word fragments ("He ran. Fast. Through the darkness.") instead of varied sentence structure with compound sentences and semicolons.
2. **Emotionally Shallow / Third-Person Detachment** — Scenes read as action reports with no internal emotional reactions, no sensory-emotional responses, no character interiority.
3. **Manhwa Pacing (No Breather Scenes)** — Every chapter was high-tension action with no quiet reflection or processing scenes. No pacing variety.
4. **Shallow Character Psychology** — Characters had goals and conflicts but no psychological depth — no Wound/Ghost, no origin of motivation, no internal contradictions.

### Added

**3 New Sub-Skills** (`skills/writing-techniques/`)
- `character-depth/SKILL.md` — Requires Wound/Ghost, psychological backstory, origin of motivation, internal contradictions, defense mechanisms, vulnerability triggers for every major character
- `emotional-interiority/SKILL.md` — Enforces internal reactions at key moments, sensory-emotional responses, flags report-style narration, shows internal conflict, avoids naming emotions directly
- `pacing-rhythm/SKILL.md` — Defines 4 pacing archetypes (Relentless Action, Balanced, Literary Slow-Burn, Rollercoaster), sentence-level pacing rules, chapter pacing tags (`[Action]`, `[Reflection]`, `[Transition]`, `[Climax]`, `[Breather]`, `[Setup]`), fragment overuse detection (flags 3+ consecutive fragments), tension tracking across chapters

### Changed

**Architecture: Forced Skill Usage in All Agents**

Replaced passive "Before Starting: Skill Check" sections in all 16 agents (8 VS Code + 8 Gemini CLI) with mandatory "Required Skills" tables. Agents now MUST read and follow specific skill files, not just check if they exist.

| Agent | Required Skills |
|-------|----------------|
| `novel-writer` | `workflow-guide`, `getting-started` |
| `constitution` | `pacing-rhythm` (ask pacing preference), `character-depth` (ask psychology approach) |
| `specify` | `character-depth` (require Wound/Ghost per character), `setting-detector` |
| `clarify` | `character-depth` (flag missing backstory), `requirement-detector` |
| `planner` | `pacing-rhythm` (assign chapter pacing tags), `scene-structure` |
| `task-manager` | `pacing-rhythm` (tag tasks with pacing type) |
| `writer` | `pre-write-checklist`, `emotional-interiority`, `dialogue-techniques`, `pacing-rhythm`, `character-depth` |
| `reviewer` | `consistency-checker`, `forgotten-elements`, `emotional-interiority`, `pacing-rhythm` |

**Pre-Write Checklist Expanded: 9 → 12 Items**
- Item 10: **Emotional Goals** — what emotional state the reader should reach by chapter end
- Item 11: **Pacing Type** — verify chapter's pacing tag from the plan
- Item 12: **Internal Reactions** — plan at least 2-3 moments of character interiority

**Constitution Step (Step 1) Now Captures:**
- **Pacing Preference** — user chooses: Relentless Action, Balanced (2:1), Literary Slow-Burn, Rollercoaster, or Custom (saved as `## Chapter 4: Pacing Strategy`)
- **Character Psychology Depth** — user chooses: Surface, Standard, or Deep (saved as `## Chapter 5: Character Depth`)

**Specify Step (Step 2) Now Requires:**
- Wound/Ghost for each major character
- Origin of Motivation (WHY, not just WHAT)
- Internal Contradiction (belief vs. truth)

**Plan Step (Step 4) Now Assigns:**
- Pacing tag to every chapter based on constitution's pacing strategy
- Balanced pacing enforces 1 reflection per 2-3 action chapters
- Relentless Action still recommended at least one cooldown per arc

**Tasks Step (Step 5) Now Tags:**
- Each task with pacing type from the plan
- Character-heavy scenes note which characters' depth to showcase

**Write Step (Step 6) Drafting Rules Added:**
- "Vary sentence length. Avoid 3+ consecutive sentence fragments."
- "After every significant event, include the POV character's internal reaction."
- "Show emotions through physical sensations and behavior, not by naming them directly."

**Analyze Step (Step 7) New Checks:**
- Fragment Check: 3+ consecutive sentence fragments
- Report-Style Check: 3+ consecutive "Subject did X" with no interior reaction
- Emotional Depth Check: POV character must have 2+ internal reactions per chapter
- Pacing Compliance: chapter tone must match assigned pacing tag

**Enhanced Existing Skills:**
- `pre-write-checklist` — added Emotional Goals, Pacing Type Verification, Character Interiority Reminder
- `consistency-checker` — added Sentence Fragment Overuse, Report-Style Narration, and Emotional Flatness detection
- `scene-structure` — Sequel/Reaction phase now explicitly requires internal emotional processing; added note about depth living in the Sequel

**Root `SKILL.md` Updated:**
- Step details updated with v2 notes (pacing preference, Wound/Ghost, pacing tags, 12-item checklist)
- Companion Sub-Skills table: added `character-depth`, `emotional-interiority`, `pacing-rhythm`
- Sub-Skill Locations table: added all 3 new writing techniques skills

**README.md Updated:**
- Available Skills table: added 3 new skills
- All references to "9-item pre-write checklist" changed to "12-item"
- Seven-Step Methodology description updated

**URL Fix:**
- All instances of `novel-writer-workflow-guide-english` replaced with `novel-writer-english` across the entire project (metadata.json, README.md, all agents, all install commands)

---

## v3.0.0 — 2026-04-11 (old numbering before the npm package)

**Workflow Depth Upgrade — Templates, Knowledge Scaffolding, Tracking, Draft Processing & Novel Metadata**

Version 3 adds structural depth to every step of the workflow. Agents now use proper templates, scaffold knowledge and tracking folders automatically, support draft-based writing with special processing tags, and record final novel metadata.

### Added

**New Step 8: Meta Agent**
- `agents/meta.agent.md` — collects and saves `stories/[novel-name]/meta.json`
- `.gemini/agents/meta.md` — Gemini CLI equivalent
- `commands/meta.md` and `.gemini/commands/novel/meta.toml`
- Saves: title, author, description, status, genre, tags, language, publishedAt, updatedAt

**Draft System in Writer**
- Writer now detects draft files in `draft/chapters/` (accepts varied naming conventions)
- Core documents (spec, clarify, plan, knowledge) take priority over draft content
- Three special inline tags for draft processing:
  - `@#@ FILL @#@` — generate missing prose/scenes
  - `@#@ DESCRIBE @#@` — enhance descriptions with light-novel sensory intensity
  - `@#@ FLASHBACK @#@` — generate flashbacks reading all available context
- Deviation Note appended to each chapter explaining differences from the draft

**Write Mode Selection**
- Users now choose a write mode each session: One by One / Batch (N chapters) / All at Once

**Knowledge Scaffolding**
- Specify now creates `stories/[novel-name]/knowledge/` from templates after saving the specification
- Files created: `characters.md`, `character-voices.md`, `locations.md`, `world-setting.md`
- Pre-filled from specification; suggestions offered for unfilled fields

**Tracking Initialization**
- Plan now initializes `stories/[novel-name]/tracking/` from templates after saving the creative plan
- Files created: `character-state.json`, `plot-tracker.json`, `relationships.json`, `timeline.json`, `validation-rules.json`
- Populated with known protagonist, plot state, and validation rules from spec and knowledge

### Changed

**Constitution**: Now uses `templates/memory/constitution.md` as document scaffold.

**Clarify**: Now reads `stories/[novel-name]/knowledge/` as part of analysis. Alerts user if knowledge folder is missing.

**Tasks**: Output format changed to markdown checkbox checklist (`- [ ]`).

**Writer — Pre-Write Checklist**: Item 5 now reads `knowledge/characters.md` and `knowledge/character-voices.md`. Item 6 reads `knowledge/locations.md` and `knowledge/world-setting.md`. Old standalone "Check Setting" item removed (now merged into items 5–6).

**Writer — Chapter Format**: Every chapter now follows: `# Chapter [N]: [Title]` → body → `---` → `*mini summary*`. Saved as `chapter_00001.md` (zero-padded 5-digit numbering).

**Writer — Tracking Updates**: After each chapter, updates all 4 relevant tracking JSON files and marks the task complete in `tasks.md`.

**Analyze (Reviewer)**: Now performs a full cross-document review — reads constitution, specification, plan, all knowledge files, all tracking files, all chapters, and task completion status before generating a report. Adds a novel completion status section to the report.

**`novel-writer` Orchestrator**: Added Step 8 handoff. Detects completion (all tasks checked) and guides user to Steps 7 → 8.

**Root `SKILL.md`**: Updated project file structure diagram, step details for Steps 2–6 + new Step 8, seven-step → eight-step.

**README.md**: Updated to eight-step methodology, new agent in table, new feature bullets.

---

## vNext — 2026-05-31

**Editor Workflow Insertion — Chapter Edits Between Writer and Reviewer**

### Added

- New `/editor` command as Step 7 for one-chapter revision.
- Reference checklist with default project files, nested tracking file selection, typed chapter references, optional writing-technique skills, optional genre skills, and optional consistency checker.
- Persistent suggestion table with `approve`, `skip`, and `for_discussion` statuses.
- Approved edits apply only after every row is resolved and the user confirms.
- New `punctuation-emotional-effect` skill under `src/skills/writing-techniques/`.
- Codex installer now converts every command in `src/commands/` into `.agents/skills/commands/[command-name]/SKILL.md`.
- New `/utility-command-cross-check` command checks project files created by workflow commands against the current command format and suggests stale-file revisions.

### Changed

- Current core workflow is now: Constitution -> Specify -> Clarify -> Plan -> Tasks -> Write -> Edit -> Review.
- `/reviewer` is now Step 8 and focuses on broad project QA, cross-chapter consistency, tracking accuracy, knowledge updates, and final readiness.
- README, root skill reference, workflow-guide skill, guide command, writer handoff, planner handoff, metadata, and agent skill mapping updated for the new flow.
- `/writer` now references the punctuation skill instead of carrying the full punctuation rules inline.
- `/reviewer` now includes punctuation-for-emotional-effect as a review checklist item.
- `/planner` creative-plan output now includes definition, created/updated dates, current saga/arc position, nested saga -> arc -> chapter hierarchy, structural approach, pacing/tension notes mapped to chapter numbers, foreshadowing, character arc mapping, chapter flow, continuity notes, and `[N/A]` markers for any truly non-applicable section or field.
- `/task-manager` output now mirrors the planner's saga -> arc -> chapter hierarchy with simple one-line chapter tasks, no longer repeats planner details or word estimates, and includes a Review & Editing Log for `/editor` and `/reviewer` entries.
- `/writer` now treats the matching `creative-plan.md` chapter section as the main writing brief, using drafts as compatible source material instead of replacing planner intent.
- `/specify` now keeps `specification.md` as a lean core-purpose document with a Knowledge Map, while detailed character, voice, location, world, and glossary data live in `stories/[novel-name]/knowledge/`.
- Added `strategic-reversal` writing technique skill and `strategic-reversals.md` knowledge template for contest systems, character strategy profiles, hidden levers, fairness seeds, clever wins, and reversal consequences.
- `/planner`, `/writer`, `/editor`, and `/reviewer` can now use strategic reversal guidance when relevant; planner marks the arc section `[N/A]` when not applicable.
- Added `comedic-banter-rhythm` writing technique skill for witty banter, comedic escalation, argument-driven exposition, straight-man/chaos-speaker dynamics, and humor under pressure.
- Expanded `dialogue-techniques` and `character-voices.md` with banter roles, exposition roles, humor style, pressure response, status behavior, affection through friction, and status-flip dialogue checks.
- Added `namecraft` writing technique skill with research links and a naming brief for genre, sector, faction, humor, symbolism, personification, materialization, and sound-family fit.
- `/specify`, `/planner`, `/writer`, `/editor`, and `/reviewer` can now suggest or check names when important proper nouns are missing, generic, hard to pronounce, or inconsistent with faction/world naming patterns.
- `/utility-command-cross-check` now explicitly preserves knowledge files as the canonical rich-detail store during format updates.

---

## v1.3.0 — 2026-06-06

**Bonus Comics Prompt Workflow — Manga, Manhwa, Manhua, Webtoon Adaptation**

### Added

- Added `/comics-planner` to adapt existing novel chapters from `stories/[novel-name]/content/` into comic chapters and page-level visual plans saved to `stories/[novel-name]/comics-plan.md`.
- Added `/comics-task` to convert comic plans into short page and sheet checklist tasks saved to `stories/[novel-name]/comics-task.md`.
- Added `/comics-chapter-pages-prompt` to generate clean AI image prompt files under `stories/[novel-name]/comic/chapter_0001/ch_0001_page_001.md`.
- Added `/comics-revise-prompt` to revise comic page or sheet prompt files while preserving frontmatter, sheet references, dialogue, and canon.
- Added visual reference sheet utilities:
  - `/utility-character-sheets-prompt` -> `stories/[novel-name]/sheets/characters/`
  - `/utility-settings-sheets-prompt` -> `stories/[novel-name]/sheets/place/`
  - `/utility-object-sheets-prompt` -> `stories/[novel-name]/sheets/object/`
  - `/utility-npc-sheets-prompt` -> `stories/[novel-name]/sheets/npc/`
- Added `comics-prompting` writing technique skill with comic adaptation rules, page prompt standards, and reference sheet standards.

### Changed

- Updated README, root skill reference, `/utility-guide-me`, and `/utility-command-cross-check` to include bonus comics workflow commands and generated file formats.
- Comics planning now references vertical-scroll/webtoon guidance from Clip Studio Paint Art Rocket: https://www.clipstudio.net/how-to-draw/archives/157055

---

## v1.3.1 — 2026-06-07

**Comic Dialogue Prompt Patch**

### Changed

- Updated comics planning and page prompting to treat dialogue as required comic structure instead of optional leftover prose.
- Added guidance for faithful comic-native dialogue when source light novel prose is sparse.
- Replaced explicit audibility notes with visual staging rules for missed, whispered, interrupted, or off-panel dialogue.
- Updated `/comics-revise-prompt` and `/utility-command-cross-check` to fix or flag important dialogue hidden by blank, tiny, muffled, or indistinct bubbles unless the words are intentionally hidden.

---

## v1.3.2 — 2026-06-07

**Comic Page Continuity Patch**

### Changed

- Updated comics planning to require a chapter-level Continuity Spine.
- Updated page planning to require Continuity In, Continuity Out, and Transition Indicator.
- Updated comic tasks to carry compact continuity notes per page.
- Updated page prompt generation and revision to check previous/next page state before writing.
- Added rule to add pages or scroll beats when compression would break scene flow.

---

## v1.3.3 — 2026-06-11

**Editor Suggestion List Patch**

### Changed

- Updated `/editor` suggestions from a wide table to a numbered line-item list.
- Each editor item now shows `Line`, `Current`, `Suggest`, `Reason`, and `Status`.
- Approval flow still uses `approve`, `skip`, and `for_discussion`.

---

## v1.3.4 — 2026-06-13

**Editor Full Text Patch**

### Changed

- Updated `/editor` suggestions to show full exact `Current` text for cited line(s).
- Updated `/editor` suggestions to show full exact `Suggest` replacement text.
- Removed fragment, summary, ellipsis, and partial-replacement shortcuts from editor suggestion output.

---

## v1.3.5 — 2026-06-13

**Meta Taxonomy Patch**

### Changed

- Updated `/utility-meta` with allowed genre values based on Royal Road-style categories.
- Updated `/utility-meta` with allowed tag values based on Royal Road-style tags.
- Added `work-type` as an array with `Original Ideas`, `Original Work`, `Doujin`, `AI Assisted`, and `AI-generated`.
- Updated meta cross-check and uploader guidance to match the new metadata schema.

---

## v1.3.7 — 2026-06-14

**Anti-God-File Split Mode Patch**

### Changed

- Added split mode for large `specification.md`, `creative-plan.md`, and `tasks.md` files when they would exceed about 1,000 lines.
- Split mode keeps the root `.md` as an index/dashboard, uses `_main.md` as the table of contents/current map, and stores detailed content in focused shards.
- Updated writer, editor, reviewer, clarify, comics planner, guide, cross-check, and QA skills to read `_main.md` first and then only relevant shard(s).

---

## v1.3.8 — 2026-06-14

**Anti-God-File Threshold Patch**

### Changed

- Lowered split-mode threshold for `specification.md`, `creative-plan.md`, and `tasks.md` from about 1,000 lines to about 500 lines.
- Updated command instructions, cross-check guidance, README, root skill reference, and workflow-guide skill to use the 500-line threshold.

---

## v1.3.9 — 2026-06-18

**Editor Follow-Up Compression Patch**

### Changed

- Updated `/editor` follow-up replies to shrink approved and skipped items to compact status lines while keeping unresolved `for_discussion` items full.
- Preserved the requirement to keep full current/suggestion text internally so approved edits can still apply exactly after confirmation.

---

## v1.3.10 — 2026-06-28

**Editor Exact-Line Patch**

### Changed

- Updated `/editor` suggestions to cite the smallest exact affected line, sentence, or thought instead of whole paragraphs.
- Kept full exact current and suggested replacement text for that affected unit so approved edits can still apply exactly.

---

## v1.3.11 — 2026-07-03

**Utility Drafter Patch**

### Added

- Added `/utility-drafter` for loose draft creation, redo/update/more workflows, and draft change suggestions.

### Changed

- Updated `/utility-guide-me`, README, root skill reference, and command cross-check to include the drafter utility.
- Made drafter output default to plain drafted story text without required headings, frontmatter, tables, or sections.

---

## v1.4.0 — 2026-08-09

**Story Lookup MCP Release**

### Added

- Added read-only `novel-writer` MCP tools for listing novels, characters, settings, and glossary entries; searching characters and settings; reading character states; and validating story files.
- Added automatic project MCP configuration for Claude Code, Gemini CLI, OpenCode, and Codex CLI.
- Added installed `NOVEL_WORKFLOW.md` with concise command guidance, automatic MCP startup behavior, manual diagnostic command, and error recovery.
- Added `/utility-scene-maker` for focused scene drafts.

### Changed

- Standardized MCP-readable character profile, location, glossary, and character-state formats while preserving rich detail inside canonical entries.
- Updated planner, writer, reviewer, tracker, guide, and command cross-check instructions to use focused lookup and preserve deterministic file structures.
- Added test coverage for lookup, format errors, config merging, and live MCP calls.

---

## v1.5.0 — 2026-08-09

**Recursive Chapter Inventory**

### Added

- Added `list_chapters` for deterministic written-chapter counts and recursive chapter discovery under `content/`.
- Added chapter title, relative path, hierarchy, latest-number, gap, and duplicate metadata.
- Added tests for flat and nested saga/arc layouts, ignored auxiliary files, empty content, limits, and live MCP calls.

### Changed

- Bound generated MCP commands to exact installation project root so lookup cannot drift with agent launch directory.
- Shell-proofed bound Windows project paths through base64url transport and strict absolute-path decoding.
- Made core writing commands preserve existing flat, saga, arc, or custom chapter grouping instead of assuming direct `content/chapter_*.md` paths.
- Clarified that `list_novels` selects story folders and `validate_story_files` checks knowledge/tracking formats; neither reports chapter inventory.

---

## v1.5.1 — 2026-08-09

### Changed

- Gave Story Lookup its own npm cache for each project and reset that cache on reinstall.
- Updated the installation instructions to request the latest package with `--prefer-online`.

---

## v1.6.0 — 2026-12-26

### Changed

- Raised the minimum Node.js version to 22.12.0.
- Renamed all 29 Novel Commands with the `novel-` prefix. Use `$novel-planner` in Codex CLI and `/novel-planner` in the other four tools.
- Installed all 26 Novel Skills directly under each tool’s skills folder. Converted Novel Commands to skills for Claude Code, Codex CLI and Antigravity, and to command files for OpenCode and Gemini CLI.
- Made read-only Story Lookup optional and added unattended choices for lookup, conflicts and cleanup.

### Added

- Added Antigravity support and a shared workflow folder for Antigravity and Codex CLI.
- Added a prompt to move recognized files from older installs to a dated backup, preserving their original paths.

### Fixed

- Fixed Gemini CLI’s planner file and Claude Code’s discovery of nested writing guidance.
- Protected customized files when skipping conflicts and preserved unrelated settings during Story Lookup updates.
- Matched exact novel folder names before searching for similar names.

---

## v2.0.0 — 2026-12-26

### Writing

- Combined the 29 commands and 26 skills into 17 Novel Skills and shared Information. See the [names from 1.6.0](#names-from-160).
- Shortened the workflow to `novel-specify`, `novel-plan`, `novel-writer` and `novel-editor`. The Premise describes the book. A dated Spec holds each batch of chapters and its checklist.
- Added optional brainstorming and whole-book reviews. Use **Record** for chapters you wrote yourself.
- Replaced tracking with a Journal for characters, locations and plot threads. Story Lookup searches events and Strategies and skips flashbacks when calculating a character’s present state.
- Added chapter illustrations, combined reference sheets and a comics Spec with page prompts. You can generate pages and keep earlier versions when revising.
- Added drawing guides for manga, manhwa and anime. Sheets are drawn one view at a time, redrawn as editable SVG and placed on a white canvas.

### Updating

- The Installer moves `stories/` to `novels/` when it finds a novel and stops if the destination already exists. It creates missing project instructions and keeps existing ones.
- Files unchanged since 1.4, 1.5 or 1.6 update automatically. The Installer backs up any edited file before replacing it. Moving retired files to backup defaults to Yes interactively and No without a terminal.
- Added `novel-update-alignment` to preview and convert each novel separately, keep originals and resume interrupted conversions.

### Moving a 1.x novel

1. Save your work. Run `npx novel-writer-english@latest` in the project folder and select every AI Tool you use. If `stories/` contains a novel, the Installer renames the whole folder to `novels/`. If both folders exist, it stops before changing anything. Move one aside without merging them and run it again. If `stories/` is a link or only contains links, rename it yourself.
2. Accept the tidy-up to move the old commands and skills to `.novel-writer-backup/<timestamp>/`. For a file you edited, choose whether to move or replace it. Review any skipped files listed at the end, since they may still use old names. Restart your AI Tool.
3. Enter `/novel-update-alignment` (or `$novel-update-alignment` in Codex CLI) and name a novel. Review the changes and give the go-ahead. The originals are saved first.

- Writing principles become writing style. The old specification becomes a Premise and Knowledge.
- The creative plan and tasks become one Spec for unwritten chapters. Tracking records and written chapters supply the Journal. Chapters and drafts stay untouched.
- Comic plans, tasks and page prompts become a comics Spec. Reference sheets move under `comics/sheets/`.

Check the report for open questions. If the conversion is interrupted, ask the same Novel Skill to resume. To restore something, open the dated backup folder. `conversion.md` lists where each file went, and the originals are under `originals/`.

### Names from 1.6.0

Add `/` to a new name, or `$` in Codex CLI. Paths starting with `information/` are shared guides that Novel Skills read as needed. You can ask `novel-guide-me` about those topics.

For prompts from before 1.6.0, drop any `utility-` prefix and add `novel-` to find the command in the first table.

#### Commands

| Old name | Use in 2.0 | What changed |
| --- | --- | --- |
| `novel-constitution` | `novel-specify` | Save writing principles with your story facts. Use `novel-brainstorm` to explore them first. |
| `novel-specify` | `novel-specify` | Start with any notes. |
| `novel-clarify` | `novel-brainstorm` | Explore gaps or contradictions. |
| `novel-planner` | `novel-plan` | Plan a batch of chapters. |
| `novel-task-manager` | `novel-plan` | Find the checklist in the Spec. |
| `novel-writer` | `novel-writer` | Write or record a chapter. |
| `novel-editor` | `novel-editor` | Review specific changes before applying them. |
| `novel-reviewer` | `novel-brainstorm` | Request a whole-book review. |
| `novel-guide-me` | `novel-guide-me` | Ask about your story or the next step. |
| `novel-drafter` | `novel-drafter` | Save or revise rough material. |
| `novel-scene-maker` | `novel-scene-maker` | Draft a scene. |
| `novel-checklist` | Retired | Ask `novel-brainstorm` for a review or `novel-editor` to check a chapter. |
| `novel-track-init` | Retired | The Journal starts as chapters are written or recorded. |
| `novel-track` | `novel-guide-me` | Ask about events. Use **Record** in `novel-writer` for updates. |
| `novel-timeline` | `novel-guide-me` | Trace events in story time. |
| `novel-relations` | `novel-guide-me` | Check how a relationship changed. |
| `novel-meta` | `novel-meta` | Prepare publication details. |
| `novel-expert` | `novel-brainstorm` | Ask for a specialist’s perspective. |
| `novel-authentic-voice` | `novel-authentic-voice` | Refine prose or develop a character’s voice. |
| `novel-authenticity-audit` | `novel-editor` | Check for clichés and repetitive phrasing. |
| `novel-command-cross-check` | `novel-update-alignment` | Check formats or convert a novel. |
| `novel-character-sheets-prompt` | `novel-sheets` | Make a character sheet. |
| `novel-npc-sheets-prompt` | `novel-sheets` | Show extras or creatures. |
| `novel-object-sheets-prompt` | `novel-sheets` | Show objects or vehicles. |
| `novel-settings-sheets-prompt` | `novel-sheets` | Show places. |
| `novel-comics-planner` | `novel-comics-plan` | Plan comic pages. |
| `novel-comics-task` | `novel-comics-plan` | Find the page checklist in the comics Spec. |
| `novel-comics-chapter-pages-prompt` | `novel-comics-plan` | Find prompts in each page section. |
| `novel-comics-revise-prompt` | `novel-comics-revise` | Revise a page or sheet. |

#### Skills

| Old name | Use in 2.0 |
| --- | --- |
| `chapter-illustration-prompter` | `novel-guide-me` |
| `novel-cover-art-creation` | `novel-cover-art` |
| `novel-uploader-guidelines-r2` | `novel-uploader-guidelines` |
| `consistency-checker` | `information/checks/consistency.md` |
| `forgotten-elements` | `information/checks/forgotten-elements.md` |
| `getting-started` | `information/guide/getting-started.md` |
| `pre-write-checklist` | Retired. `novel-writer` reads the chapter context directly. |
| `requirement-detector` | Retired. Give your preferences to `novel-specify`. |
| `setting-detector` | `information/genre/finding-your-genre.md` |
| `workflow-guide` | `information/guide/workflow.md` |
| `genre-knowledge-fantasy` | `information/genre/fantasy.md` |
| `genre-knowledge-horror` | `information/genre/horror.md` |
| `genre-knowledge-mystery` | `information/genre/mystery.md` |
| `genre-knowledge-romance` | `information/genre/romance.md` |
| `genre-knowledge-scifi` | `information/genre/scifi.md` |
| `genre-knowledge-thriller` | `information/genre/thriller.md` |
| `character-depth` | `information/writing/character-depth.md` |
| `comedic-banter-rhythm` | `information/writing/banter.md` |
| `comics-prompting` | `information/pictures/comics.md` |
| `dialogue-techniques` | `information/writing/dialogue.md` |
| `emotional-interiority` | `information/writing/emotions.md` |
| `namecraft` | `information/writing/namecraft.md` |
| `pacing-rhythm` | `information/writing/pacing.md` |
| `punctuation-emotional-effect` | `information/writing/punctuation.md` |
| `scene-structure` | `information/writing/scene-structure.md` |
| `strategic-reversal` | `information/writing/reversal-techniques.md` |

## v2.0.1 — 2026-12-27

### Writing

- Drafts now live inside each novel, such as `novels/untitled/draft/`. The folders inside stay the same, with `chapters/`, `contents/`, `ideas/` and `scenes/`. When you name the novel, its drafts move with it.
- Novel Skills still read an older `draft/` folder at the project root. New drafts go in the novel’s folder.

### Moving older drafts

1. Run `npx novel-writer-english@latest` in the project folder and restart your AI Tool.
2. Enter `/novel-update-alignment move my drafts` (use `$` in Codex CLI if `/` is not working).
3. Check the list and say yes. If you have several novels, it asks about any draft it can’t place. The originals are saved in `.novel-writer-backup/` first, and the text stays exactly as you wrote it.

You can also move the files yourself. For example, move `draft/chapters/` to `novels/untitled/draft/chapters/`.

### Updating

- The Installer recognizes files from 2.0.0 that you never edited and replaces them without asking.
