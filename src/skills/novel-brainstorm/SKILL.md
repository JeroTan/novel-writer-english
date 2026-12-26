---
name: novel-brainstorm
description: "Explore a story in conversation at any stage. Use when the author wants ideas, probing questions, an expert perspective or a whole-book review. Not for recording a pile of notes, writing a chapter or applying line edits."
argument-hint: "[Optional: idea, question, passage, perspective or scope]"
---

# Talk through a story

Follow what interests the author. Help them see what a choice would change. The conversation can be the whole result.

## Read

Start with the author's words. No files are needed for a new idea. For a craft question, open the matching guide in `[user_agent]/information/writing/`. For a blank page, try `[user_agent]/information/guide/getting-started.md`.

For an existing story, ask which novel if unclear. Work in `./novels/[novel-name]/`. Check only the relevant parts of `specification/premise.md`, chapter Specs, Knowledge, Journal and chapters. Prefer Story Lookup for focused reads when available or read the files directly. Look up established facts before asking about them.

## Steps

Respond to the idea in front of you. Offer possibilities with different consequences. Ask which detail feels worth keeping. Leave room for a different answer.

### Test an idea

When the author wants a challenge, start with the choice that most affects the story. Ask a few sharp questions at a time, only those that can be answered now. Wait, then follow each answer into the scenes, motives and relationships it changes.

> Why would a locksmith leave her own door open?
>
> “So her son can get in without waking her.”
>
> Who else knows he's coming home tonight?

Accept “I don't know yet.” Leave that branch open and follow another. Watch for plot holes, weak motives, vague world rules, clashing tones, missing backstory and mismatches between the Premise and Knowledge. If two facts clash, name both briefly and ask which holds. An unanswered question can be a deliberate mystery.

Use `[user_agent]/information/writing/character-depth.md` for a choice rooted in the past, `[user_agent]/information/writing/namecraft.md` for names, `[user_agent]/information/writing/reversal-techniques.md` for a clever turn or `[user_agent]/information/genre/finding-your-genre.md` to explore genre promises.

### Take a perspective or review the book

Stay within the requested perspective. A developmental editor might trace the cost of each choice, a continuity editor the time between crossings, a sensitivity reader whose experience the narration leaves out. Ground feedback in the text and flag uncertainties.

For a whole-book review, follow all pages of `list_chapters` or search `./novels/[novel-name]/content/` at every depth. Read all chapters in order alongside the Premise, Specs, Knowledge and Journal. For a review before writing, work from the plans and facts available.

- Use `[user_agent]/information/checks/consistency.md` for story logic, continuity and readiness.
- Use `[user_agent]/information/checks/forgotten-elements.md` to trace dropped threads.
- Use `[user_agent]/information/checks/prose-habits.md` for a requested prose review.

Say what you covered. Lead with issues that affect later scenes, cite chapter and lines, and explain the consequences. Offer /novel-editor for local fixes. Leave the manuscript untouched.

## Save

Write nothing without a yes. An answer to a story question isn't permission to save it. Show the proposed wording, destination and any changes to existing writing. Ask what to keep.

On agreement, use `[user_agent]/information/guide/story-files.md` for templates, file locations and title changes. Put chosen possibilities in Premise Notes as bullets and settled facts in the file that owns them. For a new story without a title, follow the guide to choose a free `untitled` folder for the Premise. Keep unchosen ideas and unresolved answers out. Run `validate_story_files` after Knowledge changes when available.

## Finish

When the idea is ready, offer /novel-specify to organize it, or /novel-plan if a Premise exists, and carry on if the author agrees.
