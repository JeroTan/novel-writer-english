---
name: novel-sheets
description: "Creates a visual reference sheet and its prompt. Use when the author asks for a character turnaround, NPC or creature design, prop views, a setting sheet or missing comic references. Not for writing profiles, drawing comic pages or revising existing designs."
argument-hint: "[Optional: subject, scene, visual direction or list of missing sheets]"
---

# Make reference sheets

Give the author a reusable prompt and, when possible, a picture of each subject as it should appear across scenes.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel if unclear. For a title change follow `[user_agent]/information/guide/story-files.md`.

Use the request or the comics Spec's **Needed sheets** to identify each subject. Ask about an ambiguous name. Read only the matching guide and entries under `knowledge/`.

| Subject | Guide | Knowledge | Save in |
| --- | --- | --- | --- |
| Individual character | `[user_agent]/information/pictures/character.md` | `character-profiles.md`, `character-voices.md` | `comics/sheets/characters/` |
| Minor figure, group or creature | `[user_agent]/information/pictures/npc.md` | `world-setting.md`, `character-profiles.md` | `comics/sheets/npc/` |
| Object or vehicle | `[user_agent]/information/pictures/object.md` | `glossary.md`, `world-setting.md` | `comics/sheets/objects/` |
| Place | `[user_agent]/information/pictures/setting.md` | `locations.md`, `world-setting.md` | `comics/sheets/settings/` |

Prefer Story Lookup when available. Otherwise read the files, including relevant scenes in `content/` for the subject's state at that point. Check supplied references, existing sheets and relevant pages in `comics/spec-YYYY-MM-DD.md`, including numbered batches from the same date.

## Steps

1. Match the visual style of the comic or the tone of `specification/premise.md` for a standalone sheet. If descriptions conflict, briefly ask which to use. Identify proposed details separately from story facts.
2. Choose views and variants by importance. Give a lead expressions and costume changes that matter across scenes. Give a passing guard just enough detail to recognize the uniform. Show what stays fixed across every view.
3. Write one self-contained prompt per subject. Describe the look directly, identify the references to attach and quote any labels. Keep explanations outside the prompt.

## Save

1. In the matching folder save `[subject]_sheet.md` with the subject, type and full prompt. Use a short, unique filename such as `mara_sheet.md`. Reuse an existing prompt for a missing picture. For changes to an existing sheet use /novel-comics-revise.
2. Show each full prompt in the reply. For prompts alone or without an image tool, say the prompts are ready to paste and skip to step 4.
3. Before making multiple pictures, state the count, explain that each uses the author's image allowance and wait for a yes. Generate with the relevant reference pictures if supported. Save or copy each result beside its prompt with the same base name and actual image extension. Never overwrite an existing picture. Open the saved file and check the identifying details across views.
4. For a comics Spec, update **Needed sheets** with the prompt path and only verified picture paths. Show changes and get a yes before replacing the author's writing. Mark any picture still missing. Leave page checkboxes alone.

## Finish

Report the saved paths and any missing or inconsistent views. Offer /novel-comics-generate for planned pages or /novel-comics-plan to start a comic, and continue on a yes.
