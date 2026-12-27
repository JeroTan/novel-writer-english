# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.1] - 2026-12-27

### Changed

- Each novel keeps its drafts in its own folder, such as `novels/untitled/draft/`. Two novels no longer share one `draft/` folder, and the drafts move along when you name the novel.
- Drafts in the old `draft/` folder still work. Ask `novel-update-alignment` to move them. It shows the list, waits for your yes and keeps a backup.

### Fixed

- Updating from 2.0.0 replaces workflow files you never edited without asking. It still asks about files you changed.

## [2.0.0] - 2026-12-26

### Changed

- **Updating a 1.x project takes two steps.** The Installer renames `stories/` to `novels/` when it finds a novel. Then run `novel-update-alignment` for each book. It shows the conversion, backs up originals after you confirm and leaves your chapters alone. Follow the [steps for a 1.x novel](version_history.md#moving-a-1x-novel).
- Four steps replace eight. Use `novel-specify` to organize your notes, `novel-plan` to make one Spec with a chapter checklist, `novel-writer` to write or record a chapter and `novel-editor` to review changes.
- The [name tables](version_history.md#names-from-160) map all 1.6.0 commands and skills to the 17 Novel Skills, shared guides or retired steps.
- The Installer updates workflow files you never edited without asking, including those from 1.4 and 1.5. It asks about files you changed and saves a copy before replacing them. The interactive tidy-up now defaults to Yes. Unattended updates leave retired files in place by default.
- The Installer creates `AGENTS.md` and, for Claude Code, `CLAUDE.md` only when missing.

### Added

- Use `novel-brainstorm` anytime to test an idea or review the book. It saves only what you choose.
- Choose **Record** in `novel-writer` to update the Journal, Knowledge and any matching checklist without changing a chapter you wrote.
- Story Lookup searches Journal events and Strategies. Flashbacks stay in the Journal without changing a character’s current state.
- Ask `novel-guide-me` for a chapter illustration. Plan comic pages and prompts together, generate pictures from the plan and keep revisions beside the originals.
- Choose manga, manhwa or anime for people and comics, or describe your own look.
- `novel-sheets` draws each view separately, redraws it as an editable SVG and places it on a white canvas with typed labels. A correction changes one view.

## [1.6.0] - 2026-12-26
### Changed
- **Node.js 22.12.0 or newer is required.** Run `node --version` before updating. Older versions now show the requirement at startup.
- All 29 Novel Commands now start with `novel-` and drop the old `utility-` prefix. Use `$novel-planner` in Codex CLI and `/novel-planner` everywhere else. See the [1.6.0 command names](https://github.com/JeroTan/novel-writer-english/blob/v1.6.0/README.md#command-names) to update saved prompts.
- The Installer asks whether to add Story Lookup. Choose No to leave existing lookup settings and the cache alone. The workflow can read your story files directly.
- Novel Skills now sit directly inside each tool’s skills folder. Claude Code, Codex CLI and Antigravity also receive Novel Commands as skills. OpenCode and Gemini CLI receive command files.

### Added
- Antigravity is selected by default. It shares workflow files with Codex CLI. Gemini CLI remains available by selecting it in the list.
- When you update, you can review older files and move them to a dated folder under `.novel-writer-backup/` with their original paths and edits intact.
- Unattended installs can now choose how to handle Story Lookup, file conflicts and older files.

### Fixed
- Claude Code can find all 26 Novel Skills, and Gemini CLI can read the planner command.
- Skip and Skip all remaining now protect customized templates and the workflow guide as well as skills and commands.
- Updating Story Lookup preserves unrelated settings, including Codex profiles and comments. The Installer stops if it cannot safely update a settings file.
- Story Lookup opens the exact folder you name, even if another name differs only in punctuation, such as `A-B` and `A_B`.

## [1.5.1] - 2026-08-09
### Changed
- Story Lookup now uses a separate npm cache for each project. Reinstalling rebuilds that project’s cache. The installation instructions now request the latest package from npm.

## [1.5.0] - 2026-08-09
### Added
- Added recursive `list_chapters` MCP inventory with chapter totals, titles, hierarchy paths, latest number, gaps, and duplicate detection.
- Added `/editor` command for one-chapter revision, approve/skip tracking, and confirmed application of approved edits.
- Added `punctuation-emotional-effect` writing technique skill.
- Added `strategic-reversal` writing technique skill for contests, tactics, bluffs, hidden rules, clever wins, and fair reversals.
- Added `strategic-reversals.md` knowledge template for contest systems, character strategy profiles, and reversal ledgers.
- Added `comedic-banter-rhythm` writing technique skill for witty banter, comedic escalation, argument-driven exposition, and humor under pressure.
- Added `namecraft` writing technique skill with naming sources and a naming brief for characters, factions, places, titles, abilities, systems, artifacts, arcs, and concepts.
- Added Codex command-to-skill conversion during install so `/constitution`, `/writer`, `/editor`, and other commands are available as Codex skills.
- Added `/utility-command-cross-check` for checking whether a project file created by a workflow command is stale against the current command format.
- Added bonus comics prompt workflow commands: `/comics-planner`, `/comics-task`, `/comics-chapter-pages-prompt`, and `/comics-revise-prompt`.
- Added visual reference sheet prompt utility commands for characters, settings/places, objects/props, and NPC/general designs.
- Added `comics-prompting` writing technique skill for manga, manhwa, manhua, webtoon, comic page prompts, revision prompts, and visual reference sheet prompts.
- Added `/utility-drafter` for loose draft creation, redo/update/more workflows, and draft change suggestions.
- Added `/utility-scene-maker` for focused scene drafts such as flashbacks, fights, traps, dramatic tension, consequence scenes, explanations, and impromptu moments.
- Added read-only `novel-writer` MCP server with deterministic character, setting, glossary, character-state, novel-listing, and file-validation tools.
- Added automatic project MCP configuration for Claude Code, Gemini CLI, OpenCode, and Codex CLI during installation.
- Added installed `NOVEL_WORKFLOW.md` with concise command, MCP startup, and recovery guidance.

### Changed
- Bound generated MCP commands to exact installation project root, preventing client launch directory from redirecting story lookup into another workspace.
- Encoded bound project-root arguments so Windows shell metacharacters in folder names cannot alter MCP launch commands.
- Clarified MCP tool routing so chapter questions use `list_chapters`, while `list_novels` only selects story folders and validation only checks knowledge/tracking formats.
- Made chapter discovery layout-aware across flat `content/`, arc folders, saga/arc folders, and arbitrary nested groups.
- Updated workflow docs from seven core steps to eight core steps: `/writer` -> `/editor` -> `/reviewer`.
- Refocused `/reviewer` on broad project QA, continuity, tracking, knowledge, and final readiness.
- Moved punctuation-for-emotion guidance out of `/writer` into the new writing technique skill.
- Expanded `/planner` creative-plan output with metadata, saga/arc position, nested saga -> arc -> chapter hierarchy, flexible pacing tags mapped to chapter numbers, chapter flow, continuity notes, and `[N/A]` markers for any truly non-applicable section or field.
- Updated `/task-manager` output to mirror planner saga/arc/chapter hierarchy with simple one-line chapter tasks, remove planner-detail repetition and word estimates, and add a Review & Editing Log for `/editor` and `/reviewer` entries.
- Updated `/writer` to use the matching `creative-plan.md` chapter section as the main writing brief alongside compatible draft material.
- Updated `/specify` to keep `specification.md` lean and move detailed canon into `stories/[novel-name]/knowledge/`, with a Knowledge Map and glossary file initialization.
- Updated `/planner`, `/writer`, `/editor`, and `/reviewer` to optionally use strategic reversal guidance only when relevant, with `[N/A]` allowed in plans.
- Expanded `dialogue-techniques` and `character-voices.md` with banter roles, exposition roles, humor style, pressure response, status behavior, and status-flip dialogue checks.
- Updated `/specify`, `/planner`, `/writer`, `/editor`, and `/reviewer` to use naming guidance when important proper nouns are missing, generic, or off-pattern.
- Updated `/utility-command-cross-check` to preserve rich knowledge-file detail when revising stale formats.
- Updated README, root skill reference, guide command, and command cross-check to include comics adaptation outputs and sheet prompt formats.
- Updated comics planning and page prompting to treat dialogue as required comic structure, infer faithful dialogue from sparse prose, and stage missed/whispered/interrupted lines visually instead of adding meta-notes.
- Updated comics planning, task tracking, page prompting, revise prompting, and cross-check to enforce page-to-page continuity, carryover state, transition indicators, and extra pages when scene flow would otherwise break.
- Updated `/editor` suggestion output from a wide table to a numbered line-item list with Current, Suggest, Reason, and Status fields.
- Updated `/editor` suggestions to require full exact Current text and full exact Suggest replacement text, with no fragments, summaries, or ellipses.
- Updated `/editor` follow-up replies to shrink approved and skipped items while keeping unresolved items full.
- Updated `/editor` suggestions to cite the smallest exact affected line, sentence, or thought instead of whole paragraphs.
- Updated `/utility-meta` with allowed Royal Road-style genre/tag lists and a new `work-type` array.
- Added Anti-God-File split mode for large `specification.md`, `creative-plan.md`, and `tasks.md` files over about 500 lines, with `_main.md` maps and focused shards.
- Updated `/utility-drafter` to default to plain drafted story text without forced output sections.
- Standardized MCP-readable character profile, location, glossary, and character-state formats while preserving rich detail inside canonical entries.

## [1.0.0] - 2026-04-04
### Added
- Complete English translation of all skills, templates, knowledge bases, and commands from the original `novel-writer-skills` repository.
- Re-architected directory structure for platform-agnostic use.
- Removed Claude Code-specific model dependencies and YAML frontmatter constraints.
- Western genre knowledge bases: Science Fiction, Thriller, and Horror.
- Adapted English equivalent writing styles: Conversational, Ornate, Web Serial, Literary, and Minimal.
- Adapted English equivalent requirements and guidelines (replacing Chinese-specific anti-AI rules with universal authentic voice rules).
- Integrated `.agent.md` files for direct VS Code Copilot, Cursor, and Windsurf usage.
- Comprehensive platform setup guides (`vscode-copilot.md`, `cursor.md`, `windsurf.md`, `claude-code.md`, `generic-ai.md`).
- Self-bootstrapping skill detection in agent files.
