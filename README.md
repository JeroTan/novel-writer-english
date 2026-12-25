# Novel Writer English — Open-Source AI Novel Writing Assistant

> A free, open-source AI novel writing system that helps authors plan, draft, edit, review, and complete novels using a structured eight-step workflow.
>
> Works with **Claude Code**, **Gemini CLI**, **OpenCode**, **Codex CLI**, ChatGPT, and any AI chat assistant.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/novel-writer-english.svg)](https://www.npmjs.com/package/novel-writer-english)

## What is Novel Writer English?

Novel Writer English is an AI-powered novel writing assistant for authors who want more structure than a single prompt can provide. Instead of asking AI to generate an entire book at once, it guides you through a complete fiction-writing workflow: creative principles, story specification, clarification, chapter planning, task management, drafting, chapter editing, and broad review.

This project is designed for writers using AI tools such as **Claude Code**, **Gemini CLI**, **OpenCode**, **Codex CLI**, ChatGPT, or any copy-paste AI assistant. It helps maintain story consistency, character depth, pacing, worldbuilding, and prose quality across long-form fiction projects.

Novel Writer English is completely free, open-source, platform-agnostic, and based on an eight-step methodology adapted from the original [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) project by [wordflowlab](https://github.com/wordflowlab).

## Key Features

- **Eight-step AI novel writing workflow** from concept to completed manuscript
- **AI-assisted chapter drafting** with a 13-item pre-write checklist
- **Loose draft jumpstart utility** for chapter ideas, arcs, idea dumps, and draft revisions
- **Focused scene draft utility** for flashbacks, fights, traps, tension beats, explanations, and impromptu moments
- **Built-in editor workflow** for one-chapter line fixes, approval tracking, and controlled revisions
- **Built-in reviewer workflow** for broad consistency, tracking, story health, and final readiness
- **Bonus comics prompt workflow** for manga, manhwa, manhua, webtoon page plans, page prompts, and visual reference sheets
- **Anti-God-File split mode** for specification, creative plan, and task files that would exceed about 500 lines
- **Character, plot, timeline, and relationship tracking**
- **Read-only story lookup MCP** for character, setting, glossary, and current-state search
- **Genre-specific writing knowledge** for fantasy, horror, mystery, romance, sci-fi, and thriller
- **Works with Claude Code, Gemini CLI, OpenCode, Codex CLI, ChatGPT, and any AI chat tool**
- **Free, open-source, and platform-agnostic**

## Quick Install

Use Node.js 22.12.0 or newer. Run this in your novel project root:

```bash
npx --yes --prefer-online novel-writer-english@latest
```

Choose your AI tools and whether to add Story Lookup. The installer sets up commands, skills, templates and `NOVEL_WORKFLOW.md`. If you enable Story Lookup, it updates the project settings and rebuilds the project’s lookup cache. Restart your AI tool after installation.

For unattended installs, set these environment variables before running the same command.

| Variable | Values | Default without a terminal |
|---|---|---|
| `NOVEL_WRITER_TOOLS` | Comma-separated list of `claude`, `codex`, `antigravity`, `opencode`, `gemini` | Required |
| `NOVEL_WRITER_MCP` | `yes` to add Story Lookup or `no` to leave settings and cache alone | `yes` |
| `NOVEL_WRITER_CONFLICTS` | `skip` or `overwrite` existing workflow files | `skip` |
| `NOVEL_WRITER_CLEANUP` | `yes` to move listed files from older installs to `.novel-writer-backup/<timestamp>/` or `no` to keep them in place | `no` |

## Story Lookup MCP

Installed server `novel-writer` gives supported agents deterministic, read-only access to canonical story data. Installer binds server to exact project directory where installation runs, so agent launch directory cannot redirect lookup into another workspace. Rerun installer after moving or renaming project folder.

| Tool | Purpose |
|------|---------|
| `list_novels` | Lists novel folders under `stories/` for story selection; does not inspect chapters. |
| `list_chapters` | Recursively counts and lists written chapters under `content/`, including saga, arc, and custom nested folders. |
| `list_of_characters` | Lists canonical characters and tracked-state availability. |
| `search_character` | Searches character names, aliases, roles, traits, and profile text. |
| `list_of_settings` | Lists canonical locations with type and significance. |
| `search_settings` | Searches location names and setting details. |
| `list_of_glossary` | Lists or filters glossary terms and categories. |
| `character_states` | Finds current character location, condition, possessions, knowledge, or arc state. |
| `validate_story_files` | Checks MCP-readable knowledge and state file formats. |

Pass `novel` when a project contains multiple story folders. Use `list_chapters` for current, existing, written, latest, or chapter-count questions; it reports total count independently of result limit. Use `offset` for later pages or `order: "descending"` for latest chapter records first. Search tools accept partial spelling and context terms. Tool results include source paths and lines when available. See `NOVEL_WORKFLOW.md` for connection checks and error recovery.

## AI Novel Writing Workflow

Type `/novel-planner plan next 5 chapters` to pass instructions to the planner. In Codex CLI, use `$novel-planner plan next 5 chapters`. The same `$` prefix works for every Novel Command in Codex.

```mermaid
flowchart TD
    subgraph GUIDE["/novel-guide-me — Main Orchestrator"]
        direction LR
        GLEFT[" "] ~~~ GTEXT["Detects project state, guides you through every step"] ~~~ GRIGHT[" "]
    end

    B["/novel-constitution"] --> C["/novel-specify"]
    C --> D["/novel-clarify"]
    D --> E["/novel-planner"]
    E --> F["/novel-task-manager"]
    F --> WC

    subgraph WC["Writing Cycle"]
        direction TB
        W1["/novel-writer"] --> E1{"/novel-editor"}
        E1 -->|"approved edits applied"| R1{"/novel-reviewer"}
        R1 -->|"needs chapter fixes"| E1
        R1 -->|"approved"| W2["/novel-writer"]
        W2 --> E2{"/novel-editor"}
        E2 -->|"approved edits applied"| R2{"/novel-reviewer"}
        R2 -->|"needs chapter fixes"| E2
    end

    R2 -->|"approved"| DONE(("🎉 Done!"))

    WC -.->|"add new chapters?"| E
    DONE -.->|"comic adaptation bonus"| CP["/novel-comics-planner"]
    CP --> CT["/novel-comics-task"]
    CT --> CPP["/novel-comics-chapter-pages-prompt"]
    CPP --> CRP["/novel-comics-revise-prompt"]

    style GUIDE fill:#4f46e5,color:#fff,stroke-width:2px
    style GLEFT fill:#4f46e5,stroke:#4f46e5,color:#4f46e5
    style GRIGHT fill:#4f46e5,stroke:#4f46e5,color:#4f46e5
    style GTEXT fill:#4f46e5,stroke:#4f46e5,color:#fff

    style B fill:#6366f1,color:#fff
    style C fill:#6366f1,color:#fff
    style D fill:#6366f1,color:#fff
    style E fill:#6366f1,color:#fff
    style F fill:#6366f1,color:#fff
    style WC fill:#1e1b4b,color:#fff,stroke:#818cf8
    style DONE fill:#22c55e,color:#fff
```

### Step-by-Step Workflow

| # | Command | Purpose |
|---|---------|---------|
| 0 | `/novel-guide-me` | **Main orchestrator** — start here. Detects your project state and guides you through every step. |
| 1 | `/novel-constitution` | Define core creative principles, pacing strategy, and character depth approach. |
| 2 | `/novel-specify` | Build a lean story specification and map details into knowledge files. |
| 3 | `/novel-clarify` | Resolve ambiguities in the spec with targeted questions. |
| 4 | `/novel-planner` | Create chapter structure, pacing, foreshadowing plan, and character arc mapping. |
| 5 | `/novel-task-manager` | Break the plan into prioritized, dependency-tracked writing tasks. |
| 6 | `/novel-writer` | Write chapters with a 13-item pre-write checklist to maintain consistency. |
| 7 | `/novel-editor` | Check one chapter, propose line-level fixes, track approvals, and apply approved edits only after confirmation. |
| 8 | `/novel-reviewer` | Run broad QA for project health, cross-chapter consistency, tracking accuracy, and final readiness. |

The writing cycle, steps 6–8, repeats for each chapter or chapter batch. You can loop back to `/novel-planner` or `/novel-task-manager` at any time to add new chapters or restructure your novel.

For long projects, `/novel-specify`, `/novel-planner`, and `/novel-task-manager` can switch large files into split mode: the root `.md` becomes a short index, `_main.md` maps read order, and saga/arc/batch/chapter details live in focused shard files.

## All AI Novel Writing Commands

### Core Workflow

| Command | Description |
|---------|-------------|
| `/novel-guide-me` | Main orchestrator. Walks you through the eight-step AI novel writing methodology from concept to completed manuscript. |
| `/novel-constitution` | Step 1 — Creates or updates the creative constitution, including core values, quality baseline, style principles, pacing, and character depth. |
| `/novel-specify` | Step 2 — Builds a lean story specification and initializes detailed knowledge files. |
| `/novel-clarify` | Step 3 — Reviews the spec, identifies up to five ambiguities, and asks targeted questions. |
| `/novel-planner` | Step 4 — Creates chapter structure, pacing, foreshadowing plan, and character arc mapping. |
| `/novel-task-manager` | Step 5 — Breaks the creative plan into prioritized, dependency-tracked writing tasks. |
| `/novel-writer` | Step 6 — Provides AI-assisted writing with Write Mode, Draft Detection, and a 13-item pre-write checklist. |
| `/novel-editor` | Step 7 — Reviews one chapter, proposes line-specific edits, tracks approval status, and applies approved changes only after confirmation. |
| `/novel-reviewer` | Step 8 — Performs broad QA for framework consistency, cross-chapter continuity, tracking accuracy, and final readiness. |

### Bonus Comics Prompt Workflow

| Command | Description |
|---------|-------------|
| `/novel-comics-planner` | Adapts written novel chapters into manga, manhwa, manhua, or webtoon chapter/page plans saved to `comics-plan.md`. |
| `/novel-comics-task` | Converts `comics-plan.md` into short page and sheet checklist tasks saved to `comics-task.md`. |
| `/novel-comics-chapter-pages-prompt` | Generates clean AI image prompt files for comic pages under `comic/chapter_0001/`. |
| `/novel-comics-revise-prompt` | Revises comic page or sheet prompt files after feedback or generated image review. |
| `/novel-character-sheets-prompt` | Generates character model sheet prompts under `sheets/characters/`. |
| `/novel-settings-sheets-prompt` | Generates setting/place reference sheet prompts under `sheets/place/`. |
| `/novel-object-sheets-prompt` | Generates object, prop, weapon, artifact, tool, or vehicle sheet prompts under `sheets/object/`. |
| `/novel-npc-sheets-prompt` | Generates NPC, race, monster, bestiary, crowd, guard, or general archetype sheet prompts under `sheets/npc/`. |

### Utilities

| Command | Description |
|---------|-------------|
| `/novel-drafter` | Creates, extends, redoes, or lightly revises loose draft files from user ideas. |
| `/novel-scene-maker` | Creates focused scene drafts under `draft/` for chapter, arc, or impromptu scene ideas. |
| `/novel-meta` | Records novel metadata, including title, author, genre, Royal Road-style tags, work type, status, and publication dates, to `meta.json`. |
| `/novel-checklist` | Runs a quality checklist against the current context or chapter. |
| `/novel-expert` | Activates expert mode for deep, specialized analysis, such as editor, sensitivity reader, or logic checker. |
| `/novel-track-init` | Initializes the JSON tracking system for a new novel. |
| `/novel-track` | Updates or queries the comprehensive tracking system. |
| `/novel-timeline` | Manages the story timeline and verifies chronological consistency. |
| `/novel-relations` | Manages and analyzes character relationships. |
| `/novel-authenticity-audit` | Audits text for AI-generated stylistic patterns and clichés. |
| `/novel-authentic-voice` | Rewrites a passage to remove AI clichés and enforce authentic human voice. |
| `/novel-command-cross-check` | Compares a project file created by a command against the current workflow format and suggests revision when stale. |

## Auto-Activating AI Writing Skills

Skills are passive knowledge files that the AI loads automatically when your prompt matches their domain. No manual invocation is needed.

### Writing Techniques

| Skill | Description |
|-------|-------------|
| `character-depth` | Ensures deep psychological backstory, Wound/Ghost, internal contradictions, defense mechanisms, and vulnerability triggers. |
| `comedic-banter-rhythm` | Shapes witty banter, comedic escalation, argument-driven exposition, and humor under pressure. |
| `comics-prompting` | Converts novel chapters into comic plans, page prompts, revision prompts, and visual reference sheet prompts for manga, manhwa, manhua, and webtoon workflows. |
| `dialogue-techniques` | Makes dialogue subtext-heavy, distinctive, and character-driven. |
| `emotional-interiority` | Ensures internal reactions, sensory-emotional responses, and prevents report-style narration. |
| `namecraft` | Suggests names for characters, factions, places, titles, abilities, systems, artifacts, arcs, and concepts using genre, faction, symbolism, humor, and source links. |
| `pacing-rhythm` | Enforces chosen pacing archetypes, manages sentence-level rhythm, and detects fragment overuse. |
| `punctuation-emotional-effect` | Uses punctuation deliberately for emotion, rhythm, hesitation, interruption, silence, and intensity. |
| `scene-structure` | Ensures scenes follow strong structural principles: Goal, Conflict, Disaster, Reaction, Dilemma, and Decision. |
| `strategic-reversal` | Designs contests, tactics, bluffs, hidden rules, clever wins, and fair-but-surprising reversals. |

### Quality Assurance

| Skill | Description |
|-------|-------------|
| `consistency-checker` | Checks for plot holes, character inconsistencies, timeline errors, and constitution violations. |
| `forgotten-elements` | Identifies dropped plot threads and forgotten characters or items. |
| `getting-started` | Helps overcome blank page syndrome by generating prompts and initial hooks. |
| `pre-write-checklist` | Ensures the AI loads constitution, specification, plan, and context before drafting a chapter. |
| `requirement-detector` | Detects and enforces specific plot or content requirements, such as fast-paced or high-emotion scenes. |
| `setting-detector` | Detects the genre setting and loads the appropriate knowledge base. |
| `workflow-guide` | Orchestrates the eight-step methodology and coordinates sub-skills. |

### Genre Knowledge

| Skill | Description |
|-------|-------------|
| `genre-knowledge-fantasy` | Fantasy tropes, magic systems, worldbuilding, and narrative structures. |
| `genre-knowledge-horror` | Dread, atmosphere, psychological tension, fear escalation, and horror pacing. |
| `genre-knowledge-mystery` | Mystery plotting, clue dropping, red herrings, reveal timing, and tension escalation. |
| `genre-knowledge-romance` | Romance arcs, emotional intimacy, romantic tension, and genre-standard tropes. |
| `genre-knowledge-scifi` | Science fiction worldbuilding, technology, speculative themes, and future societies. |
| `genre-knowledge-thriller` | High-stakes pacing, suspense, ticking clocks, escalation, and tension. |

### Specialized Skills

| Skill | Description |
|-------|-------------|
| `novel-cover-art-creation` | Crafts detailed AI image generation prompts for novel cover art using ChatGPT Image, Midjourney, DALL-E, or similar tools. |
| `chapter-illustration-prompter` | Generates chapter illustration prompt files with scene-specific prompts and technical notes. |
| `novel-uploader-guidelines-r2` | Provides guidelines for formatting novel content for Cloudflare R2 upload and web novel viewer apps. |

## Knowledge and Tracking Files

These files are created automatically from templates during the workflow and updated as you write.

### Memory Files

| File | Purpose |
|------|---------|
| `memory/constitution.md` | Stores your creative principles, non-negotiables, and quality baseline. |
| `memory/personal-voice.md` | Stores your unique writing voice preferences and stylistic patterns. |

### Knowledge Files

| File | Purpose |
|------|---------|
| `stories/[name]/knowledge/character-profiles.md` | Stores detailed character profiles with psychological depth. |
| `stories/[name]/knowledge/character-voices.md` | Tracks speech patterns, banter roles, exposition roles, humor style, pressure response, and status behavior. |
| `stories/[name]/knowledge/locations.md` | Stores setting descriptions, sensory details, and spatial relationships. |
| `stories/[name]/knowledge/world-setting.md` | Tracks worldbuilding rules, magic systems, technology, and cultural details. |
| `stories/[name]/knowledge/glossary.md` | Stores terms, titles, factions, items, magic/technology names, and in-world vocabulary. |
| `stories/[name]/knowledge/strategic-reversals.md` | Tracks contest rules, tactics, opponent assumptions, hidden levers, and clever reversal setups. |

MCP-readable files keep stable structure: characters and locations use unique level-2 headings with required bold fields; glossary terms use level-3 headings beneath level-2 categories. Rich detail stays inside each matching entry. `character-state.json` keeps installed canonical keys and `"schemaVersion": "1.0"`.

### Tracking Files

| File | Purpose |
|------|---------|
| `stories/[name]/tracking/character-state.json` | Tracks character arcs, emotional states, and physical conditions per chapter. |
| `stories/[name]/tracking/plot-tracker.json` | Tracks plot threads, subplots, and resolution status. |
| `stories/[name]/tracking/relationships.json` | Tracks character relationship dynamics and how they evolve. |
| `stories/[name]/tracking/timeline.json` | Tracks chronological story events for consistency checking. |
| `stories/[name]/tracking/validation-rules.json` | Stores custom validation rules derived from your constitution. |

## Project File Structure

After running `npx novel-writer-english` and starting your workflow, your project root looks like this:

```text
my-novel/
├── .mcp.json                   # Claude Code MCP config, if selected
├── .codex/config.toml          # Codex project MCP config, if selected
├── opencode.json               # OpenCode MCP config, if selected
├── NOVEL_WORKFLOW.md           # Concise command and MCP guide
├── .claude/                    # Claude Code commands and skills, if selected
│   └── skills/
├── .gemini/                    # Gemini CLI commands and skills, if selected
│   ├── settings.json           # Gemini MCP config
│   ├── commands/
│   └── skills/
├── .opencode/                  # OpenCode commands and skills, if selected
│   ├── commands/
│   └── skills/
├── .agents/                    # Codex CLI skills, if selected
│   └── skills/
├── memory/                     # Created by /novel-constitution
│   ├── constitution.md
│   └── personal-voice.md
├── stories/                    # Created by /novel-specify
│   └── [your-novel-name]/
│       ├── specification.md
│       ├── creative-plan.md
│       ├── tasks.md
│       ├── comics-plan.md
│       ├── comics-task.md
│       ├── meta.json
│       ├── knowledge/          # Created by /novel-specify
│       │   ├── character-profiles.md
│       │   ├── character-voices.md
│       │   ├── glossary.md
│       │   ├── locations.md
│       │   ├── strategic-reversals.md
│       │   └── world-setting.md
│       ├── tracking/           # Created by /novel-planner or /novel-track-init
│       │   ├── character-state.json
│       │   ├── plot-tracker.json
│       │   ├── relationships.json
│       │   ├── timeline.json
│       │   └── validation-rules.json
│       ├── content/                 # Flat or recursively grouped; preserve established layout
│       │   ├── chapter_00001.md
│       │   └── saga_0001/
│       │       └── arc_0001/
│       │           └── chapter_00002.md
│       ├── comic/              # Created by bonus comics prompt workflow
│       │   └── chapter_0001/
│       │       ├── ch_0001_page_001.md
│       │       └── ch_0001_page_002.md
│       └── sheets/             # Created by visual reference sheet utilities
│           ├── characters/
│           ├── place/
│           ├── object/
│           └── npc/
```

### Large Document Split Mode

When `specification.md`, `creative-plan.md`, or `tasks.md` would grow beyond about 500 lines, the workflow may split it into a folder instead of making one huge file.

| Compact File | Split Folder | Main Map | Example Shards |
|--------------|--------------|----------|----------------|
| `specification.md` | `specification/` | `specification/_main.md` | `core.md`, `cast.md`, `world.md`, `plot.md` |
| `creative-plan.md` | `creative-plan/` | `creative-plan/_main.md` | `saga_0001.md`, `saga_0001_arc_0001.md`, `ch_00001-00005.md` |
| `tasks.md` | `tasks/` | `tasks/_main.md` | `saga_0001_arc_0001.md`, `ch_00001-00005.md`, `review-editing-log.md` |

Root `.md` files become index/dashboard files in split mode. Read `_main.md` first, then only relevant shard(s). Keep every active file or shard below about 500 lines; split again by saga, arc, batch, or chapter range when needed.

> **Note:** You only need to create the project folder and run the installer. Everything else, including `memory/`, `stories/[name]/knowledge/`, `stories/[name]/tracking/`, and all generated `.md` and `.json` files, is created automatically by the commands as you work through the eight-step workflow.

## Supported AI Writing Platforms

| Platform | Commands | Skills | Project MCP Config |
|----------|----------|--------|--------------------|
| **Claude Code** | `.claude/skills/novel-*/SKILL.md` | `.claude/skills/` | `.mcp.json` |
| **Gemini CLI** | `.gemini/commands/novel-*.toml` | `.gemini/skills/` | `.gemini/settings.json` |
| **OpenCode** | `.opencode/commands/novel-*.md` | `.opencode/skills/` | `opencode.json` |
| **Codex CLI** | `.agents/skills/novel-*/SKILL.md` | `.agents/skills/` | `.codex/config.toml` |
| **Any AI Assistant** | Copy-paste from `src/commands/` | — | Manual MCP setup |

## Who Is This For?

Novel Writer English is built for fiction writers, indie authors, web novel creators, and AI-assisted writing workflows. It is especially useful if you want to:

- Plan a novel before drafting
- Keep characters, plot threads, and timelines consistent
- Use AI without losing control of your creative direction
- Write long-form fiction with Claude Code, Gemini CLI, OpenCode, Codex CLI, ChatGPT, or another AI assistant
- Build repeatable workflows for novels, series, or web fiction projects

## Use Cases

Novel Writer English can help with:

- AI-assisted novel planning
- Chapter-by-chapter fiction drafting
- Long-form story consistency tracking
- Character arc management
- Worldbuilding organization
- Web novel production workflows
- AI-assisted editing and review
- Genre-aware fiction writing
- Maintaining author voice while using AI

## Keywords

AI novel writing assistant, open-source novel writing tool, AI fiction writing workflow, Claude Code novel writing, Gemini CLI writing assistant, OpenCode writing workflow, Codex CLI writing assistant, AI story planner, AI chapter writer, novel planning tool, fiction writing system, AI-assisted writing, web novel writing tool, long-form fiction AI workflow.

## Development

Use Node.js 22.12.0 or newer and npm. On macOS and Linux, the interactive prompt tests also need Python 3.9 or newer.

From the repository root, run these commands after cloning.

```bash
npm ci
npm run build
npm test
```

The build compiles the Installer, Story Lookup and tests into `dist/`. Both `npm test` and `npm pack` rebuild automatically. To try the Installer in a separate project, run `node /path/to/checkout/dist/bin/install.js` from that project.

## Attribution

This project is a translation and re-architecture of the original work by [wordflowlab](https://github.com/wordflowlab). The original [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) repository provided the foundational methodology, skill architecture, and command templates that this project builds upon.

## License

MIT
