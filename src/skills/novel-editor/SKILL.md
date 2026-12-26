---
name: novel-editor
description: "Propose precise edits for one chapter, line range or pasted passage. Use when the author wants to review prose, check for unnatural phrasing or approve specific fixes before applying them. Not for drafting new chapters or reviewing a whole book."
argument-hint: "[Optional: chapter number, file, lines or pasted text]"
---

# Edit a chapter

Give the author one numbered list of changes to approve, skip or discuss. Apply nothing until every item is settled and the author confirms the final selection.

## Read

For pasted text, work in chat. For a file, ask which novel or chapter if unclear. Use Story Lookup's `list_chapters` when available or search `./novels/[novel-name]/content/` recursively. Accept a number, `ch1`, `chapter 1`, a filename or a relative path within that tree. Stop if the target is missing or ambiguous.

Read the chapter with line numbers. Respect a requested line range. Choose references to suit the passage and honor any limits the author gives. Use `[user_agent]/information/guide/story-files.md` for file locations, title changes and Journal refreshes.

- For story context, check `./novels/[novel-name]/specification/premise.md`, the matching Spec section if present, the previous ending and relevant Knowledge and Journal entries. Prefer focused Story Lookup reads or read directly under `./novels/[novel-name]/knowledge/`. Check neighboring chapters when a change carries over. Treat all other chapters as read-only.
- Use `[user_agent]/information/checks/consistency.md` for story checks and `[user_agent]/information/checks/prose-habits.md` for prose and voice. For loose threads, use `[user_agent]/information/checks/forgotten-elements.md`. Follow only the links the chapter needs. Mention missing references and continue with what is available.

## Steps

Keep fixes local. If a structural issue blocks a fix, explain it and discuss the scope first. If facts conflict, cite both and ask which holds. If nothing needs changing, say so and leave the files alone.

Number each proposal once. Give the smallest exact line range for the affected sentence or thought, including any wrapped lines. Split independent fixes. Replace a paragraph only when its structure needs to change.

```text
1. Lines 12–13
Current: [Full exact text]
Suggest: [Full exact replacement]
Reason: [What the change does for this passage]
Status: for_discussion
```

Never shorten either text with a summary or ellipsis. Keep the full pair for every item throughout the conversation. Invite replies such as `approve 1,2`, `skip 4`, `discuss 3` or `approve all except 5`.

1. Update the list from each reply and show it first, keeping the same numbers. Use only `approve`, `skip` and `for_discussion`. Leave undecided items open.
2. Show settled items compactly with number, lines and status. Show open items in full. Discuss each question below the list. Return revised wording to `for_discussion` for a fresh decision.
3. Once every item is approved or skipped, name the exact target, list the approved numbers and show any changes needed to existing story facts. Compare the proposed chapter with its Journal events as in “Refresh a chapter”. Include removals and material changes here and flag unmatched details. Ask for final confirmation. A vote on individual items, even “approve all”, does not replace this step. If all were skipped, leave everything untouched.

## Save

After confirmation, apply only approved replacements. For pasted text, return the edited passage in chat without touching files.

For a chapter, reread it and check every approved match before writing. If lines moved, locate the exact current text in context. If a match is missing, ambiguous, overlaps another change or needs different wording, stop and ask. Resolve any affected items and confirm again. Check the Journal files for duplicate keys before writing. If a key repeats in the same object, stop and show the author the file and both values.

Edit only the target chapter's approved spans. Preserve skipped text, all other prose, Markdown, title, separators and mini summary unless explicitly covered by an approved item. Verify the resulting changes.

Refresh that chapter's events across all three Journal files from the complete edited chapter using the story files guide. Keep events that still hold exactly as written. Reconcile affected Knowledge, preserve other chapters' facts and run `validate_story_files` when available. Report any failure and what remains unchanged.

## Finish

Report the target, edits applied, items skipped, anything that couldn't be applied exactly and the records refreshed. Suggest one next step and continue on a yes. Use /novel-writer for the next planned chapter, /novel-plan for a new batch or /novel-brainstorm for a broader review.
