# Writing your novel

In your AI Tool’s chat, ask for what you need or type a Novel Skill followed by your request.

| AI Tool | Try this |
| --- | --- |
| Codex CLI | `$novel-specify My lighthouse keeper is afraid of the dark.` |
| Claude Code, Antigravity, OpenCode, Gemini CLI | `/novel-specify My lighthouse keeper is afraid of the dark.` |

Use the same prefix for the other Novel Skills. If the suggested next step fits, say yes to continue.

## From notes to a chapter

1. **`novel-specify`** takes notes in any order and shows where it saved them. Choose a working title and genre before planning.
2. **`novel-plan`** reads your drafts and makes one plan (a Spec) with a checklist for the chapters you choose.
3. **`novel-writer`** writes a chapter or records one you wrote. Choose **Record** to update the Journal, story facts and any matching checklist without changing your prose.
4. **`novel-editor`** shows exact changes. Approve, skip or discuss each one, then confirm which edits to apply.

Use `novel-brainstorm` anytime to test an idea or review the whole book. It saves only what you agree to keep.

## Find your work

Each book has its own folder under `novels/`. It’s called `untitled` until you choose a title.

- `draft/` holds your rough chapters, outlines and ideas.
- `specification/` holds the Premise in `premise.md` and your dated Specs.
- `content/` holds your chapters. `knowledge/` holds settled facts, and `knowledge/journal/` records what happened in each chapter.
- `assets/` holds cover art and illustrations. `comics/` holds comic plans, reference sheets and pages.

## Get help

Ask `novel-guide-me` “Where did I leave off?” or “Who had the key at the end of chapter 3?” It can read your files with or without Story Lookup. For a novel made with an older version, use `novel-update-alignment` to preview the conversion. See the [README](https://github.com/JeroTan/novel-writer-english#update) for update and backup instructions.
