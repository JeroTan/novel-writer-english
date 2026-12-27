---
name: novel-guide-me
description: "Answer questions about the workflow, craft or a novel and make chapter illustrations. Use when the author asks what to do next, how to draft, what happened when, who trusts whom, what someone carries, or for a chapter picture or prompt. Not for developing ideas or changing the manuscript."
argument-hint: "[Optional: question, novel, chapter or scene to illustrate]"
---

# Answer a question about the novel

Give the answer first and show where it comes from. Leave all files untouched unless the author asks to save a chapter illustration prompt or make the picture.

## Read

For a general how-to, go straight to the relevant guide. For a craft question, open the matching guide in `[user_agent]/information/writing/`. For genre, start with `[user_agent]/information/genre/finding-your-genre.md`. For a question about a project, identify `./novels/[novel-name]/`, including `untitled`. If several novels fit, ask which one.

Prefer Story Lookup (`novel-writer`) for focused reads. Use `list_novels` to distinguish projects and `list_chapters` to locate chapters. Without it, read the files directly and search `./novels/[novel-name]/content/` at every depth. Check the passages that support the answer.

## Steps

### What comes next?

Read `[user_agent]/information/guide/workflow.md`. For a blank page or a stalled chapter, try `[user_agent]/information/guide/getting-started.md`.

Check for a working title and genre in `./novels/[novel-name]/specification/premise.md` and related drafts in `./novels/[novel-name]/draft/`. Check `./draft/` at the project root too if it exists. Find the Spec covering the requested chapters in `./novels/[novel-name]/specification/`, including numbered batches from the same date. Compare the checklist with chapters on disk. Treat a file marked `empty: true` or with no prose as unwritten. Flag missing or unwritten chapters with checked boxes. Check written chapters for Journal events by chapter number. If a written chapter has no events or its box is unchecked, offer **Record** in /novel-writer to bring the records up to date without touching the text.

Use the workflow guide to recommend the next step that fits the evidence. For example, “Chapters 1 and 2 are written. Chapter 3 is still a draft, and the Spec covers it. Shall I use /novel-writer to expand it?”

For manual drafting, explain that chapter drafts go in `./novels/[novel-name]/draft/chapters/`. Prefer `chapter_00001.md` and recognize existing names like `ch1.md` or `[1-5].md`. Keep arc material in `draft/contents/` beside it. Show how to leave a cue for /novel-writer when useful.

- `@#@ FILL @#@ The sisters bargain for passage. @#@ END FILL @#@` expands a beat into prose.
- `@#@ DESCRIBE @#@ The ferry grounds on the reef. @#@ END DESCRIBE @#@` adds sensory detail to the action.
- `@#@ FLASHBACK @#@ Their father's last crossing. @#@ END FLASHBACK @#@` opens a scene in the past.

### What does the story establish?

Respect the requested chapter cutoff. Use `[user_agent]/information/guide/story-files.md` to find the relevant Knowledge and interpret the Journal in `./novels/[novel-name]/knowledge/journal/`. For events, use `search_journal` by name, chapter or kind. Follow all matching pages and mention warnings. For a character's state through a given chapter, skip events with `flashback: true`. Keep them for questions about the past.

- **Characters.** Use `character_states` for current possessions, location and condition. For an earlier chapter or a manual lookup, follow the story files guide to total items and find the last known state in `character-journal.json` through that chapter. Flag negative totals. Check present-day event descriptions for items with unknown amounts and mention them separately from counted items. Use the last present-day event for the chapter number. If there is none, say the present state is unknown.
- **Relationships.** Follow `[user_agent]/information/guide/relationships.md`. Explain each side of the bond, what changed it and where their goals or loyalties could clash.
- **Timeline.** Follow `[user_agent]/information/guide/timeline.md`. Summarize events by `storyTime` and clues in the text. Check elapsed time, travel, ages and simultaneous events. Keep record timestamps out of the chronology.
- **Places and plot.** Use `location-journal.json` for who was present and what changed there. Trace a thread in `plot-journal.json` from planting through hints to any payoff. For an earlier point, infer open or resolved from events up to then, even if the current status differs.
- **Facts and abilities.** Check the relevant profile, setting, glossary entry or world rule. Use `list_of_strategies` or `./novels/[novel-name]/knowledge/strategies.md` for tactics, limits and costs.
- **Consistency.** Use `validate_story_files` if available. Otherwise check Knowledge against its templates and parse the three Journal files against the story files guide. Use `[user_agent]/information/checks/consistency.md` to compare names, titles and facts with the requested chapter or the latest one. Report missing files separately from errors.

Cite the chapter or file. Separate events on the page from plans and inferences. If evidence is missing, say what remains unknown. If accounts disagree, show both briefly, ask which holds and continue with the rest.

### Chapter illustrations

For a scene with people, use `[user_agent]/information/pictures/art-styles.md` to match the chosen look or offer choices.

For clean lines, a vector look or editable art, follow `[user_agent]/information/pictures/clean-illustration.md` and keep the SVG beside the PNG.

1. Use `[user_agent]/information/pictures/illustration-prompt.md` for the chosen moment or chapter. Show the placement cue and each full prompt in chat. Distinguish proposed details from established ones. For a prompt in chat alone, stop here.
2. To save a prompt or make a picture, save the full prompt in `./novels/[novel-name]/assets/illustrations/`, for example as `chapter_00003_altar.md`. Choose a free base name for all files. Never overwrite existing work.
3. For a saved prompt alone or if a needed picture tool is unavailable, say the prompt is ready to paste and stop. Before making more than one picture, state the count, explain that each uses the author's image allowance and wait for a yes.
4. Generate with matching references when supported, unless drawing directly in SVG or reconstructing a supplied picture. Save each picture beside its prompt with the same base name and actual image extension. Open it and check the moment and identifying details against the chapter. Compare the style at thumbnail and full size. If it misses, name the mismatch, tighten the wording and offer to draw it again. Report the saved paths and any missing or unverified pictures.

## Finish

Suggest one next skill with a reason and continue with it on a yes. Hand off requests to explore possibilities to /novel-brainstorm, changes to settled facts or the title to /novel-specify, and chapter corrections to /novel-editor. For a file format problem, offer /novel-update-alignment.
