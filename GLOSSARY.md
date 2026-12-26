# Novel Writer English

An npm package that sets up an AI-assisted novel-writing workflow inside an author's own project.

## Language

**Author**:
A person who installs the package to write a novel. Not a contributor to this codebase.
_Avoid_: User, client

**Author Project**:
The folder where the **Author** runs the **Installer** and keeps their stories.
_Avoid_: Workspace, target repo

**Installer**:
The program an **Author** runs with `npx` to add **Novel Skills**, **Information**, templates and optionally **Story Lookup** to their **Author Project**.
_Avoid_: Builder, setup script

**AI Tool**:
A coding agent the **Installer** can set up, such as Claude Code, Codex CLI, OpenCode, Antigravity or Gemini CLI.
_Avoid_: Platform, agent, client

**Novel Skill**:
A named piece of the workflow we ship to **Authors**, such as `novel-plan`. An **Author** starts it by typing its name or by asking for what it does.
_Avoid_: Novel Command, skill (on its own), product skill

**Information**:
Shared writing reference that **Novel Skills** read when they need it, such as a genre guide. An **Author** never starts it directly.
_Avoid_: Supplement skill, knowledge

**Dev Skill**:
A third-party skill that helps us develop this codebase. It is never shipped to **Authors**.
_Avoid_: Skill (on its own)

**Story Lookup**:
The read-only MCP server that lets an **AI Tool** look up characters, places, glossary terms, **Strategies**, **Journal** entries and chapters in an **Author Project**.
_Avoid_: The MCP, novel-writer server

**Premise**:
The short description of a whole novel: title, logline, core premise, theme and notes.
_Avoid_: Specification, constitution

**Spec**:
The plan for one batch of chapters to write next, with a checklist of those chapters.
_Avoid_: Creative plan, task list, specification

**Knowledge**:
The settled facts of one novel, such as its characters, places, terms and writing style.
_Avoid_: Information

**Strategy**:
A technique or ability a character can use to drive the plot, recorded in **Knowledge** with its limit or cost.
_Avoid_: Strategic reversal

**Journal**:
The record of what happened to each character, place or plot thread, and in which chapter.
_Avoid_: Tracking
