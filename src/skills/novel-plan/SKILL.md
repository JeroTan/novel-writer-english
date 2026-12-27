---
name: novel-plan
description: "Make or revise one chapter Spec, from a single chapter to a whole saga. Use when the author wants to plan what to write next or turn drafts into chapter beats. Not for collecting story facts, planning comic pages or writing finished prose."
argument-hint: "[Optional: chapter range, arc, saga or Spec to revise]"
---

# Plan the next chapters

Give the author one Spec for the chosen stretch of story, with a checklist and a section for each chapter.

## Read

Work in `./novels/[novel-name]/`. Ask which novel if unclear. Use `[user_agent]/information/guide/story-files.md` for file locations and title changes.

1. Look first in the novel's `draft/` folder. Read its outlines in `draft/contents/` and chapters in `draft/chapters/`. Check `./draft/` at the project root too if it exists. Match chapter numbers across names such as `chapter_00001.md`, `1.md`, `ch1.md` and ranges like `[1-5].md`. A number on a file ending in `_scene_draft.md` identifies a scene, never a chapter. Ask if a draft's novel or range is unclear.
2. Read `./novels/[novel-name]/specification/premise.md` and check existing Specs in `specification/` for coverage and open boxes. If the Premise, working title or genre is missing, offer /novel-specify and run it on a yes. Resume planning when all three are in place.
3. Prefer Story Lookup when available. Use `list_chapters` in descending order or search `./novels/[novel-name]/content/` recursively, including saga, arc and custom folders. Skip entries marked `empty: true`. When reading files directly, check for prose beyond the heading and summary. Read the last written chapter. Look up relevant Knowledge, writing style and Journal events or read them directly under `knowledge/`.

## Steps

1. Follow the requested scope and level of detail. If unclear, ask how far to plan. Start after the last written chapter, or at chapter 1 for a new novel. For a specific range or revision, start at its boundary and read the preceding ending. If the range overlaps a Spec and the intent is unclear, ask whether to revise it or continue beyond it.
2. Build from the drafts when present. Preserve the order, beats, wording cues and stopping point. Fill gaps only inside the drafted range. With drafts for 1, 3 and 5, bridge 2 and 4. Ask before adding anything outside that range, even a scene after the last beat. With no drafts, build from the Premise and the author's direction.
3. Point out conflicts between drafts, chapters and settled facts briefly. Ask which version holds before relying on it. Leave unrelated decisions open beside the beat they affect.
4. Use `[user_agent]/templates/specification/spec.md`. Set dates, chapters covered and position. For each arc or saga in scope, connect its goals and opposing force to character changes, pressure, setups and payoffs. Follow the author's chosen structure. Keep a light outline brief.
5. Give each unwritten chapter one `- [ ]` line and a matching numbered section with title, pacing tag, short summary, flow and continuity notes. Use concrete beats for the flow, such as “Tie down the clapper → Pull the rope → Hear a bell answer underground.” Trace what carries over, including time, place, injuries, possessions, secrets and loose ends. Include a Strategy when it drives the turn. Keep planned events out of the Journal.

Use the guides that fit the batch.

- For escalation, pauses and numbered sequences, use `[user_agent]/information/writing/pacing.md`. For a missing beat between a setback and the next choice, use `[user_agent]/information/writing/scene-structure.md`.
- For a change of motive, use `[user_agent]/information/writing/character-depth.md`. For a name that blocks the outline, offer choices from `[user_agent]/information/writing/namecraft.md` or leave it tentative.
- For a contest, check `knowledge/strategies.md` and use `[user_agent]/information/writing/reversal-techniques.md` to place the clue before the payoff and carry the cost forward.
- For genre expectations, follow the relevant link in `[user_agent]/information/genre/finding-your-genre.md`.

## Save

For a new batch, create `./novels/[novel-name]/specification/spec-YYYY-MM-DD.md` using today's date. If taken, use `spec-YYYY-MM-DD-2.md`, then `-3` and so on. Never overwrite a batch to reuse its name.

For a requested revision, change that Spec in place. Keep its creation date, completed boxes and unrelated text. Show the changes and get a yes before writing. Refresh the update date. Check that the checklist and sections agree with each other and with chapters already written. Leave drafts and chapters untouched.

## Finish

Show the Spec path, range and any open choices. Offer /novel-writer for the first unwritten chapter and continue on a yes.
