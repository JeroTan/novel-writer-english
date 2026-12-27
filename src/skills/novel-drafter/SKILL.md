---
name: novel-drafter
description: "Make a loose draft or save the author’s words unchanged. Use when the author asks to keep, sketch, continue, redo, inspect or revise a rough chapter, arc, fragment or idea dump. Not for planning a batch, drafting a single focused scene or writing a finished chapter."
argument-hint: "[Optional: idea, file, chapter or arc and what to change]"
---

# Make a loose draft

Start with the author's idea. Leave room for changes and keep the draft separate from settled story facts.

## Read

Find the target from the named path, the active draft or `./novels/[novel-name]/draft/`. Check `./draft/` at the project root too if it exists. Follow the author's file names. If several novels fit, include `untitled` among the choices and ask which one. If the draft target is still unclear, ask one short question.

Treat everything under `./novels/[novel-name]/content/` as read-only, even when a chapter is open. Continue it in a separate draft or offer /novel-writer to extend the manuscript.

Read the target if it exists. Skim nearby drafts for continuity. For named people, places, terms or rules, prefer focused reads with Story Lookup (`novel-writer`) or read the matching entries in `./novels/[novel-name]/knowledge/`. For a continuation, check the relevant passages under `./novels/[novel-name]/content/`. Consult the Premise and matching Spec in `./novels/[novel-name]/specification/` only when the draft depends on them.

For a change to the novel's title, follow `[user_agent]/information/guide/story-files.md`. A working title on a draft leaves the novel's title alone.

## Steps

- **Keep as is.** Save the supplied text unchanged to a free draft path. Reopen it and compare it with the original, including every line break and tag. Report any mismatch and keep the original intact.
- **New draft.** Follow the idea in the form the author wants. Default to plain story text. For a rough outline, use fragments, beats, bullets or scraps of dialogue.
- **Redo.** Write a fresh take on the whole target as a separate version.
- **Update.** Revise just the requested line, beat, sequence, point of view or tone. Keep the rest intact.
- **More.** Continue from the last beat unless the author names an insertion point or wants a new file.
- **View.** Show or summarize the requested part without editing.

For suggestions, number the options. Quote the current wording if available, give a possible change and explain its effect. Ask “Please choose number(s):” and wait. If the author picks several without giving a reason, ask what to keep from each. Show the combined revision before applying it.

Keep the author's wording where it matters. Mark invented connections as optional and leave gaps like `[Need name]` or `[Need motive]` where a choice is still open. If a detail conflicts with the story, briefly ask which version holds and continue with unaffected material. Leave Knowledge, the Journal and the Spec alone.

## Save

Save where the author asks. Otherwise put every new file in the novel's own `draft/` folder, even if the drafts it follows are still in `./draft/` at the project root. For a new story, start its folder as described in `[user_agent]/information/guide/story-files.md`.

| Material | Path |
| --- | --- |
| Chapter | `./novels/[novel-name]/draft/chapters/chapter_[N].md` |
| Outline | `./novels/[novel-name]/draft/contents/[short-slug].md` |
| Arc | `./novels/[novel-name]/draft/contents/saga_[NNN]/arc_[NNN].md` |
| Idea dump | `./novels/[novel-name]/draft/ideas/[short-slug].md` |

Save new drafts to unused names. For a redo, try `[name]_redo_[YYYYMMDD].md` and add a number if needed. Append a requested continuation. Edit or extend an existing file where it is. Show any proposed replacement and get a yes before overwriting text. Leave suggestions in chat until the author chooses.

## Finish

Report any saved path. Offer /novel-plan to shape the draft into chapters or /novel-writer for a chapter already in a Spec, then continue on a yes.
