---
name: novel-writer
description: "Write, extend, rewrite or record a chapter. Use when the author asks for manuscript prose or wants to update the Journal, Knowledge and checklist for a chapter they wrote without changing its text. Not for discussing an idea, making loose drafts or proposing line edits."
argument-hint: "[Optional: chapter, range or writing mode]"
---

# Write a chapter

Write as much as the author wants. Keep the Journal, Knowledge and any matching Spec in step with the chapter.

## Read

Work in `./novels/[novel-name]/`. Ask which novel if unclear. Use `[user_agent]/information/guide/story-files.md` for title changes, Knowledge templates and Journal updates. Prefer Story Lookup for focused reads when available, or read the files directly.

- Use `list_chapters` across all pages or search `content/` recursively. Skip entries marked `empty: true` when counting written chapters. When reading files directly, check for prose beyond the heading and summary. Compare written chapters with the checklists in `specification/`. Use the requested chapter or the next unchecked one. Ask about duplicate matches, missing text or a box that disagrees with the files before writing. Only a new chapter needs a Spec. If it lacks one, offer /novel-plan and continue on agreement.
- Read `./novels/[novel-name]/specification/premise.md`. From the chapter's Spec section, take the title, summary, flow, pacing tag, Strategy, continuity notes and any arc or saga goals. For an existing chapter without a Spec section, use the chapter, its neighbors, the Premise, Knowledge and the Journal. Skip the checklist. Read `knowledge/writing-style.md` if present and any style guide the author supplies.
- Read the preceding chapter, including across arc boundaries. For a numbered sequence, also read the previous part. Look up just the relevant profiles, voices, locations, world rules, glossary terms, Strategies and Journal events under `knowledge/`. For a rewrite, reconstruct the starting state through the preceding chapter. Check later chapters for consequences.
- Before writing each chapter, check the novel's `draft/` folder, especially `draft/chapters/`. Check `./draft/` at the project root too if it exists. Accept `chapter_00001.md`, `0001.md`, `1.md`, `01.md`, `chapter-1.md`, `chapter 1.md`, `ch1.md`, number prefixes and ranges such as `[1-5].md`. A number on a file ending in `_scene_draft.md` identifies a scene, never a chapter. Tell the author which draft fits. Ask if ambiguous.

## Steps

For an existing chapter, read it and confirm the action. Preserve any other chapters in the same file.

- **Update** keeps the structure and changes selected parts.
- **Replace** rewrites from scratch.
- **Increment** adds new material and keeps what's there.
- **Record** leaves the chapter exactly as it is. Go straight to the record updates under Save. Change only the Journal, Knowledge and any matching checklist.

For prose, ask which writing mode to use if the author hasn't chosen one. Keep the choice until it changes. No mode grants permission to overwrite.

- **One by one** — Save the chapter and its records, show both, then wait for a yes before starting the next chapter.
- **Batch** — Agree on a batch size and pause after each batch.
- **All at once** — Write all remaining unfinished chapters in scope without routine pauses. Mention the higher token use up front.

Follow the matching draft's scenes and wording. Check them against the Spec when present. Briefly flag contradictions and ask which version holds. Keep established facts unless the author agrees to change them. Leave source drafts untouched. Expand these tags in the chapter only.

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

Before saving, read your prose against `[user_agent]/information/checks/prose-habits.md`. Fix what weakens the chapter while keeping the author's style and wording from their draft.

Save chapters only under `./novels/[novel-name]/content/`. Make extra copies, including combined chapters, only on request. Keep an existing chapter's exact path. For a new chapter, use `chapter_[N].md` with five digits, such as `chapter_00001.md`. Use the matching saga, arc or custom folder when established or specified, otherwise write directly in `content/`. Never flatten or relocate chapters.

Use the chapter number in the heading and a thematic phrase if there is no title.

```markdown
# Chapter [N]: [Chapter Title]

[Chapter body]

---

*[Mini summary in 2–4 present-tense sentences covering what happened, where it ended and what changed.]*
```

### Record updates

1. Check for duplicate keys before writing. If a Journal key repeats in the same object, stop and show the author the file and both values. Prepare the Journal changes from the full chapter. Follow “Refresh a chapter” in the story files guide across all three files under `knowledge/journal/`. Keep events that still hold exactly as written. Flag unmatched details.
2. Show proposed changes to existing writing and facts, including any removed or materially changed events. Get a yes before applying them. Recheck the files and destination just before saving. Stop if anything changed unexpectedly or is unreadable.
3. Save the chapter unless the action is **Record**. Save its Journal changes and add settled facts to Knowledge, including new names and actual Strategy uses. Preserve unrelated detail. Run `validate_story_files` when available.
4. If a Spec covers the chapter, tick only its box `- [x]`. Refresh the Spec date for prose changes. Verify the files before moving on. If an update fails, pause and say exactly what was saved and what remains.

## Finish

Show the chapter path, what changed in the records and any scenes that differ from the draft, with reasons. At a stopping point, offer /novel-editor for a written chapter and continue on a yes.
