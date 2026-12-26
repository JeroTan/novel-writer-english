# Novel Writer English

## Agent skills

### Issue tracker

Specs and tasks are local Markdown files in `.scratch/`, which git ignores. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles, recorded as a `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.

## Working rules

- Run `npm run check` before calling work done.
- Ship Novel Skills from `src/skills/`. Never ship Dev Skills from `.claude/skills/` or `.agents/skills/`.
- Keep one source for each Novel Skill. Let the Installer generate each AI Tool’s format, including command files where needed.
- Start every Novel Skill name with `novel-`.
- Keep `README.md` about the current version only. Put old names and upgrade steps in `version_history.md`.
- Protect the Author’s files. If a change could lose their work, stop before writing.
