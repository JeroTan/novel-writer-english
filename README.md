# Novel Writer English

> Free, open-source, 4-step methodology for writing novels with your AI assistant.
> English translation and re-architecture of [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) by wordflowlab.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![npm version](https://img.shields.io/npm/v/novel-writer-english.svg)](https://www.npmjs.com/package/novel-writer-english)

## What is this?

Novel Writer English turns a normal AI chat into a step-by-step novel writing assistant. It doesn't write the whole novel in one go. It guides you through 4 steps: sort your ideas, plan your chapters, write them and edit them.

You decide how much help you want. You can even write every word yourself and let it keep track of the story.

It works in Claude Code, Codex CLI, Antigravity, OpenCode and Gemini CLI.

## Features

- **Start with anything:** Dump your ideas in any order. It sorts them into characters, locations, world rules and more, and asks when 2 things contradict.
- **Your words stay yours:** It shows every change to your writing first and waits for your yes.
- **Brainstorm anytime:** Find plot holes, weak motivations and missing backstory. It saves only the ideas you choose.
- **A journal of your story:** It records what happens to your characters, locations and plot threads in each chapter. Ask "Who had the key in chapter 3?" and get an answer.
- **Writing guides:** It has guides for 6 genres, dialogue, pacing, names and the habits that make a chapter sound like AI.
- **Pictures and comics:** Make covers, character sheets, illustrations and comic pages in manga, manhwa, anime or your own style.
- **Story Lookup:** Your AI tool reads only the parts of the story it needs. This is optional and never changes your files.

## Quick Start

You need [Node.js](https://nodejs.org/) 22.12.0 or newer and at least 1 of the AI tools above.

1. Create a folder for your writing. Open a terminal in it. On Windows, right-click the folder and choose **Open in Terminal**.
2. Run `node --version`. If the command is missing or the version is too old, install Node.js and reopen the terminal.
3. Run this in the folder.

   ```sh
   npx novel-writer-english@latest
   ```

4. If npm asks to install the package, confirm. Leave only the AI tools you use ticked, then press **Enter**. Press **Space** to tick or untick one. Gemini CLI starts unticked.
5. Press **Enter** again to add Story Lookup, or choose No to skip it.
6. Open the same folder in your AI tool and restart it.
7. Type `/novel-specify` and tell it what you have in mind. In Codex CLI, it's the same (use `$` if `/` is not working).

Here is how a first chat can go:

> **You:** `/novel-specify` Mara runs the night desk at a hotel. She finds her own signature in the guest book, dated tomorrow. Keep the narration dry.
>
> **Novel Writer:** I saved Mara's job in her profile, the guest book in the premise and the dry tone in your writing style. Do you have more notes?
>
> **You:** Call it *Late Checkout*. It's a mystery. Plan chapters 1 and 2.

Not sure what to do next? Type `/novel-guide-me`.

### Update

Run the same command again in your project folder, then restart your AI tool. If you changed one of its files, it asks before replacing it and keeps a copy. Your chapters and drafts stay as they are. See the [release notes](https://github.com/JeroTan/novel-writer-english/releases) for what changed.

## Sample project structure

You can open and edit all of these files yourself. They appear as you need them.

```text
my-novel/
├── NOVEL_WORKFLOW.md                  # A short guide to the skills
├── AGENTS.md                          # Your own notes for the AI tool, empty at first
├── .claude/                           # The skills. The folder name depends on your AI tool.
├── draft/                             # Your rough chapters, outlines and ideas
└── novels/
    └── late-checkout/                 # Named after your title, or "untitled" for now
        ├── specification/
        │   ├── premise.md             # Title, logline, core premise, theme and notes
        │   └── spec-2026-12-27.md     # The plan and checklist for a batch of chapters
        ├── knowledge/
        │   ├── character-profiles.md
        │   ├── character-voices.md
        │   ├── locations.md
        │   ├── world-setting.md
        │   ├── glossary.md
        │   ├── strategies.md          # What characters can do and what it costs them
        │   ├── writing-style.md
        │   └── journal/               # What happened to whom, where and when
        │       ├── character-journal.json
        │       ├── location-journal.json
        │       └── plot-journal.json
        ├── content/
        │   └── chapter_00001.md       # Your finished chapters
        ├── comics/
        │   ├── spec-2026-12-27.md     # The pages and their prompts
        │   ├── sheets/                # Character, object and setting sheets
        │   └── chapter_0001/
        │       └── page_001.png
        ├── assets/
        │   ├── cover_art.png
        │   └── illustrations/
        └── meta.json                  # Pen name, description and tags for publishing
```

## Available skills

There are 17 skills. Type a name, or just ask for what you need.

### The 4 steps

| Skill | What it does |
| --- | --- |
| `/novel-specify` | Sorts your ideas and notes into a premise, characters, locations and world rules. |
| `/novel-plan` | Plans your next chapters with a checklist. It reads your drafts first. |
| `/novel-writer` | Writes a chapter, or records one you wrote without changing your text. |
| `/novel-editor` | Suggests exact edits to a chapter. You approve, skip or discuss each one. |

### Help at any step

| Skill | What it does |
| --- | --- |
| `/novel-guide-me` | Answers questions about your story and what to do next. It can also illustrate a scene. |
| `/novel-brainstorm` | Talks through ideas, asks hard questions or reviews the whole book. |
| `/novel-drafter` | Makes a rough draft, or saves your own words exactly as they are. |
| `/novel-scene-maker` | Drafts one scene, like a fight, a flashback or a quiet aftermath. |
| `/novel-authentic-voice` | Makes a passage sound more natural, or works out how a character speaks. |

### Pictures and comics

| Skill | What it does |
| --- | --- |
| `/novel-cover-art` | Designs your book cover. |
| `/novel-sheets` | Makes reference sheets for characters, creatures, objects and places. |
| `/novel-comics-plan` | Plans comic pages with a prompt for each one. |
| `/novel-comics-generate` | Draws the pages you planned. |
| `/novel-comics-revise` | Fixes a page or sheet and keeps the earlier picture. |

### Publishing and file checks

| Skill | What it does |
| --- | --- |
| `/novel-meta` | Prepares your description, pen name, genre and tags. |
| `/novel-uploader-guidelines` | Checks that your novel is ready to publish and prepares the files. |
| `/novel-update-alignment` | Checks your novel's files and updates them to the current format. |

## How it flows

```mermaid
---
config:
  look: handDrawn
  handDrawnSeed: 7
  theme: base
  themeVariables:
    fontFamily: "Comic Neue, Comic Sans MS, Chalkboard SE, Segoe Print, cursive"
    fontSize: 16px
    lineColor: "#111111"
    primaryTextColor: "#111111"
    edgeLabelBackground: "#f3f1ea"
  themeCSS: ".label-container path:first-child { transform: translate(8px, 3px); stroke-width: 7px !important; } .cluster path:first-child { stroke-width: 12px !important; } .flowchart-link { stroke-width: 2.5px !important; }"
  flowchart:
    curve: basis
    wrappingWidth: 280
    nodeSpacing: 45
    rankSpacing: 60
---
flowchart TD
    subgraph PAGE[" "]
        BRAIN@{ shape: cloud, label: "<b>/novel-brainstorm</b><br/>Explores ideas<br/>at any step" }
        IDEA@{ shape: cloud, label: "Your ideas,<br/>notes and drafts" }
        GUIDE(["<b>/novel-guide-me</b><br/>Answers questions<br/>at any step"])
        S("<b>1. /novel-specify</b><br/>Sorts your ideas")

        BRAIN ~~~ S
        IDEA --> S
        GUIDE ~~~ S
        S --> P("<b>2. /novel-plan</b><br/>Plans your next chapters")
        P --> W("<b>3. /novel-writer</b><br/>Writes a chapter, or records yours")
        W --> E("<b>4. /novel-editor</b><br/>Suggests edits for you to approve")
        E -->|"next chapter"| W
        E --> DONE@{ shape: bang, label: "<b>Done</b>" }
        DONE -->|"more chapters"| P

        DONE -.-> META(["<b>/novel-meta</b><br/>Gets it ready to publish"])
        DONE -.-> ART(["<b>/novel-cover-art</b><br/>Makes the cover"])
        DONE -.-> COMIC(["<b>/novel-comics-plan</b><br/>Turns it into a comic"])
        META ~~~ SPACE[" "]
    end

    style PAGE fill:#f3f1ea,stroke:none
    style SPACE fill:none,stroke:none
    classDef green fill:#8cc63f,stroke:#111,stroke-width:3px,color:#111
    classDef orange fill:#fba535,stroke:#111,stroke-width:3px,color:#111
    classDef purple fill:#c08fd1,stroke:#111,stroke-width:3px,color:#111
    classDef blue fill:#3fb4e8,stroke:#111,stroke-width:3px,color:#111
    classDef yellow fill:#f5dc3a,stroke:#111,stroke-width:3px,color:#111
    classDef red fill:#f77a50,stroke:#111,stroke-width:3px,color:#111
    class IDEA,ART yellow
    class S,GUIDE green
    class P,META orange
    class W purple
    class E,BRAIN blue
    class DONE,COMIC red
```

More details: [author's guide](docs/guide.md) · [version history](version_history.md) · [contributing to the code](CONTRIBUTING.md)

## Attribution

Thank you to [wordflowlab](https://github.com/wordflowlab) and wutongci, who made the original [novel-writer-skills](https://github.com/wordflowlab/novel-writer-skills) and shared it under the MIT license.
