---
name: novel-guide-me
description: "Answer questions about the workflow or a novel. Use when the author asks what to do next, how to draft, what happened when, who trusts whom, what someone carries, or for a chapter illustration prompt. Not for developing ideas or changing the manuscript."
argument-hint: "[Optional: question, novel, chapter or scene to illustrate]"
---

# Answer a question about the novel

Give the answer first and show where it comes from. Work in chat only. Leave files untouched.

## Read

For a general how-to, go straight to the relevant guide. For a question about a project, identify `./novels/[novel-name]/`, including `untitled`. If several novels fit, ask which one.

Prefer Story Lookup (`novel-writer`) for focused reads. Use `list_novels` to distinguish projects and `list_chapters` to locate chapters. Without it, read the files directly and search `./novels/[novel-name]/content/` at every depth. Check the passages that support the answer.

## Steps

### What comes next?

Read `[user_agent]/information/guide/workflow.md`. For a blank page or a stalled chapter, try `[user_agent]/information/guide/getting-started.md`.

Check for a working title and genre in `./novels/[novel-name]/specification/premise.md` and related drafts in `./draft/`. Find the Spec covering the requested chapters in `./novels/[novel-name]/specification/`, including numbered batches from the same date. Compare the checklist with chapters on disk. Flag both missing chapters with checked boxes and existing chapters with unchecked boxes.

Use the workflow guide to recommend the next step that fits the evidence. For example, “Chapters 1 and 2 are written. Chapter 3 is still a draft, and the Spec covers it. Shall I use /novel-writer to expand it?”

For manual drafting, explain that chapter drafts go in `./draft/chapters/`. Prefer `chapter_00001.md` and recognize existing names like `ch1.md` or `[1-5].md`. Keep arc material in `./draft/contents/`. Show how to leave a cue for /novel-writer when useful.

- `@#@ FILL @#@ The sisters bargain for passage. @#@ END FILL @#@` expands a beat into prose.
- `@#@ DESCRIBE @#@ The ferry grounds on the reef. @#@ END DESCRIBE @#@` adds sensory detail to the action.
- `@#@ FLASHBACK @#@ Their father's last crossing. @#@ END FLASHBACK @#@` opens a scene in the past.

### What does the story establish?

Respect the requested chapter cutoff. Use `[user_agent]/information/guide/story-files.md` to find the relevant Knowledge and interpret the Journal in `./novels/[novel-name]/knowledge/journal/`. For events, use `search_journal` by name, chapter or kind. Follow all matching pages and mention skipped records.

- **Characters.** Use `character_states` for current possessions, location and condition. For an earlier chapter or a manual lookup, follow the story files guide to total items and find the last known state in `character-journal.json` through that chapter.
- **Relationships.** Follow `[user_agent]/information/guide/relationships.md`. Explain each side of the bond, what changed it and where their goals or loyalties could clash.
- **Timeline.** Follow `[user_agent]/information/guide/timeline.md`. Summarize events by `storyTime` and clues in the text. Check elapsed time, travel, ages and simultaneous events. Keep record timestamps out of the chronology.
- **Places and plot.** Use `location-journal.json` for who was present and what changed there. Trace a thread in `plot-journal.json` from planting through hints to any payoff. For an earlier point, infer open or resolved from events up to then, even if the current status differs.
- **Facts and abilities.** Check the relevant profile, setting, glossary entry or world rule. Use `list_of_strategies` or `./novels/[novel-name]/knowledge/strategies.md` for tactics, limits and costs.
- **Consistency or `--check`.** Use `validate_story_files` if available. Otherwise check Knowledge against its templates and parse the three Journal files against the story files guide. Use `[user_agent]/information/checks/consistency.md` to compare names, titles and facts with the requested chapter or the latest one. Report missing files separately from errors.

Cite the chapter or file. Separate events on the page from plans and inferences. If evidence is missing, say what remains unknown. If accounts disagree, show both briefly, ask which holds and continue with the rest.

### Illustration prompt

Use `[user_agent]/information/pictures/illustration-prompt.md` for the chosen moment or chapter. Give the placement cue and a self-contained prompt in chat. Keep proposed visual details distinct from established ones.

## Finish

Suggest one next skill with a reason and continue with it on a yes. Hand off requests to explore possibilities to /novel-brainstorm, changes to settled facts or the title to /novel-specify, and chapter corrections to /novel-editor. For a file format problem, offer /novel-update-alignment.
