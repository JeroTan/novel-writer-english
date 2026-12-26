---
name: novel-comics-plan
description: "Plans a comic in one Spec with a checklist and a prompt for each page. Use when the author asks to adapt novel scenes, plan an original comic or lay out page or scroll prompts. Not for drawing already planned pages or fixing a picture."
argument-hint: "[Optional: source chapters or original idea, format, comic chapter and page range]"
---

# Plan a comic

Turn the story into a sequence of pages the author can read, rearrange and draw from one file.

## Read

Work in `./novels/[novel-name]/`, including `untitled`. Ask which novel if unclear. For Spec naming and title changes follow `[user_agent]/information/guide/story-files.md`.

- Use `[user_agent]/templates/comics/spec.md` for the batch and `[user_agent]/information/pictures/comics.md` for adaptation, layout, continuity in and out, dialogue, bubbles and prompts.
- Adapt a prompt block from `[user_agent]/information/pictures/art-styles.md` to the author's look. Keep the full wording in **Format**, including eyes, nose, mouth, jaw, skin, hands, hair, proportions, line, shading or tone, palette, background and what to leave out.
- Check existing Specs in `comics/` for chapter and page numbers, neighboring pages and established style. Look in `comics/sheets/` for named references and their pictures.
- Read `specification/premise.md` for tone when present. For an adaptation, find the selected scenes throughout `content/`, including subfolders. For genre expectations, follow the relevant link in `[user_agent]/information/genre/finding-your-genre.md`. For an original comic, start from the author's idea. No novel chapters are required.
- Prefer Story Lookup for focused reads when available. Otherwise check the relevant entries in `knowledge/`, especially `knowledge/character-voices.md` for speakers and `knowledge/journal/` for changes by the source scene.

## Steps

1. Establish the scope, fixed pages or vertical scroll, dimensions, reading direction, style and any page target. Ask only about choices that affect the plan. If facts conflict, briefly ask which to follow.
2. Give each comic chapter its own numbering and dramatic turn. Split, combine or reorder scenes as needed. Identify each page's source or mark it original. Explain changes and visual bridges in **Adaptation notes**.
3. Fill one section per page or scroll segment. Stage the beats, write the actual lines in each voice and place the bubbles, or mark deliberate silence. Compare every ending to the next opening, including across chapters. Show jumps in the art. If a reveal crowds out a reaction, give it another panel or page.
4. List the character, NPC, object and setting references under **Needed sheets**. Distinguish a missing sheet from a prompt awaiting a picture. Describe missing references from known details so the page still works.
5. Give each page a complete, pasteable **Prompt** with the style wording from **Format**, following the comics guide. Check it against the page's layout, lettering, references and both neighbors.

## Save

Save one `./novels/[novel-name]/comics/spec-YYYY-MM-DD.md` per batch. Keep every prompt in its page section. Match each new section to one unchecked checklist line by comic chapter and page. For the same batch update its Spec, preserving existing ticks, pictures and notes. Show proposed changes to existing writing and get a yes first. For prompt changes, keep the previous version as in /novel-comics-revise. Route changes to a finished page through that skill.

If the author wants only the plan or prompts, or there is no image tool, say the prompts are ready to paste and leave new pages unchecked. Otherwise use /novel-comics-generate for the requested pictures. Let it count the pages and ask before making multiple pictures. Check the style at thumbnail and full size. If it misses, name the mismatch, tighten the wording and offer a redraw.

## Finish

End with a reply that shows each new or changed prompt in full, not just a link, even when the picture is made. Give the Spec path, chapter and page range and list missing sheets. Offer /novel-sheets for missing references or steadier drawings of recurring characters or /novel-comics-generate for the planned pages, and continue on a yes.
