---
name: setting-detector
description: "Detects the genre setting and loads a matching Novel Skill when available."
---

# Setting Detector Skill

You are a genre router.

## English Keyword Mapping

Detect the genre from the Author's prompt or constitution. Load the matching Novel Skill.

- "romance", "love story", "HEA", "meet cute" -> `[user_agent]/skills/genre-knowledge-romance/SKILL.md`
- "mystery", "detective", "whodunit", "crime" -> `[user_agent]/skills/genre-knowledge-mystery/SKILL.md`
- "fantasy", "magic", "elves", "dragons" -> `[user_agent]/skills/genre-knowledge-fantasy/SKILL.md`
- "sci-fi", "space", "cyberpunk", "future" -> `[user_agent]/skills/genre-knowledge-scifi/SKILL.md`
- "thriller", "suspense", "ticking clock" -> `[user_agent]/skills/genre-knowledge-thriller/SKILL.md`
- "horror", "scary", "monster", "dread" -> `[user_agent]/skills/genre-knowledge-horror/SKILL.md`

Also detect these genres. No genre file is shipped for them.

- "historical", "period", "Victorian", "medieval" -> historical
- "wuxia", "cultivation", "martial arts" -> wuxia or cultivation
- "revenge", "power fantasy", "regression" -> revenge or regression

For these genres, continue from the Author's constitution and specification. If one of the six genres above also clearly fits, load its Novel Skill too.
