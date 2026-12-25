# One source, a native format per AI Tool

Novel Skills and Novel Commands are written once in `src/`, and the Installer converts them to the format each AI Tool expects. Novel Commands become skills in Claude Code, Codex and Antigravity, but stay custom command files in OpenCode and Gemini CLI, because those two do not document a way to start a skill by typing its name. Every installed skill sits directly in the tool's `skills/` folder, since Claude Code did not load skills nested in category folders when we tested it.

## Considered Options

- **Ship everything as skills.** Simplest to build, but Authors could no longer type `/novel-planner` in OpenCode or Gemini CLI.
- **Keep the category folders when installing.** Codex and OpenCode read them, but Claude Code loaded only 3 of 26 Novel Skills that way.
- **Name commands like folders, `novel/planner`.** The Agent Skills standard allows only lowercase letters, numbers and hyphens in names, so `novel-planner` is the one form that works in every tool.
