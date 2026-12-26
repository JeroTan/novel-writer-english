---
name: novel-cover-art
description: "Designs a novel cover from the Premise and story, saves its prompt and makes the picture when possible. Use when the author asks for a book cover, cover prompt or alternate cover design. Not for a chapter illustration, comic page or reference sheet."
argument-hint: "[Optional: cover idea, dimensions, visual references, lettering or variations]"
---

# Design a novel cover

Give the author a cover that conveys the story's central tension at a glance, with a prompt they can reuse.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel if unclear. For a title change follow `[user_agent]/information/guide/story-files.md`.

- Read `specification/premise.md` for the tone, logline and theme. Read the opening chapters in `content/` and the scene behind the cover when available. Check a later chapter if the story has shifted. If there is no story material, ask for a description.
- Prefer Story Lookup for focused reads when available. Otherwise check relevant entries in `knowledge/character-profiles.md`, `knowledge/locations.md` and `knowledge/world-setting.md`. Compare supplied references, relevant sheets in `comics/sheets/` and existing art in `assets/` for consistency. If details conflict, briefly ask which to use.
- Use `[user_agent]/information/pictures/cover-art.md` to choose a composition and write the prompt. For requested lettering, verify the exact title and byline against the Premise and `meta.json` if present.
- For a cover with people, use `[user_agent]/information/pictures/art-styles.md` to follow the chosen look or offer options.
- For clean lines, a vector look or an editable cover, follow `[user_agent]/information/pictures/clean-illustration.md` and keep the SVG beside the PNG.

## Steps

1. Pick a moment, gesture, place or recurring object that suggests the conflict without giving away the outcome. Explain in one sentence why it fits this book.
2. Write a self-contained prompt grounded in the scene. Match the mood to the Premise. Describe the medium and look directly. Reserve space for the title and byline and give a separate placement and type suggestion.
3. Check that the subject, setting and palette belong to the story and the main shape reads at thumbnail size. If the author is exploring options, suggest two or three different compositions or moments. Write a full prompt for each requested design.

## Save

1. Save the concept, full prompt, placement note and any variations in `./novels/[novel-name]/assets/cover_art_prompt.md`. Before replacing existing work, show the changes, get a yes and preserve the previous files under unused names.
2. Show each full prompt in the reply. For prompts alone or if a needed picture tool is unavailable, say the prompt is ready to paste and go to Finish.
3. Before making multiple pictures, give the count, explain that each uses the author's image allowance and wait for a yes. Generate the cover with matching references when supported, unless drawing directly in SVG or reconstructing a supplied picture.
4. Save or copy it to `./novels/[novel-name]/assets/cover_art.<ext>` using the actual image extension. Give alternatives distinct unused names. Open each saved file and check the focal point, title space and any lettering. Compare the style at thumbnail and full size. If it misses, name the mismatch, tighten the wording and offer to draw it again. If a picture cannot be verified, report the problem and keep the prompt.

## Finish

Give the prompt path, verified picture paths and placement note. Offer /novel-meta to prepare the book listing and continue on a yes.
