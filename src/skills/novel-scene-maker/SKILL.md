---
name: novel-scene-maker
description: "Draft one focused scene. Use when the author asks to sketch, continue, compare or revise a scene such as a fight, flashback, trap, explanation or quiet aftermath. Not for a whole arc draft or edits to a finished chapter."
argument-hint: "[Optional: scene idea, draft name, chapter, arc or revision]"
---

# Draft a scene

Find the moment the author wants to land. Write a scene they can try in the story or set aside.

## Read

Start with the named draft or the active file. If a chapter is open, find its matching draft folder. Ask which novel if several fit, including `untitled`. An impromptu scene can stand alone.

Read the target scene and any neighboring drafts it continues. Prefer Story Lookup (`novel-writer`) for relevant people, places, terms, Strategies and chapter locations. Otherwise read the matching entries under `./novels/[novel-name]/knowledge/` and related passages under `./novels/[novel-name]/content/`.

Check `./novels/[novel-name]/knowledge/writing-style.md` for voice and limits. For dialogue, check `./novels/[novel-name]/knowledge/character-voices.md`. For a planned beat, skim the relevant Premise or Spec section in `./novels/[novel-name]/specification/`. For a novel title change, follow `[user_agent]/information/guide/story-files.md`.

## Steps

1. Identify the purpose, viewpoint and moment of change. For a new scene, start there. For a redo, make a different take. For a continuation, pick up the last action or its consequences. For a local edit, preserve everything outside it. For a request to view, summarize or compare, leave files untouched.
2. Follow the author's direction in plain story text. Keep new possibilities in the draft. Leave `[Need name]` or `[Need rule]` where needed. Briefly flag contradictions, ask which version holds and continue where possible.
3. Use only the guidance that fits the scene. End when the requested beat lands. Leave chapter headings and summaries for the finished chapter.

| Scene | What to try |
| --- | --- |
| Fight or chase | Track positions, distance, weapons and injuries. Let each move change the next available choice. Use `[user_agent]/information/writing/pacing.md` for rhythm. |
| Confrontation or aftermath | Let a delay, silence or physical response reveal what someone cannot say. Use `[user_agent]/information/writing/emotions.md` for the private reaction. |
| Trap, bluff or contest | Check `./novels/[novel-name]/knowledge/strategies.md` for limits. Establish the visible rules, plant a clue to the trick and show its cost. See `[user_agent]/information/writing/reversal-techniques.md`. |
| Explanation or negotiation | Give the speaker a reason to explain now and the listener something to lose. Let a reply change the pressure, reveal a motive or shift status. See `[user_agent]/information/writing/dialogue.md`. |
| Banter | Use `[user_agent]/information/writing/banter.md` when a joke changes who has the upper hand. |
| Flashback or transition | Make the entry and return clear. Use `[user_agent]/information/writing/scene-structure.md` to connect the memory or reaction to a present choice. |

For a missing name, try `[user_agent]/information/writing/namecraft.md`. If the turn depends on a genre promise, follow the matching guide from `[user_agent]/information/genre/finding-your-genre.md`.

## Save

Use the author's draft path first. Otherwise save in `./novels/[novel-name]/draft/`, under `chapters/` for a chapter, near the arc in `contents/saga_[NNN]/` for an arc or saga, or in `scenes/` for a standalone scene. Do this even if related drafts are still in `./draft/` at the project root. For a new story, start its folder as described in `[user_agent]/information/guide/story-files.md`. Ask a short question if placement is ambiguous.

Use `[DraftName]_scene_draft.md` with a safe lowercase name from the author or the scene's purpose. If the folder already has scene drafts, take the next unused number, as in `0003_trap_consequence_scene_draft.md`. Save alternate takes separately. For a continuation, append after a simple separator or create the next scene.

If the edit target is unclear, show two to four numbered options and ask “Please choose number(s):” before proceeding. Show the proposed change and get a yes before replacing any text. Report the saved path.

## Finish

Choose the next step that fits the author's aim. Offer /novel-drafter for a broader draft, /novel-plan for a structural change or /novel-writer for a planned chapter, and continue on a yes.
