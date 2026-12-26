---
name: novel-authentic-voice
description: "Revise the sound of a passage or develop a character’s speaking voice. Use when the author asks for more natural prose, a voice sample or a character voice entry. Not for a general chapter review or a new scene."
argument-hint: "[Optional: passage, chapter and line range, or character name]"
---

# Find the voice

Give the author a revised passage that still sounds like their book, or a reusable voice entry for one speaker.

## Read

Use pasted text directly. For a project, ask which novel if several fit, including `untitled`. Prefer Story Lookup (`novel-writer`) to locate chapters and find characters. Otherwise search `./novels/[novel-name]/content/` recursively and read the matching entry in `./novels/[novel-name]/knowledge/character-profiles.md`.

Read `./novels/[novel-name]/knowledge/writing-style.md` when present, especially the examples. Check `./novels/[novel-name]/knowledge/character-voices.md` for any speakers involved. If the target is unclear, ask for the passage or speaker. If details conflict, ask briefly which holds and continue where possible.

## Steps

### Revise a passage

1. Read the requested lines or chapter with enough surrounding text to hear the rhythm. Use `[user_agent]/information/checks/prose-habits.md` to find where the voice goes flat.
2. Preserve meaning, viewpoint, tense, events and deliberate quirks. Choose plain words that fit the narrator. Use a specific sensation or action already in the scene. Keep names consistent within a viewpoint.
3. Read the result aloud. Let hesitation, interruptions or unfinished thoughts stay where they reveal something about the speaker. Keep purposeful repetition.
4. Present the revised text in chat. Quote the lines that changed most and explain what each change does for the reader.

### Develop a speaker

Use `[user_agent]/information/writing/dialogue.md` and `[user_agent]/templates/knowledge/character-voices.md`. Start with the character's background, existing lines and what they want from the listener. Ask for a sample or propose alternatives if there is little to go on.

Try the same intention with different listeners. A ferryman warning a friend might say “Sit down, Jo. I mean it.” To the captain he might say “Best keep a hand on the rail, sir.” Check whether the speaker is recognizable without a tag.

Show a proposed entry under the exact profile name. Capture vocabulary, sentence length, pace and verbal habits. Show how humor, conflict, status and pressure affect the voice. Include a sample line. Distinguish new suggestions from traits already on the page.

## Save

For a passage, leave the source intact. If the author wants the revision applied to a chapter, take the exact proposed changes to /novel-editor for confirmation and the chapter update.

For a speaker, get a yes on the entry, then create the voices file from the template if absent or merge only the selected speaker's changes. Preserve other entries and unrelated details. Check the name and saved sample, then run `validate_story_files` when available. Report the path and any issues.

For a novel title change, follow `[user_agent]/information/guide/story-files.md`.

## Finish

Offer /novel-scene-maker to try the voice in a scene or /novel-editor to apply a passage revision, and continue on a yes.
