# One source, a native format per AI Tool

> [ADR 0002](0002-one-kind-of-skill-with-shared-information.md) supersedes the distinction between Novel Commands and Novel Skills. The examples below use 1.6.0 names. In 2.0, use `$novel-plan` in Codex CLI and `/novel-plan` in the other tools.

Novel Skills and Novel Commands are written once in `src/`, and the Installer converts them to the format each AI Tool expects. Novel Commands become skills in Claude Code, Codex CLI and Antigravity, but stay custom command files in OpenCode and Gemini CLI, because those two do not document a way to start a skill by typing its name. Every installed skill sits directly in the tool's `skills/` folder, since Claude Code did not load skills nested in category folders when we tested it.

Codex CLI and Antigravity share `.agents/skills/`, so the Installer writes those files once. The name stays the same across tools. Authors type `$novel-planner` in Codex CLI and `/novel-planner` in the other tools.

## Considered Options

- **Ship everything as skills.** Simplest to build, but Authors could no longer type `/novel-planner` in OpenCode or Gemini CLI.
- **Keep the category folders when installing.** Codex CLI and OpenCode read them, but Claude Code loaded only 3 of 26 Novel Skills that way.
- **Name commands like folders, `novel/planner`.** The Agent Skills standard allows only lowercase letters, numbers and hyphens in names, so `novel-planner` is the one form that works in every tool.
