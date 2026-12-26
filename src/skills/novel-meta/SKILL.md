---
name: novel-meta
description: "Create or update publication details in meta.json. Use when the author asks to prepare a novel listing, set a pen name, choose tags or change publication fields. Not for developing the Premise or uploading files."
argument-hint: "[Optional: novel and fields to set or review]"
---

# Prepare the novel listing

Build a listing from the Premise and the author's publication details. Keep the public description free of spoilers.

## Read

If several novels fit, ask which one. Include `untitled`. Read `./novels/[novel-name]/specification/premise.md` and `./novels/[novel-name]/meta.json` if present. Use `[user_agent]/templates/meta.json` for the keys and types. Show existing values and ask what to change if the author hasn't specified fields.

## Steps

- Pre-fill `title` from the full Premise title. Use the description, logline and core premise to draft a two or three sentence `description` for a novel card.
- Get the public name or pen name for `author`. Confirm `status` as `ongoing`, `completed` or `hiatus`. Default the `language` code to `en`.
- Propose `genre`, `tags` and `work-type` from the Premise and known details. Ask the author to confirm them. When unsure, offer the closest two to four choices. Keep each field an array even for a single value. Use the exact spellings below unless the author explicitly requests a custom platform schema.
- Use the date the first chapter was written for `publishedAt`. Ask if unknown. The year started alone is insufficient. Set `updatedAt` to today's date when saving. Use `YYYY-MM-DD` for both.
- Keep existing values unless changing them is part of the request. If sources conflict, briefly ask which holds and continue with the other fields.

### Genres

```text
Action
Adventure
Comedy
Contemporary
Drama
Fantasy
Historical
Horror
Mystery
Psychological
Romance
Satire
Sci-fi
Short Story
Thriller
Tragedy
```

### Tags

```text
Anti-Hero Lead
Anti-Villain Lead
Apocalypse
Artificial Intelligence
Attractive Lead
Chivalry
Competing Love Interest
Cozy
Crafting
Cultivation
Cyberpunk
Deck Building
Dungeon Core
Dungeon Crawler
Dystopia
Female Lead
First Contact
GameLit
Gender Bender
Genetically Engineered
Grimdark
Hard Sci-fi
High Fantasy
Kingdom Building
Lesbian Romance
LitRPG
Local Protagonist
Low Fantasy
Magic
Magical Girl
Magitech
Male Gay Romance
Male Lead
Martial Arts
Mecha
Modern Knowledge
Monster Evolution
Multiple Lead Characters
Multiple Lovers
Mythos
Non-Human Lead
Non-Humanoid Lead
Otome
Portal Fantasy / Isekai
Post Apocalyptic
Progression
Reader Interactive
Reincarnation
Romance Subplot
Ruling Class
School Life
Secret Identity
Slice of Life
Soft Sci-fi
Space Opera
Sports
Steampunk
Strategy
Strong Lead
Super Heroes
Supernatural
Survival
System Invasion
Technologically Engineered
Time Loop
Time Travel
Tower
Urban Fantasy
Villainous Lead
Virtual Reality
War and Military
Wuxia
```

### Work types

```text
Original Ideas
Original Work
Doujin
AI Assisted
AI-generated
```

## Save

For a title change, follow `[user_agent]/information/guide/story-files.md`, including its rule for naming an untitled novel. Never change the title in isolation. Show any other changes to the listing and get a yes before replacing existing fields.

Write `meta.json` in the novel folder. Preserve unrelated fields. Check that the JSON parses and the types, dates and list values match. Flag any remaining placeholders before publication.

## Finish

Report the saved path and any open fields, then offer /novel-uploader-guidelines to check the release and continue on a yes.
