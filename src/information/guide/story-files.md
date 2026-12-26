# Story files

Work in `./novels/[novel-name]/`. If more than one novel fits, ask which one. Use `untitled` until there is a title. Check for an existing novel before creating a folder. Keep source drafts in `./draft/` at the project root.

The links below open templates. Write in the novel's own files. Create only the files needed. Preserve existing detail, headings and field names. Show proposed changes to the author's writing and get a yes before replacing it.

## Where each fact goes

| In the novel | Contents |
| --- | --- |
| [specification/premise.md](../../templates/specification/premise.md) | Title, description, year started, last update, logline, core premise, theme including genre, and brief bullet notes for ideas and open questions. |
| [Chapter Spec](../../templates/specification/spec.md) in `specification/` | One batch of chapters with dates, scope, optional arc goals, a checklist and each chapter's pacing tag, summary, flow, Strategy if relevant and continuity notes. Tick each chapter when written. |
| [knowledge/character-profiles.md](../../templates/knowledge/character-profiles.md) | One entry per character. Keep their history, appearance, drives and starting relationships here. |
| [knowledge/character-voices.md](../../templates/knowledge/character-voices.md) | How each person speaks, with examples. |
| [knowledge/locations.md](../../templates/knowledge/locations.md) | Named places, layout, atmosphere and lasting features. |
| [knowledge/world-setting.md](../../templates/knowledge/world-setting.md) | Factions, geography, history, culture and the rules of the world. |
| [knowledge/glossary.md](../../templates/knowledge/glossary.md) | Definitions of terms, items and concepts, grouped by category. |
| [knowledge/strategies.md](../../templates/knowledge/strategies.md) | A technique or ability, who uses it, what it does and its limit or cost. Separate possible uses from actual uses. |
| [knowledge/writing-style.md](../../templates/knowledge/writing-style.md) | The author's voice, pacing, promises to readers, taboos, limits and examples. |
| `knowledge/journal/` | Changes that actually occur on the page. Use the three files below. |
| `content/` | Written chapters. Keep existing numbering and search inside saga, arc and other subfolders. |
| [Comics Spec](../../templates/comics/spec.md) in `comics/` | Adaptation or original story, page checklist, continuity, beats, lettering, layout and prompts. Tick each page when its picture exists. |
| `comics/sheets/` | Reference prompts and pictures grouped under `characters/`, `npc/`, `objects/` and `settings/`. |
| `comics/chapter_0001/` | Page pictures such as `page_001.png`. Keep revisions beside the original as `page_001_v2.png`, `page_001_v3.png` and so on. |
| `assets/` | Cover prompt and picture. |
| [meta.json](../../templates/meta.json) | Publication details when they come up. |

Name a new Spec `spec-YYYY-MM-DD.md` in its own folder. For another batch on the same date append `-2`, `-3` and so on before `.md`. For a change to the same batch, update its existing Spec.

## Change a title in one operation

1. Confirm the target novel, new display title and folder name. Follow the project's naming convention. For a new name, use a short lowercase name with hyphens between words. Keep it a single folder directly under `./novels/`.
2. Before writing, check the destination, including links. If a different destination name already exists, stop. Never merge folders. If the name stays the same, leave the folder in place.
3. Find local paths and links that point to the old folder, including references outside it. Prepare the Premise title and last update, the `title` in `meta.json` if present, the folder rename and all affected path changes together. Show the changes. Leave occurrences of the title in story prose alone.
4. After a yes, apply the whole change and verify the folder, titles and links. If any part fails, restore the previous state from the originals and report anything still out of place.

## Write the Journal

Start each missing file from its empty object template. Use one key per character, place or plot thread. Copy the exact name from Knowledge. For a new thread, choose a stable, specific name and reuse it. Each value has an `events` array. Only a plot entry also has a `status`.

Record one event per distinct change for that name. Combine details of the same action. Use the chapter text as evidence. Leave plans, guesses and routine repetitions out. Each event needs these three fields.

- `timestamp` is when the event is recorded. Use an ISO 8601 string in UTC, such as `2026-12-26T14:30:00Z`. Use the same instant for records of the same action.
- `chapter` is the integer chapter number. Write `3` for chapter 00003.
- `description` is a short string in present tense naming the actor, action and result.

Add `storyTime` as a string when the text establishes a time in the story. Keep a relative time like “Day 2, dusk” if that is all the text gives. Omit unknown optional fields. Keep the fields shown for each kind below. Order events by chapter number, then by their occurrence on the page within that chapter, even for a flashback.

In chapter 3 at dusk on day 2, Ilya shows Mara where he hid a dagger in the Old Chapel. She takes it out of the recess under the altar, leaving the recess empty and nicking her left hand. She no longer trusts him with the key. Why did he hide a weapon there?

### [character-journal.json](../../templates/knowledge/journal/character-journal.json)

`location` and `condition` are optional strings. Record gains and losses in `items` as objects with a name and a nonzero integer change in quantity. Use a negative quantity for an item spent, dropped or given away. For a transfer, record the matching gain for the recipient. In `relationships`, give the other person's name in `with` and the new state from this character's side in `now`. Both are strings.

```json
{
  "Mara": {
    "events": [
      {
        "timestamp": "2026-12-26T14:30:00Z",
        "chapter": 3,
        "storyTime": "Day 2, dusk",
        "description": "Mara takes the dagger from under the altar and cuts her hand.",
        "location": "Old Chapel",
        "items": [{ "name": "Dagger", "quantity": 1 }],
        "condition": "Cut on her left hand",
        "relationships": [{ "with": "Ilya", "now": "No longer trusts him with the key" }]
      }
    ]
  }
}
```

To answer what someone carries, sum quantities by exact item name through the requested chapter. Show only positive totals. Use the last stated location, condition and state for each relationship separately. An omitted field leaves the earlier value in effect.

### [location-journal.json](../../templates/knowledge/journal/location-journal.json)

Use `present` for an array of names known to be there at that moment. Use `condition` for the resulting state of the place.

```json
{
  "Old Chapel": {
    "events": [
      {
        "timestamp": "2026-12-26T14:30:00Z",
        "chapter": 3,
        "storyTime": "Day 2, dusk",
        "description": "Mara removes the dagger Ilya hid under the altar.",
        "present": ["Mara", "Ilya"],
        "condition": "The recess under the altar is empty"
      }
    ]
  }
}
```

### [plot-journal.json](../../templates/knowledge/journal/plot-journal.json)

Give every plot event a `type`. Use `planted` to introduce a promise, `hint` to develop it and `payoff` to deliver on it. Set the thread's `status` to `open` while a promise remains and `resolved` when the text settles it.

```json
{
  "The altar hiding place": {
    "status": "open",
    "events": [
      {
        "timestamp": "2026-12-26T14:30:00Z",
        "chapter": 3,
        "storyTime": "Day 2, dusk",
        "type": "planted",
        "description": "Mara discovers that Ilya uses the altar to hide a weapon."
      }
    ]
  }
}
```

## Refresh a chapter

Read and parse all three files before changing any. If one is unreadable, preserve it and report the problem. For a rewrite or edit, work on copies. Remove that chapter's events from **every** entry in all three files, then insert events from the full revised chapter in order. This includes changes that survived the edit. Keep all other chapters intact.

Recheck affected plot statuses against the complete remaining sequence. Removing the only payoff can reopen a thread. Flag later events that now lack a cause. Compare the resulting state with Knowledge and correct affected facts without erasing unrelated detail. Check that the JSON parses, then run `validate_story_files` when Story Lookup is available. Report gaps and errors by file, name and field.
