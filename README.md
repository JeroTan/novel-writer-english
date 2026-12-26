# Novel Writer English

Novel Writer English helps you keep track of a story without handing the writing over to AI. You can test a plot twist, catch a continuity slip or cut generic filler from a scene. You decide how much help to take, down to writing every word yourself.

[Install](#install) · [Start writing](#start-writing) · [Pictures and comics](#pictures-and-comics) · [Update](#update) · [Story Lookup](#story-lookup)

## Install

You need [Node.js](https://nodejs.org/) **22.12.0 or newer** and at least one AI Tool from the [table below](#start-writing). If you already have a project, see [Update](#update).

1. Create a folder for your writing. Open a terminal in it. On Windows, right-click the folder and choose **Open in Terminal**.
2. Run `node --version`. If the command is missing or the version is too old, install Node.js and reopen the terminal.
3. Run the Installer in that folder.

   ```sh
   npx novel-writer-english@latest
   ```

4. If npm asks to install the package, confirm. Use the arrow keys to move, **Space** to select or clear a tool and **Enter** to continue. Leave only the tools you use selected. Gemini CLI starts unchecked.
5. Press **Enter** for Yes to add [Story Lookup](#story-lookup), or choose No to have the Novel Skills read your files directly.
6. Open the same folder in your AI Tool. Restart it to load the Novel Skills. You can open `NOVEL_WORKFLOW.md` in the folder for a short guide.

## Start writing

Ask for what you need in your AI Tool’s chat, or type a Novel Skill followed by your request. Use the same prefix for all 17 Novel Skills.

| AI Tool | Start a book | Ask for help |
| --- | --- | --- |
| Claude Code, Antigravity, OpenCode, Gemini CLI | `/novel-specify` | `/novel-guide-me` |
| Codex CLI | `$novel-specify` | `$novel-guide-me` |

### Four steps from notes to an edited chapter

1. **`novel-specify`** takes whatever you have, in any order. It saves a short **Premise** for the book and puts settled facts, including your writing preferences, in **Knowledge**. It shows what went where and asks about contradictions. Settle on a working title and genre when you’re ready to plan.
2. **`novel-plan`** reads your drafts first. Choose one chapter, a few chapters or a whole arc. You get one dated plan, called a **Spec**, with a section and a checkbox for each chapter.
3. **`novel-writer`** writes as much as you ask for. It updates Knowledge, ticks the chapter’s box and records what happened to people, places and plot threads in the **Journal**. If you wrote the chapter yourself, [use Record](#record-a-chapter-you-wrote).
4. **`novel-editor`** shows the original wording and each suggested change. Approve, skip or discuss them by number. Confirm the final selection to apply those edits and bring Knowledge and the Journal up to date.

When a Novel Skill suggests the next step, you can say yes to continue. Repeat the last two steps as you write. Plan another batch whenever you’re ready.

> **You** — `/novel-specify` Mara runs the night desk at a hotel. She finds her own signature in the guest book, dated tomorrow. Keep the narration dry.
>
> **Novel Writer** — I saved Mara’s job in her profile, the guest book discovery in the Premise and the dry tone in your writing style. Do you have more notes?
>
> **You** — Call it *Late Checkout*. It’s a mystery. Plan chapters 1 and 2. Keep the signature out of sight until the end of chapter 1.

### Record a chapter you wrote

Save your finished chapter in the novel’s `content/` folder, for example `content/chapter_00001.md`. Ask `novel-writer` to **Record chapter 1**. It updates the Journal, Knowledge and any matching checklist without changing your text. You can do this even if you never planned the chapter.

### Explore an idea or get help

- **`novel-brainstorm`** is optional at every step. Ask “Why would Mara hide the signature from her manager?” or request a whole-book review. You can leave questions open. It saves ideas only with your permission.
- **`novel-guide-me`** answers questions like “What should I do next?” or “When did Mara stop trusting the manager?” Ask for the chapter or file behind an answer.
- **`novel-drafter`** saves rough material, including your words unchanged. Use **`novel-scene-maker`** for a single scene or **`novel-authentic-voice`** to work on a passage or a character’s speech.

## Pictures and comics

Ask `novel-guide-me` to save a chapter illustration prompt or draw a scene. Prompts and pictures go together in `assets/illustrations/`. For a cover, use `novel-cover-art`.

Name the look you want, or choose between **manga**, **manhwa** and **anime**. Each has its own guide to line, faces, shading and layout.

Use `novel-sheets` for reference pictures of characters, extras, creatures, objects or places. It draws each view on its own, redraws it as an editable SVG and places the result on a white canvas with typed labels. To correct one view later, only that view changes. A full sheet uses several pictures from your image allowance, so it tells you the number first.

1. **`novel-comics-plan`** adapts scenes or starts an original comic. Comic chapters can split or combine novel chapters. One comics Spec holds the page checklist, layout, dialogue and prompts.
2. **`novel-comics-generate`** draws unchecked pages from their prompts and reference sheets. It checks each picture before ticking the page.
3. **`novel-comics-revise`** revises a page or sheet. A new picture such as `page_001_v2.png` sits beside the original.

If your AI Tool can’t draw, you can copy the prompts into an image tool. You can also ask for prompts alone.

## Where your writing goes

You can open and edit these files yourself. Keep rough chapters in `draft/chapters/` and outlines in `draft/contents/` at the project root. Each book gets a folder under `novels/` named after its title, so *Late Checkout* lives in `novels/late-checkout/`. Without a title yet, it starts in `novels/untitled/`. Naming the book renames that folder. To change a title later, confirm once and the Premise, folder, links and any existing `meta.json` change together.

These paths are relative to `novels/[novel-name]/`. Files appear as you need them.

| Path | What you’ll find |
| --- | --- |
| `specification/premise.md` | The book’s title, logline, central conflict, theme, genre and notes |
| `specification/spec-YYYY-MM-DD.md` | One batch of chapters. Further batches that day use `-2`, `-3` and so on before `.md` |
| `content/` | Manuscript chapters, including any arc or saga folders |
| `knowledge/` | Characters, voices, locations, world rules, glossary and writing style |
| `knowledge/strategies.md` | What a character can do and what it costs or where it stops working |
| `knowledge/journal/` | Events by chapter in `character-journal.json`, `location-journal.json` and `plot-journal.json` |
| `assets/` | Cover art and prompts, with chapter art in `illustrations/` |
| `comics/` | Dated Specs, `sheets/` and pages such as `chapter_0001/page_001.png` |
| `meta.json` | Publication details such as your pen name, description and tags |

Use `novel-meta` to prepare a listing. Use `novel-uploader-guidelines` to check files or prepare an export for publication. It includes a Cloudflare R2 guide and asks separately before uploading.

## Update

Save your work, then run the Installer again in your project folder and select every AI Tool you want to update.

```sh
npx novel-writer-english@latest
```

- **Workflow files.** Files you never edited update without asking. For a file you changed, choose **Skip** to keep it or **Overwrite** to save a copy and replace it.
- **Tidy up.** If any workflow files are no longer used, the Installer lists them. Press **Enter** for Yes to move them out of the way.
- **Story Lookup.** Choose Yes to refresh its settings. Your own options, such as timeouts, stay. No leaves the settings and cache alone.
- **Your writing.** Your chapters, drafts, `AGENTS.md` and `CLAUDE.md` stay as they are. If a template changed, ask `novel-update-alignment` to check a novel. It shows every change before making it.

Restart your AI Tool when the Installer finishes. Check the [release notes](https://github.com/JeroTan/novel-writer-english/releases) for anything else a new version needs.

Copies are kept in a dated folder under `.novel-writer-backup/` with their original paths. The folder may be hidden. Compare a copy with your current file before restoring it. You can often copy just your edits into the new file.

## Story Lookup

Story Lookup is an optional, read-only connection named `novel-writer` in your AI Tool’s Model Context Protocol (MCP) settings. Ask “What is Mara carrying?” or “What happened in chapter 3?” With several books, include the exact novel folder name. The Journal can mark past events with `flashback: true` so they appear in searches without changing a character’s present possessions, location or relationships.

If you move the project, rerun the Installer in the new folder, select Story Lookup and restart the AI Tool. This refreshes the saved path and resets the project’s lookup cache. If a file format causes trouble, ask `novel-update-alignment` to check that file.

<details>
<summary>What Story Lookup can read</summary>

| Tool | Purpose |
| --- | --- |
| `list_novels` | List folders under `novels/`. |
| `list_chapters` | List chapters at any depth in `content/` and count the written ones. |
| `list_of_characters` | List characters and whether they have Journal events. |
| `search_character` | Find characters by name, alias, role or profile text. |
| `list_of_settings` | List places and their significance. |
| `search_settings` | Search location details. |
| `list_of_glossary` | Find terms by text or category. |
| `list_of_strategies` | Find tactics, who uses them and their limits. |
| `search_journal` | Find events by name, chapter, kind or text. |
| `character_states` | Check current possessions, location, condition and relationships. |
| `validate_story_files` | Check profiles, locations, glossary, Strategies and the three Journal files. |

</details>

## Where the Installer puts files

Each tool folder contains `skills/`, `information/` and `templates/`. These folders may be hidden. Each Novel Skill has its own folder containing `SKILL.md`. Codex CLI and Antigravity share one copy. OpenCode and Gemini CLI also get command files for starting the same Novel Skills by name. The Installer also creates an empty `AGENTS.md` and, for Claude Code, a `CLAUDE.md` that points to it, unless you already have them.

| AI Tool | Tool folder | Optional Story Lookup settings |
| --- | --- | --- |
| Claude Code | `.claude/` | `.mcp.json` |
| Codex CLI | `.agents/` | `.codex/config.toml` |
| Antigravity | `.agents/` | `.agents/mcp_config.json` |
| OpenCode | `.opencode/` | `opencode.json` |
| Gemini CLI | `.gemini/` | `.gemini/settings.json` |

## Unattended installation

Set these environment variables before running `npx --yes novel-writer-english@latest` to skip the npm confirmation and answer the Installer’s questions without a terminal.

| Variable | Values | Default without a terminal |
|---|---|---|
| `NOVEL_WRITER_TOOLS` | Comma-separated list of `claude`, `codex`, `antigravity`, `opencode`, `gemini` | Required |
| `NOVEL_WRITER_MCP` | `yes` to add Story Lookup or `no` to leave settings and cache alone | `yes` |
| `NOVEL_WRITER_CONFLICTS` | `skip` or `overwrite` for files you edited, including any selected for cleanup | `skip` |
| `NOVEL_WRITER_CLEANUP` | `yes` to move files that are no longer used to `.novel-writer-backup/<timestamp>/` or `no` to keep them in place | `no` |

Workflow files you never edited update even with `skip`. To also move files you edited that are no longer used, set cleanup to `yes` and conflicts to `overwrite`. This also replaces other edited workflow files after saving each one in the backup folder.

## Development

Use Node.js 22.12.0 or newer and npm. On macOS and Linux, the interactive prompt tests also need Python 3.9 or newer.

From the repository root, run these commands after cloning.

```bash
npm ci
npm run check
```

`npm run check` runs ESLint, checks types, runs the tests, then packs and installs the package in a temporary project and calls Story Lookup. It needs npm registry access. Use `npm test` for the quicker test suite.

`npm run build` compiles the Installer, Story Lookup and tests into `dist/`. Both `npm test` and `npm pack` rebuild automatically.

The Node.js 22.12.0 minimum requires ESLint 9 and the `eslint-visitor-keys` 4 override for TypeScript linting. ESLint 10 and visitor keys 5 require at least 22.13.0 on Node 22. [ESLint 9 reached end of life on August 6, 2026](https://eslint.org/version-support/).

To release a version, merge the changes into `main` and publish a GitHub release tagged with `v` followed by the version in `package.json` (for example, `v2.0.0`). The workflow verifies the tag and commit, runs the full checks and publishes the package to npm.

## Attribution

This project is a translation and re-architecture of the original work by [wordflowlab](https://github.com/wordflowlab). The original [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) repository provided the foundational methodology, skill architecture, and command templates that this project builds upon.

## License

MIT
