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
- Read `[user_agent]/information/pictures/comics.md` for continuity and lettering checks. Compare neighboring sections and existing pictures. Open the named sheet pictures and prompts under `comics/sheets/`.
- If a detail is missing, prefer Story Lookup when available or read the relevant scene in `content/` and entries in `knowledge/`. If sources conflict, briefly ask which to follow.

## Steps

1. Select unchecked pages within the requested range, or all unchecked pages in this Spec. Match each to its saved **Prompt** by comic chapter and page. If all are checked, report that and stop.
2. Check the destination of each picture. If a file already exists, verify it belongs to this prompt before ticking it. If unsure, ask. Never replace an existing picture or count an earlier version as a new one.
3. Show each remaining saved prompt in full in the reply, unless just shown during planning. For prompts alone or without an image tool, say they are ready to paste, leave those pages unchecked and go to Finish.
4. Before making multiple pictures, state the number still needed and explain that each uses the author's image allowance. Wait for a yes unless this exact batch was just confirmed.
5. For each page attach the matching sheet pictures as references for faces, costumes, props and places. Use the previous picture for a continuous scene when useful. If a reference is missing or the tool takes only text, say so and use the visual descriptions. Offer /novel-sheets for missing designs.
6. Generate one page from its saved prompt. Complete the save and check below before starting the next.

## Save

Save or copy the result to `./novels/[novel-name]/comics/chapter_0001/page_001.png`. Use four digits for the comic chapter and three for the page. Export a real PNG. For a pending revision use the new version named in the Spec, such as `page_001_v2.png`.

Open the saved file and check the page against its prompt, references and neighbors. Only then record its path in the page section and tick that page in the same Spec. Show changes and get a yes before replacing any of the author's writing. If generation, copying or verification fails, keep the prompt and leave the page unchecked. Report the problem and preserve completed pages.

## Finish

List verified paths, visual or lettering issues and pages still unchecked. Offer /novel-comics-revise for corrections and continue on a yes.
