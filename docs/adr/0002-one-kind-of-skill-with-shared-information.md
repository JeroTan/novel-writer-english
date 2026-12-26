# One kind of skill, with shared Information

Novel Commands and Novel Skills are now a single thing, Novel Skills. Each one does a job an Author can ask for. Writing reference that several of them need, such as genre guides and dialogue techniques, is plain Markdown in one Information folder that skills read when they need it.

Most AI Tools now start skills by typed name, so keeping two kinds only made the workflow harder to learn. An AI Tool also reads the description of every installed skill in each conversation, so reference material shipped as skills cost space even when it was not used. The trade-off is that a genre guide no longer loads by itself in a chat where no Novel Skill is running.

This replaces the split between commands and skills in ADR 0001. Its other decisions stand: one source, a native format per AI Tool, and a flat `skills/` folder. Where a tool cannot start a skill by typed name, the Installer still writes a command file for it.

## Considered Options

- **Keep reference material as skills.** It would load by itself, but adds 26 more names to every conversation.
- **Copy reference material into each skill that uses it.** Each skill would stand alone, but the copies would drift apart.
