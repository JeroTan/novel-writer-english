# Novel Writer English

Plan a novel, draft one chapter at a time, and review it against earlier chapters. Your manuscript, plans and character notes stay together in a folder you choose. You can open and edit them yourself.

The Installer supports **Claude Code, Codex CLI, Antigravity, OpenCode and Gemini CLI**. You need at least one of these AI tools and [Node.js](https://nodejs.org/) **22.12.0 or newer**.

[Install](#install) · [Update an existing project](#update-an-existing-project) · [Find a renamed command](#command-names) · [Story Lookup](#story-lookup)

## Install

1. Create a folder for your novel or open your existing project folder. Open a terminal in that folder. On Windows, you can right-click the folder and choose **Open in Terminal**.
2. Run `node --version`. If the command is missing or the version is older than 22.12.0, install a current version of Node.js and reopen your terminal.
3. Run this command in the same folder.

   ```sh
   npx novel-writer-english@latest
   ```

4. If npm asks to install the package, confirm. Use the arrow keys to move, **Space** to select or clear a tool and **Enter** to continue. Leave only the tools you use selected. Gemini CLI starts unchecked.
5. Choose whether to add **Story Lookup**. Press **Enter** for Yes. It lets your AI tool look up details in your story without changing anything. If you choose No, the writing commands can still read your files directly.
6. Open that same folder in your AI tool and restart the tool so it finds the new commands. You’ll also find a short guide called `NOVEL_WORKFLOW.md` in the folder.

## Start writing

Type Novel Commands in **your AI tool’s chat**. In **Codex CLI**, start every command with `$`. In **Claude Code, Antigravity, OpenCode and Gemini CLI**, use `/`.

| What you want to do | Codex CLI | Other tools |
|---|---|---|
| Start a project | `$novel-constitution` | `/novel-constitution` |
| Find your next step | `$novel-guide-me` | `/novel-guide-me` |
| Give the planner instructions | `$novel-planner plan next 5 chapters` | `/novel-planner plan next 5 chapters` |

For your first request, try “I’m writing a quiet mystery set in a seaside hotel. Help me decide how much to reveal in each chapter.” Put that sentence after the constitution command.

### The eight steps

| Step | Command | What you’ll do |
|---|---|---|
| 1 | `/novel-constitution` | Set the tone, pacing and rules you want the story to follow. |
| 2 | `/novel-specify` | Describe the premise, characters and world. |
| 3 | `/novel-clarify` | Answer questions about gaps or contradictions. |
| 4 | `/novel-planner` | Map out chapters, turning points and character arcs. |
| 5 | `/novel-task-manager` | Turn the plan into a chapter checklist. |
| 6 | `/novel-writer` | Draft a chapter using the plan and any draft material you provide. |
| 7 | `/novel-editor` | Review suggested edits to one chapter. Approve or skip each change, then confirm before applying edits. |
| 8 | `/novel-reviewer` | Check continuity across chapters, open plot threads and the state of the manuscript. |

Repeat steps 6–8 as you write. You can return to the planner when the story changes. The 26 Novel Skills provide guidance on topics such as pacing, dialogue and genre as you work. You don’t have to start them yourself.

## Update an existing project

1. Save your work and make a separate copy of any templates, commands, skills or guides you’ve customized. The cleanup backup covers **only the older files listed for moving**. It won’t recover files you choose to overwrite.
2. In the original project folder, run `npx novel-writer-english@latest` again. Select each tool you want to update. Choose Yes for Story Lookup to refresh its settings, especially if you moved or renamed the project. Choosing No leaves any existing lookup in place.
3. Review the list of older files, if shown. Choose Yes to move them, including your edits, to `.novel-writer-backup/<timestamp>/`. Press **Enter** to leave them in place. Old commands may still appear if you keep them. The Installer leaves unrecognized files alone.
4. For an existing file, choose **Skip** to keep your copy or **Overwrite** to replace it. **Skip all remaining** and **Overwrite all remaining** apply across the selected tools. If you keep an old guide, use the [table below](#command-names) for the new names. To refresh just the guide, skip other conflicts and choose Overwrite for `NOVEL_WORKFLOW.md`.
5. Restart your AI tool and update any saved prompts that use old names.

### Restore an older file

Show hidden files in your file manager. Open `.novel-writer-backup/` in your project and choose the folder dated for that update. Copy the file back to the same location relative to your project, recreating folders if needed.

For example, copy `.novel-writer-backup/<timestamp>/.claude/commands/planner.md` to `.claude/commands/planner.md`. If a file already exists there, save a copy and compare the two before replacing it. To keep using the new command, you can instead copy just your edits into its new file. Restart your AI tool afterward.

## Command names

All 29 names now start with `novel-`. The first column shows the old name without any tool prefix. The second shows what to type now. **In Codex CLI, replace the leading slash with a dollar sign**, as in `$novel-planner`.

| Old name | Current command | Use it to |
|---|---|---|
| constitution | `/novel-constitution` | Set creative principles |
| specify | `/novel-specify` | Define your story |
| clarify | `/novel-clarify` | Resolve open questions |
| planner | `/novel-planner` | Plan chapters |
| task-manager | `/novel-task-manager` | Make a chapter checklist |
| writer | `/novel-writer` | Write a chapter |
| editor | `/novel-editor` | Edit a chapter |
| reviewer | `/novel-reviewer` | Review the project |
| utility-guide-me | `/novel-guide-me` | Find the next step |
| utility-drafter | `/novel-drafter` | Explore an idea in a rough draft |
| utility-scene-maker | `/novel-scene-maker` | Draft one scene |
| utility-checklist | `/novel-checklist` | Run a quality checklist |
| utility-track-init | `/novel-track-init` | Set up tracking files |
| utility-track | `/novel-track` | Look up or update details in your tracking files |
| utility-timeline | `/novel-timeline` | Check the order of events |
| utility-relations | `/novel-relations` | Track relationships |
| utility-meta | `/novel-meta` | Record the title, author, genre and tags |
| utility-expert | `/novel-expert` | Ask for a specialist’s perspective |
| utility-authentic-voice | `/novel-authentic-voice` | Remove clichés, vary sentence rhythm and add sensory detail |
| utility-authenticity-audit | `/novel-authenticity-audit` | Find clichés and repetitive phrasing |
| utility-command-cross-check | `/novel-command-cross-check` | Check whether a file created by a Novel Command still matches its current format |
| comics-planner | `/novel-comics-planner` | Adapt chapters into a comic page plan |
| comics-task | `/novel-comics-task` | Track work on comic pages |
| comics-chapter-pages-prompt | `/novel-comics-chapter-pages-prompt` | Create image prompts for comic pages |
| comics-revise-prompt | `/novel-comics-revise-prompt` | Revise a page or reference sheet prompt |
| utility-character-sheets-prompt | `/novel-character-sheets-prompt` | Describe a character for a reference sheet |
| utility-settings-sheets-prompt | `/novel-settings-sheets-prompt` | Describe a place for a reference sheet |
| utility-object-sheets-prompt | `/novel-object-sheets-prompt` | Describe an object for a reference sheet |
| utility-npc-sheets-prompt | `/novel-npc-sheets-prompt` | Describe background characters or creatures |

## Where your writing goes

The Installer sets up the writing tools. The commands create story files as you work. In these examples, replace `[name]` with your novel’s folder name.

| Location | Contents |
|---|---|
| `memory/constitution.md` | Your creative principles |
| `draft/chapters/` | Optional rough drafts you want the writer to use |
| `stories/[name]/specification.md` | Premise and a map of your story notes |
| `stories/[name]/creative-plan.md` | Chapter plan |
| `stories/[name]/tasks.md` | Chapter checklist and review log |
| `stories/[name]/content/` | Manuscript chapters, sometimes grouped in subfolders |
| `stories/[name]/knowledge/` | Characters, locations, world rules and glossary |
| `stories/[name]/tracking/` | Character states, plot threads, relationships and timeline |

For a long book, a plan, specification or task list may become an index. Open the matching folder and read `_main.md` to find the section you need.

## Story Lookup

If you choose Yes, the Installer adds a read-only connection named `novel-writer` using the Model Context Protocol (MCP). Ask your AI tool a question like “Where was Mara last seen?” or “How many chapters have I written?” If you have several novels, include the exact folder name. Story Lookup treats `A-B` and `A_B` as separate books.

You can check for `novel-writer` in your tool’s MCP settings after restarting. If you move the project, run the Installer again in the new folder and select Story Lookup. This updates the saved project location and rebuilds the lookup cache.

<details>
<summary>What Story Lookup can read</summary>

| Tool | Purpose |
|---|---|
| `list_novels` | List novel folders under `stories/`. |
| `list_chapters` | Count and list chapters in `content/`, including nested folders. |
| `list_of_characters` | List characters and whether they have tracking records. |
| `search_character` | Find characters by name, alias, role or profile text. |
| `list_of_settings` | List places and their significance. |
| `search_settings` | Search location details. |
| `list_of_glossary` | Find terms by text or category. |
| `character_states` | Look up a character’s condition, location or possessions. |
| `validate_story_files` | Check knowledge and character tracking file formats. |

</details>

## Where the Installer puts files

These folders may be hidden. Each tool’s templates sit in a `templates/` folder beside its `skills/` folder. Each Novel Skill has its own folder containing `SKILL.md`.

| AI tool | Novel Commands | Novel Skills | Optional Story Lookup settings |
|---|---|---|---|
| Claude Code | `.claude/skills/novel-*/SKILL.md` | `.claude/skills/` | `.mcp.json` |
| Codex CLI | `.agents/skills/novel-*/SKILL.md` | `.agents/skills/` | `.codex/config.toml` |
| Antigravity | `.agents/skills/novel-*/SKILL.md` | `.agents/skills/` | `.agents/mcp_config.json` |
| OpenCode | `.opencode/commands/novel-*.md` | `.opencode/skills/` | `opencode.json` |
| Gemini CLI | `.gemini/commands/novel-*.toml` | `.gemini/skills/` | `.gemini/settings.json` |

Codex CLI and Antigravity share one copy of the commands, skills and templates. If you select both, you’ll only be asked once about each shared file.

## Unattended installation

Set these environment variables before running `npx --yes novel-writer-english@latest` to skip the npm confirmation and answer the Installer’s questions without a terminal.

| Variable | Values | Default without a terminal |
|---|---|---|
| `NOVEL_WRITER_TOOLS` | Comma-separated list of `claude`, `codex`, `antigravity`, `opencode`, `gemini` | Required |
| `NOVEL_WRITER_MCP` | `yes` to add Story Lookup or `no` to leave settings and cache alone | `yes` |
| `NOVEL_WRITER_CONFLICTS` | `skip` or `overwrite` existing workflow files | `skip` |
| `NOVEL_WRITER_CLEANUP` | `yes` to move listed files from older installs to `.novel-writer-backup/<timestamp>/` or `no` to keep them in place | `no` |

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

To release a version, merge the changes into `main` and publish a GitHub release tagged with `v` followed by the version in `package.json` (for example, `v1.6.0`). The workflow verifies the tag and commit, runs the full checks and publishes the package to npm.

## Attribution

This project is a translation and re-architecture of the original work by [wordflowlab](https://github.com/wordflowlab). The original [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) repository provided the foundational methodology, skill architecture, and command templates that this project builds upon.

## License

MIT
