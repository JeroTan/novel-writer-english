---
name: novel-uploader-guidelines
description: "Check a novel for publication and prepare a host-specific export. Use when the author asks about upload requirements, release readiness or publishing selected chapters. Not for writing chapters or creating a listing alone."
argument-hint: "[Optional: novel, publishing destination and chapters]"
---

# Check a novel for publication

Show what is ready to publish, what still needs attention and exactly what would be sent. A readiness check leaves the project and destination unchanged.

## Read

Ask where the author publishes and which novel and chapters to include if unclear. Include `untitled` when choosing among novels. Confirm the intended reader and destination.

For Cloudflare R2, read `[user_agent]/information/upload/r2.md`. For a different host, ask for its requirements and use those for a local check. State what cannot be verified. Keep the export local if the upload procedure is unknown.

Check `./novels/[novel-name]/meta.json` against `[user_agent]/templates/meta.json` and the allowed values in /novel-meta. Compare the title with `./novels/[novel-name]/specification/premise.md`. For a title change, follow `[user_agent]/information/guide/story-files.md` before preparing paths.

## Steps

1. Use `list_chapters` in Story Lookup (`novel-writer`) when available, or search `./novels/[novel-name]/content/` recursively. Match the selection to the actual chapters in numeric order. Check the intended cover under `./novels/[novel-name]/assets/` if applicable.
2. Check the listing, chapter order, formatting, links and cover against the host guide. Flag placeholders, unfinished passages, private notes and working summaries. Show conflicts briefly, ask which version to use and continue independent checks.
3. Report blockers by file with a concrete fix. If the author only wants guidance or a check, stop before making an export.

## Save

When preparing files, build a separate export in an unused location. Leave originals intact. Preview proposed edits or renumbering and get a yes before applying them to copies. Include only the selected publication files. Recheck the export.

Show the exact destination, source-to-destination mapping and any replacements. **Wait for a clear yes to this upload.** Permission to prepare files does not authorize publishing. Stop if blockers remain, a replacement is uncertain or the selection changes. Confirm any revised mapping before sending.

Use the host guide to transfer and verify the selected files. If access is unavailable, leave the export local. Report what reached the destination, what failed and what remains unverified.

## Finish

Offer the next relevant skill, such as /novel-meta for missing listing details or /novel-guide-me for the next batch, and continue on a yes.
