---
name: novel-comics-revise
description: "Revises a comic page or reference sheet from feedback and keeps the earlier picture. Use when the author asks to correct a prompt, fix a visual detail or redraw a page or sheet. Not for planning a new comic or generating the next unchecked pages."
argument-hint: "[Optional: comic chapter and page or sheet name, feedback and reference picture]"
---

# Revise a comic page or sheet

Change the prompt to address the feedback. Keep the new picture beside the old one so the author can compare them.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel, page or sheet if unclear. For a title change follow `[user_agent]/information/guide/story-files.md`.

- Read the feedback, current prompt, picture if present and supplied references. Find the matching `comics/spec-YYYY-MM-DD.md` by chapter and page or **Needed sheets**, including numbered batches from the same date. A standalone sheet needs no Spec.
- For a page, read both neighboring sections, their pictures if available and the sheets in use. Follow `[user_agent]/information/pictures/comics.md` for continuity, dialogue and bubble placement.
- For a sheet in `comics/sheets/`, check the pages that use it and read only the relevant guide, `[user_agent]/information/pictures/character.md`, `[user_agent]/information/pictures/npc.md`, `[user_agent]/information/pictures/object.md` or `[user_agent]/information/pictures/setting.md`.
- For disputed details prefer Story Lookup when available or check the source scene in `content/` and relevant entries in `knowledge/`. Briefly ask which version to follow if facts conflict.

## Steps

1. Turn the feedback into visible directions. For example, put the key in the courier's left hand and keep the right hand on the rail. Keep everything outside the change consistent, including exact lines, captions and bubble order.
2. Check the result against adjacent pages. If the change breaks a handoff, propose a transition or an extra beat. For a changed design, identify the pages it affects. Leave unrelated pages and pictures alone.
3. Choose the next unused suffix for that subject or page, starting at `_v2`, then `_v3`. Check existing prompts, pictures and pending paths in the Spec. Never overwrite an earlier picture.
4. Show the proposed prompt and Spec changes. Get a yes before replacing the author's writing.

## Save

- **Page.** Keep the previous prompt in full with its picture path in that page section under a version label such as `### Version 1`. Put only the current prompt under `### Prompt`. Update affected fields and set **Picture** to the pending path, for example `comics/chapter_0001/page_001_v2.png`. Clear the tick until the new picture is verified.
- **Sheet.** Save a new prompt beside the original, for example `comics/sheets/characters/mara_sheet_v2.md`. Preserve existing metadata and refresh the update date if present. In the relevant Spec update **Needed sheets** and affected references. Mark the new picture as pending. Keep earlier sheets.

Show the full saved prompt in the reply. For prompts alone or without an image tool, say the prompt is ready to paste and go to Finish. Before making multiple pictures, state the count, explain that each uses the author's image allowance and wait for a yes.

Generate with the previous picture and matching sheets as references when supported. Save or copy the result to the new page path or beside the new sheet prompt with its base name and actual image extension. Open the saved picture and check the correction and unchanged details. Only then record the verified path in **Picture** and tick a revised page, or link the sheet in **Needed sheets** if present. If no new file can be verified, report that and leave the revision pending.

## Finish

Give the prompt location, verified picture paths and any remaining differences. Offer /novel-comics-generate for remaining unchecked pages or /novel-comics-plan for a needed transition, and continue on a yes.
