---
name: novel-sheets
description: "Builds a labeled reference sheet from separate views, each with its own prompt. Use when the author asks for a character turnaround, NPC or creature design, prop views, a setting sheet or missing comic references. Not for writing profiles, drawing comic pages or revising existing designs."
argument-hint: "[Optional: subject, scene, visual direction or list of missing sheets]"
---

# Make reference sheets

Give the author a white sheet of labeled views they can correct one at a time. Never generate a whole sheet as one picture.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel if unclear. For a title change follow `[user_agent]/information/guide/story-files.md`.

Use the request or the comics Spec's **Needed sheets** to identify each subject. Ask about an ambiguous name. Read the matching subject guide and entries under `knowledge/`.

| Subject | Guide | Knowledge | Save in |
| --- | --- | --- | --- |
| Individual character | `[user_agent]/information/pictures/character.md` | `character-profiles.md`, `character-voices.md` | `comics/sheets/characters/` |
| Minor figure, group or creature | `[user_agent]/information/pictures/npc.md` | `world-setting.md`, `character-profiles.md` | `comics/sheets/npc/` |
| Object or vehicle | `[user_agent]/information/pictures/object.md` | `glossary.md`, `world-setting.md` | `comics/sheets/objects/` |
| Place | `[user_agent]/information/pictures/setting.md` | `locations.md`, `world-setting.md` | `comics/sheets/settings/` |

Prefer Story Lookup when available. Otherwise read the files, including relevant scenes in `content/` for the subject's state at that point. Check supplied references, existing sheets and relevant pages in `comics/spec-YYYY-MM-DD.md`, including numbered batches from the same date.

For the look, use `[user_agent]/information/pictures/art-styles.md` to follow the author's direction or offer choices when none is settled.

For every sheet, follow `[user_agent]/information/pictures/clean-illustration.md` to prepare the canvas, draw each part and check the result.

## Steps

1. Match the visual style of the comic or the tone of `specification/premise.md` for a standalone sheet. If descriptions conflict, briefly ask which to use. Identify proposed details separately from story facts.
2. Choose views and variants by importance. Give a lead expressions and costume changes that matter across scenes. Give a passing guard just enough detail to recognize the uniform. Show what stays fixed across every view.
3. In the matching folder choose a free base name for the prompts, finished sheet and parts folder, such as `ines_sheet.md`, `ines_sheet.png` and `ines_sheet/`. Reuse existing prompts and parts when resuming. Never overwrite existing work. For changes use /novel-comics-revise.
4. Copy `[user_agent]/templates/comics/sheet.svg` into the parts folder. Set its size, slots, shared baseline and typed labels before drawing.
5. Adapt a style block to the author's look. Cover the eyes, nose, mouth, jaw, skin, hands, hair, proportions, line, shading or tone, palette, background and what to leave out. Use only the parts that fit the subject. Repeat the full look and identifying details in one self-contained prompt per view. Ask for the subject alone on a plain background, fully in frame, without labels. Name the references to attach.

## Save

1. Save the subject, type, full look and prompts by view in the prompt file. Show each prompt in full. For prompts alone or if a needed picture tool is unavailable, give the prompts and canvas and go to step 5.
2. Count the pictures to generate across all sheets. State the count, explain that each uses the author's image allowance and wait for a yes before making more than one.
3. Make the front view first, or the main angle for a place. Check the style, show the picture and settle it with the author before continuing. Update the remaining prompts with its actual proportions. Generate one view at a time with that reference attached when supported. Keep the originals in `references/` inside the parts folder.
4. Draw each view by hand in its own SVG, then render each to a transparent PNG. For painterly work or on request, use cut-outs instead. Place the parts at one scale and render the canvas to the finished sheet PNG. At thumbnail and full size, check each view against the chosen style and references. Name any mismatch, tighten the prompt and offer to redraw just that view. Without a renderer, give the SVGs and list missing outputs.
5. If there's a comics Spec, update **Needed sheets** with the prompt path and only verified picture paths. Mark anything pending. Show changes and get a yes before replacing the author's writing. Leave page checkboxes alone.

## Finish

Report the prompt, parts folder and finished sheet paths and any missing or inconsistent views. Offer /novel-comics-generate for planned pages or /novel-comics-plan to start a comic, and continue on a yes.
