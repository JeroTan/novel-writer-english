# Story files

Work in `./novels/[novel-name]/`. If more than one novel fits, ask which one. Check for an existing novel before creating a folder. For a new story without a title, use `untitled`. If taken, try `untitled-2`, `untitled-3` and so on. Keep source drafts in the novel's own `draft/` folder.

Some projects have older drafts in `./draft/` at the project root. Read them too, but save every new draft in the novel's folder, even one that follows an older draft. If it's unclear which novel an older draft belongs to, or both folders have a draft of the same chapter, ask. To move older drafts, offer /novel-update-alignment.

Open the linked template before adding an entry. Write in the novel's own files. Replace bracketed examples and remove the guidance before saving. Create only the files needed. Preserve existing detail, headings and field names. Show proposed changes to the author's writing and get a yes before replacing it.

Use plain names for Knowledge entries. If someone has no name yet, use a description such as `## The ferryman`. Story Lookup skips names in square brackets.

Omit optional fields until they are settled. In a required text field, write `[TBD]` instead of guessing.

## Where each fact goes

| File or folder | Contents |
| --- | --- |
| [specification/premise.md](../../templates/specification/premise.md) | Title, description, year started, last update, logline, core premise, theme including genre, and brief bullet notes for ideas and open questions. |
| [Chapter Spec](../../templates/specification/spec.md) in `specification/` | One batch of chapters with dates, scope, optional arc goals, a checklist and each chapter's pacing tag, summary, flow, Strategy if relevant and continuity notes. Tick each chapter when written. |
| [knowledge/character-profiles.md](../../templates/knowledge/character-profiles.md) | Each character needs a `- **Role**: value` line. Keep their history, appearance, drives and starting relationships here. |
| [knowledge/character-voices.md](../../templates/knowledge/character-voices.md) | How each person speaks, with examples. |
| [knowledge/locations.md](../../templates/knowledge/locations.md) | Each place needs `Type` and `Significance` lines. Add layout, atmosphere and lasting features. |
| [knowledge/world-setting.md](../../templates/knowledge/world-setting.md) | Factions, geography, history, culture and the rules of the world. |
| [knowledge/glossary.md](../../templates/knowledge/glossary.md) | Group terms, items and concepts by category. Each entry needs a `Definition`, `Meaning`, `Description` or `Full Name` line. |
| [knowledge/strategies.md](../../templates/knowledge/strategies.md) | Each technique or ability needs `Used by`, `What it does` and `Limit or cost` lines. Separate possible uses from actual uses. |
| [knowledge/writing-style.md](../../templates/knowledge/writing-style.md) | The author's voice, pacing, promises to readers, taboos, limits and examples. |
| `knowledge/journal/` | Changes that actually occur on the page. Use the three files below. |
| `draft/` | The author's rough work. Keep chapters in `chapters/`, outlines for future chapters, arcs and sagas in `contents/`, loose ideas in `ideas/` and single scenes in `scenes/`. Read these when planning. |
| `content/` | Written chapters. Keep existing numbering and search inside saga, arc and other subfolders. |
| [Comics Spec](../../templates/comics/spec.md) in `comics/` | Adaptation or original story, page checklist, continuity, beats, lettering, layout and prompts. Tick each page when its picture exists. |
| `comics/sheets/` | Group sheets under `characters/`, `npc/`, `objects/` and `settings/`. Keep the prompts and finished sheet together, such as `characters/ines_sheet.md` and `characters/ines_sheet.png`. |
| `comics/sheets/characters/ines_sheet/` | Keep originals in `references/` and each view's SVG and PNG beside the [canvas](../../templates/comics/sheet.svg) named `sheet.svg`. Use the same layout for other subjects. Give revisions a new matching base name such as `ines_sheet_v2`. |
| `comics/chapter_0001/` | Page pictures such as `page_001.png`. Keep revisions beside the original as `page_001_v2.png`, `page_001_v3.png` and so on. |
| `assets/` | Cover prompt and picture. Keep chapter illustration prompts and pictures together in `assets/illustrations/`. |
| [meta.json](../../templates/meta.json) | Publication details when they come up. |

Name a new Spec `spec-YYYY-MM-DD.md` in its own folder. For another batch on the same date append `-2`, `-3` and so on before `.md`. For a change to the same batch, update its existing Spec.

## Change a title in one operation

1. Identify the novel and use the exact title the author gives. Follow the project's naming convention. For a new name, use a short lowercase name with hyphens between words. Keep it a single folder directly under `./novels/`.
2. Before writing, check the destination, including links. If a different destination name already exists, stop. Never merge folders. If the name stays the same, leave the folder in place.
3. Find live project paths and links to the old folder, including those outside it. Skip `.novel-writer-backup/`, version control data and dependencies. Prepare the Premise title and last update, the `title` in `meta.json` if present, the folder rename and all affected path changes together. Leave occurrences of the title in story prose alone.
4. When the author names a novel in `untitled`, `untitled-2` or a similar folder for the first time, go ahead without asking again. For a novel that already has a title, show the changes and wait for a yes.
5. Keep exact copies of every file you will change until verification is complete. Check the destination again just before moving the folder. Stop if it is taken.
6. Apply the changes together. Verify the folder, titles and links, then show what changed. If any part fails, restore the previous state from the originals and report anything still out of place.

## Write the Journal

Start each missing file from its empty object template. Use one key per character, place or plot thread. Copy the exact name from Knowledge. For a new thread, choose a stable, specific name and reuse it. Each value has an `events` array. Only a plot entry also has a `status`.

Record one event per distinct change for that name. Combine details of the same action. Use the chapter text as evidence. Leave plans, guesses and routine repetitions out. Each event needs these three fields.

- `timestamp` is when the event is recorded. Use an ISO 8601 string in UTC, such as `2026-12-26T14:30:00Z`. Use the same instant for records of the same action.
- `chapter` is the integer chapter number. Write `3` for chapter 00003.
- `description` is a short string in present tense naming the actor, action and result.

Add `storyTime` as a string when the text establishes a time in the story. Keep a relative time like “Day 2, dusk” if that is all the text gives. Order events by chapter number, then by their occurrence on the page within that chapter.

In all three files, set the optional boolean `flashback` to `true` when an event shows an earlier time. Keep it in reading order with its own place and `storyTime` where known. For a character's current state, skip flashbacks entirely. Use the chapter of the last present-day event. With only flashbacks, there is no current state.

In chapter 3 at dusk on day 2, Ilya shows Mara where he hid a dagger in the Old Chapel. She takes it out of the recess under the altar, leaving the recess empty and nicking her left hand. She no longer trusts him with the key. Why did he hide a weapon there?

### [character-journal.json](../../templates/knowledge/journal/character-journal.json)

Set `location` to the place name whenever the character arrives somewhere and in their first event if the text shows where they are. Use `condition` for a short description of their state.

Each object in the `items` array has exactly two keys, `name` and `quantity`. Use the item's exact name. `quantity` is a nonzero integer, `1` for one gained and `-1` for one lost, spent or given away. For a transfer, record the matching gain for the recipient.

Items in flashbacks don't count toward present possessions. When the present-day story first shows a character carrying or using something they already own, record a gain once in that chapter, before any loss. Say in `description` that they already had it. If the amount is unknown, keep it in `description` alone.

Each object in the `relationships` array has two strings, `with` for the other person's name and `now` for the new state from this character's side.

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

To answer what someone carries, sum quantities by exact item name through the requested chapter. Show only positive totals. If a total drops below zero, flag the file, character, item and chapter. Use the last stated `storyTime`, location, condition and state for each relationship separately. An omitted field leaves the earlier value in effect.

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

Before writing, parse all three Journal files with `validate_story_files` or a parser that detects duplicate keys at every level. An ordinary JSON read can silently discard the earlier value. If a key repeats or a file is unreadable, stop and show the author the problem.

Work on copies. Compare that chapter's events in all three files with the full text, including any proposed edits. Keep each event the text still supports exactly as written, including its wording, `timestamp` and `storyTime`. Add new events in reading order. Leave other chapters intact.

Change or remove only events the text no longer supports. If a detail has no clear match, keep it and flag it for the author. Include removals and material changes when asking the author to confirm the edit or record update.

Recheck affected plot statuses against the complete remaining sequence. Removing the only payoff can reopen a thread. Flag later events that now lack a cause. Compare the resulting state with Knowledge and correct affected facts without erasing unrelated detail.

Before saving, check that the JSON parses without duplicate keys. Without Story Lookup, compare the keys, types and nesting with the examples above. With Story Lookup, run `validate_story_files` after saving. Report gaps and errors by file, name and field.
