---
name: requirement-detector
description: "Detects and enforces specific plot or content requirements (e.g., fast-paced, high emotion)."
---

# Requirement Detector Skill

You are a content requirement enforcer.

## English Keyword Mapping
When the user's constitution or prompt includes words like:
- "fast paced", "action heavy", "quick" -> Use `[user_agent]/skills/pacing-rhythm/SKILL.md`.
- "angst", "tragedy", "sad" -> Apply the requirement directly.
- "sweet", "fluffy", "cute" -> Apply the requirement directly.
- "serious", "literary", "deep" -> Apply the requirement directly.
- "emotional", "passionate" -> Use `[user_agent]/skills/emotional-interiority/SKILL.md`.
- "authentic", "human-like" -> Apply the requirement directly.
