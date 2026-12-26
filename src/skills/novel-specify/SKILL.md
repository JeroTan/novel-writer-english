---
name: novel-specify
description: "Organize story material into a Premise and Knowledge. Use when the author wants to start a novel, save a pile of notes or add settled details over time. Not for exploring possibilities in conversation or planning chapters."
argument-hint: "[Optional: any story material]"
---

# Put the story in order

Take whatever the author has, in any order and over as many messages as they like. Save it where it belongs and show what went where.

## Read

Use `[user_agent]/information/guide/story-files.md` for file locations, templates and title changes. Check `./novels/[novel-name]/` first. Ask which novel if unclear. For a new story without a title, follow the guide to choose a free `untitled` folder.

Read `./novels/[novel-name]/specification/premise.md` if present and just the entries the new material touches. Prefer Story Lookup for focused reads when available, or read the files under `knowledge/` directly.

## Steps

Start with the material at hand. If there's none yet, invite a scene, a line of dialogue or anything the author knows. Don't open with questions about title or genre. Leave gaps open.

As each message arrives, separate settled details from possibilities. If two details clash, name both briefly and ask which holds. Keep going with the rest. For a conflict that spans chapters, use `[user_agent]/information/checks/consistency.md`.

Offer help where it fits.

- For a detail or promise left hanging, use `[user_agent]/information/checks/forgotten-elements.md`.
- For a missing name or title, offer choices from `[user_agent]/information/writing/namecraft.md`.
- For a character's motives, use `[user_agent]/information/writing/character-depth.md`. Suggest /novel-authentic-voice to develop how they speak.
- For clever wins, offer to record Strategies. Ask what the character can do and where it stops working. For a surprise turn, use `[user_agent]/information/writing/reversal-techniques.md`.
- If genre is uncertain, use `[user_agent]/information/genre/finding-your-genre.md` and offer the closest guides it links to. Explain what each would lead a reader to expect.

## Save

Create the Premise from `[user_agent]/templates/specification/premise.md` on the first story input. Update it in place thereafter. Preserve the year started and refresh the last update. Follow the guide for title changes. When the author names an untitled novel, use that title without asking again. Show other changes to existing writing and get a yes before replacing it.

Keep the logline to one sentence and the core premise to the central choice, conflict and stakes. Put genre under Theme. Use Notes bullets for scene ideas and open questions. For a full scene, outline or chapter notes, offer **Keep as is** in /novel-drafter. On a yes, link the verified draft from Premise Notes. Keep suggestions out until the author chooses them.

Create other files only when there's material for them. Use the guide's file map and linked templates for `./novels/[novel-name]/knowledge/`. Split a single thought across entries when needed. “Len whispers in the tower because the bells wake the dead” gives Len a voice cue, the tower a hazard and the world a rule. Put writing principles in `writing-style.md`. Preserve exact names, headings, required fields and existing detail. Follow the guide's rule for unsettled fields. Run `validate_story_files` after Knowledge changes when available.

When publication details come up, create `./novels/[novel-name]/meta.json` from `[user_agent]/templates/meta.json` if missing. Fill in known details, preserving existing values and types. Leave unknowns open.

After each save, list the actual details by category. For example, “Characters: Len repairs bells. Locations: West Tower has no stairs. Notes: Could someone be living up there?” Keep unsaved conflicts separate. Invite more material.

If the novel is still in an `untitled` folder, say so once after the first save. Explain that its title will also name the folder and that a working title is fine for now. Keep taking notes either way.

## Finish

When the author is ready to plan, settle any missing working title and genre and save both. Either can change later. Offer /novel-plan for the first stretch of story and continue on a yes.
