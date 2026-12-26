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
- Use `[user_agent]/information/pictures/art-styles.md` to carry the settled look into each new prompt or offer options when the look is open.
- For a sheet correction, follow `[user_agent]/information/pictures/clean-illustration.md` to change one part and render the canvas again.
- For disputed details prefer Story Lookup when available or check the source scene in `content/` and relevant entries in `knowledge/`. Briefly ask which version to follow if facts conflict.

## Steps

1. Turn the feedback into visible directions. For example, put the key in the courier's left hand and keep the right hand on the rail. Keep everything outside the change consistent, including exact lines, captions and bubble order.
2. Check the result against adjacent pages. If the change breaks a handoff, propose a transition or an extra beat. For a changed design, identify the pages it affects. Leave unrelated pages and pictures alone.
3. Choose the next unused suffix for that subject or page, starting at `_v2`, then `_v3`. Check existing prompts, pictures and pending paths in the Spec. Never overwrite an earlier picture.
4. Show the proposed prompt and Spec changes. Get a yes before replacing the author's writing.

## Save

- **Page.** Keep the previous prompt in full with its picture path in that page section under a version label such as `### Version 1`. Put only the current prompt under `### Prompt`. Update affected fields and set **Picture** to the pending path, for example `comics/chapter_0001/page_001_v2.png`. Clear the tick until the new picture is verified.
- **Sheet.** Copy the prompt file and parts folder to unused matching names such as `ines_sheet_v2.md` and `ines_sheet_v2/`. Preserve the originals, metadata and other views. Update the affected prompt and date if present. If there's a Spec, mark the new sheet pending in **Needed sheets**. If the parts are missing, offer /novel-sheets to build them.

Show each changed prompt in full. For prompts alone, say they are ready to paste and go to Finish. Before generating, state how many pictures need making. For more than one, explain that each uses the author's image allowance and wait for a yes.

- For a page, generate from the current prompt. Attach settled sheets in the chosen style when supported. Use the previous picture only if it supports the correction. Save to the new page path.
- For a sheet, edit just the affected SVG in the new folder, or change the typed label in `sheet.svg`. If a fresh reference or cut-out is needed, make only that view using the settled front as reference. Keep each reference under a free name. Render any changed drawing to its PNG in the copy, then render the canvas to the new sheet path, such as `ines_sheet_v2.png` beside its prompt. Never regenerate the whole sheet.

Open the saved picture and check the correction and unchanged details. Compare the style at thumbnail and full size. If it misses, explain where, tighten the wording and offer a redraw. After verification, record the path in **Picture** and tick a revised page. For a sheet with a Spec, link it in **Needed sheets** and update affected references. If a tool is missing or the result is unverified, give the available files and leave the revision pending.

## Finish

Give the prompt location, verified picture paths and any remaining differences. Offer /novel-comics-generate for remaining unchecked pages or /novel-comics-plan for a needed transition, and continue on a yes.
