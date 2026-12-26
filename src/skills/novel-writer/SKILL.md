---
name: novel-writer
description: "Write, extend or rewrite manuscript chapters and update their story records. Use when the author asks for chapter prose from a Spec or draft. Not for discussing an idea, making loose drafts or proposing line edits."
argument-hint: "[Optional: chapter, range or writing mode]"
---

# Write a chapter

Write as much as the author wants. Save each chapter with its Journal events, new facts in Knowledge and a checked box in its Spec.

## Read

Work in `./novels/[novel-name]/`. Ask which novel if unclear. Use `[user_agent]/information/guide/story-files.md` for title changes, Knowledge templates and Journal updates. Prefer Story Lookup for focused reads when available, or read the files directly.

- Use `list_chapters` across all pages or search `content/` recursively. Compare written chapters with the checklists in `specification/`. Use the requested chapter or the next unchecked one. Ask about duplicate matches, missing text or a box that disagrees with the files before writing. If the next chapter needs a Spec, offer /novel-plan and continue on agreement.
- Read `./novels/[novel-name]/specification/premise.md`, the chapter's Spec section and its arc or saga goals. Use the title, summary, flow, pacing tag, Strategy and continuity notes as the brief. Read `knowledge/writing-style.md` if present and any style guide the author supplies.
- Read the preceding chapter, including across arc boundaries. For a numbered sequence, also read the previous part. Look up just the relevant profiles, voices, locations, world rules, glossary terms, Strategies and Journal events under `knowledge/`. For a rewrite, reconstruct the starting state through the preceding chapter. Check later chapters for consequences.
- Before each chapter, check `./draft/`, especially `./draft/chapters/`. Accept `chapter_00001.md`, `0001.md`, `1.md`, `01.md`, `chapter-1.md`, `chapter 1.md`, `ch1.md`, number prefixes and ranges such as `[1-5].md`. Tell the author which draft fits. Ask if ambiguous.

## Steps

Set the writing mode before writing. Ask if the author hasn't chosen yet. Keep the choice until it changes.

- **One by one** — Show each chapter and wait for a yes before continuing.
- **Batch** — Agree on a batch size and pause after each batch.
- **All at once** — Write all remaining unfinished chapters in scope without routine pauses. Mention the higher token use up front.

For an existing chapter, read it and confirm the intended action. **Update** keeps the structure and changes selected parts. **Replace** rewrites from scratch. **Increment** adds new material and keeps what's there. Preserve any other chapters in the same file. No mode grants permission to overwrite.

Follow the matching draft's scenes and wording within the Spec. Briefly flag contradictions and ask which version holds. Keep established facts unless the author agrees to change them. Leave source drafts untouched. Expand these tags in the chapter only.

| Draft span | Write |
| --- | --- |
| `@#@ FILL @#@ [Description] @#@ END FILL @#@` | Full prose from the description. |
| `@#@ DESCRIBE @#@ [Description] @#@ END DESCRIBE @#@` | Intensify sensory detail in a light novel style. Keep the action and the story's voice intact. |
| `@#@ FLASHBACK @#@ [Description] @#@ END FLASHBACK @#@` | A full flashback grounded in the relevant history and what the viewpoint character knew then. |

Decide what changes for the viewpoint character and what the reader should feel by the end. Match the established tone, vary sentence length with the action and use exact terms. Flag undefined terms for the author. Choose references as the scene calls for them.

- For tempo, use `[user_agent]/information/writing/pacing.md`. Infer a missing tag from the flow or ask. Complete a single beat in its chapter. Pick up numbered sequences exactly where they left off and save the resolution for the last part.
- Find two or three moments where a major turn can register in thought, sensation or behavior. Use `[user_agent]/information/writing/emotions.md` for interiority and `[user_agent]/information/writing/character-depth.md` for choices under pressure.
- For subtext use `[user_agent]/information/writing/dialogue.md`, for teasing or comic escalation use `[user_agent]/information/writing/banter.md`, and for pauses, emphasis or interruptions use `[user_agent]/information/writing/punctuation.md`.
- For an unnamed person, place or concept, use `[user_agent]/information/writing/namecraft.md`. Offer options and ask before settling a major name. Choose a fitting name for a passing role.
- For a clever win, use `[user_agent]/information/writing/reversal-techniques.md`. For a genre-specific scene, follow the matching guide in `[user_agent]/information/genre/finding-your-genre.md`.

## Save

Keep an existing chapter's exact path. For a new chapter, use `chapter_[N].md` with five digits, such as `chapter_00001.md`. Use the matching saga, arc or custom folder when established or specified, otherwise write directly in `./novels/[novel-name]/content/`. Never flatten or relocate chapters.

Use the chapter number in the heading and a thematic phrase if there is no title.

```markdown
# Chapter [N]: [Chapter Title]

[Chapter body]

---

*[Mini summary in 2–4 present-tense sentences covering what happened, where it ended and what changed.]*
```

Show proposed changes to existing writing, including any affected facts, and get a yes before applying them. Just before saving, check the destination again and parse the existing Journal files. Stop if a file has changed unexpectedly or can't be read safely.

After saving each chapter, complete these updates in the same turn before starting another.

1. Record what happened in the character, location and plot files under `knowledge/journal/` using the story files guide. For an update, replacement or extension, refresh the entire chapter across all three files.
2. Add new settled facts to their Knowledge entries, including new names and actual Strategy uses. Preserve unrelated detail. Run `validate_story_files` when available.
3. Tick only that chapter's box `- [x]` in its Spec and refresh the update date. Verify the files. If an update fails, pause and say exactly what was saved and what remains.

## Finish

Show the chapter path, what changed in the records and any scenes that differ from the draft, with reasons. At a stopping point, offer /novel-editor for a written chapter and continue on a yes.
