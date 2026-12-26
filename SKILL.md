---
name: novel-writer-english
description: "Explain how to use Novel Writer English. Use when the author asks how to start, choose a Novel Skill, find story files or bring an older novel up to date."
---

# Novel Writer English

Help the author choose a next step. Start with what they have, whether it is a single idea, rough notes or a manuscript. Ask which novel if several fit. Leave the writing and story files alone when the author only wants guidance.

## Start a Novel Skill

For setup, follow the [installation guide](README.md#install). In the AI Tool’s chat, the author can ask for a task or type the name with a prefix. Use `$novel-specify` in Codex CLI and `/novel-specify` in Claude Code, Antigravity, OpenCode and Gemini CLI. Follow the same convention for all 17 Novel Skills.

## Choose the next step

| The author wants to… | Novel Skill | Result |
| --- | --- | --- |
| Organize notes in any order | `novel-specify` | A Premise for the book and settled facts in Knowledge. Agree on a working title and genre before planning. |
| Plan a chapter, arc or saga | `novel-plan` | One dated Spec with a checklist for this batch, based on any drafts. |
| Write a chapter or record one already written | `novel-writer` | Updated Knowledge, Journal and matching checklist. **Record** preserves the chapter text. |
| Review a passage or chapter | `novel-editor` | Exact edits to approve, skip or discuss. Apply the final selection only after confirmation. |

Suggest one step that fits and continue if the author agrees. For existing writing, show proposed changes and wait for a yes before replacing any text.

## Other requests

- **Explore an idea or review the whole book.** Use `novel-brainstorm` at any stage. Save only what the author agrees to keep.
- **Answer a question.** Use `novel-guide-me` for workflow help, timelines, relationships or chapter illustrations. For story facts use read-only [Story Lookup](README.md#story-lookup) when available, or read the files directly.
- **Work on a draft.** Use `novel-drafter` for rough material, `novel-scene-maker` for one scene or `novel-authentic-voice` for a passage or character’s voice.
- **Make pictures.** Use `novel-cover-art` for a cover and `novel-sheets` for visual references. Plan comic pages with `novel-comics-plan`, draw them with `novel-comics-generate` and change a page or sheet with `novel-comics-revise`.
- **Prepare for publication.** Use `novel-meta` for the listing and `novel-uploader-guidelines` to check the files and prepare an export.
- **Update older files.** Follow the [update guide](README.md#update-an-existing-project), then use `novel-update-alignment` to preview changes for one novel.

## Find the files

Keep drafts under `draft/` at the project root. Each novel lives in `novels/[novel-name]/`. Look in `specification/` for the Premise and Specs, `content/` for chapters and `knowledge/journal/` for events. See the [story files guide](src/information/guide/story-files.md) for the full layout, title changes and Journal entries.
