---
name: novel-comics-generate
description: "Draws unchecked comic pages from their saved prompts and reference sheets. Use when the author asks to generate pictures from a comics Spec or resume an unfinished batch. Not for planning pages, creating sheets or changing a finished page."
argument-hint: "[Optional: comics Spec, chapter or page range]"
---

# Draw planned comic pages

Make the requested pages in reading order. Keep the checklist accurate so the author can resume after any page.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel or batch if unclear. For a title change follow `[user_agent]/information/guide/story-files.md`.

- Find the matching `comics/spec-YYYY-MM-DD.md`, including numbered batches from the same date. Read its format, **Needed sheets**, checklist and selected page sections. If the plan or a prompt is missing, offer /novel-comics-plan to fill the gap.
- Read `[user_agent]/information/pictures/comics.md` for continuity and lettering checks. Compare neighboring sections and existing pictures. Open the named sheet pictures and prompts under `comics/sheets/`. Offer /novel-sheets first for steadier drawings of recurring characters.
- Use `[user_agent]/information/pictures/art-styles.md` to check the page look against **Format** and carry its style wording into every prompt.
- If a detail is missing, prefer Story Lookup when available or read the relevant scene in `content/` and entries in `knowledge/`. If sources conflict, briefly ask which to follow.

## Steps

1. Check every tick in the requested range, or the whole Spec if no range is given. Verify the file at **Picture** before counting a page as done. If the picture is missing, name the page and offer to clear the tick or draw it again. Wait for the choice. If all pictures are verified and checked, report that and stop.
2. For each unchecked page in range, match the comic chapter and page number to its current **Prompt**. Ignore earlier versions. If the prompt lacks the full style block or conflicts with **Format**, settle the missing choices and show any changes for a yes before drawing. Check the destination of each picture. If a file already exists, verify it belongs to this prompt and run the checks under Save before ticking it. If unsure, ask. Never replace an existing picture or count an earlier version as a new one.
3. Show each remaining saved prompt in full in the reply, unless just shown during planning. For prompts alone or without an image tool, say they are ready to paste, leave those pages unchecked and go to Finish.
4. Before making multiple pictures, state the number still needed and explain that each uses the author's image allowance. Wait for a yes unless this exact batch was just confirmed.
5. Attach settled sheets in the same style as the page. Name the faces, costumes, props, places and drawing details to match. Use the previous picture for a continuous scene when useful. If a sheet is missing, uses a different style or can't be attached, say so and use the visual descriptions.
6. Generate one page from its saved prompt. Complete the save and check below before starting the next.

## Save

Save or copy the result to `./novels/[novel-name]/comics/chapter_0001/page_001.png`. Use four digits for the comic chapter and three for the page. Export a real PNG. For a revision use the pending path in **Picture**, such as `page_001_v2.png`.

Open the saved picture. At thumbnail size, could it pass for a photo, oil painting or pencil portrait when the author wanted ink or cel art? At full size compare the eyes, nose, mouth, jaw, skin, hands, hair, lines and shading against **Format** and the sheets. Check the action, continuity and lettering against the prompt and neighboring pages.

If the style misses, say exactly where, tighten that part of the prompt and offer to draw the page again. Leave it unchecked even if every word is right. If generation, copying or verification fails, report the problem, keep the prompt and preserve completed pages.

Once style, story and lettering all match, record the verified path in **Picture** and tick that page in the same Spec. Show changes and get a yes before replacing any of the author's writing.

## Finish

List verified paths, visual or lettering issues and pages still unchecked. Offer /novel-comics-revise for corrections and continue on a yes.
