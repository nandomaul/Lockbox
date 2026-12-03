# Design: `.lockbox` schema, import and export

- `domain/experience.ts`: `parseExperience(value, { allowDraft, allowedImageUrls })` returns a clean copy or throws `ExperienceError`. Drafts may reference app plate URLs; portable files may not.
- `app/files.ts`: `readExperienceFile`, `downloadExperience` (embeds plate URLs as data URLs before writing), `preparePhoto`, `restoreDraft`.
- `content/plates.ts`: fetches the three chapter plates once and indexes their data URLs, so imported samples (including prototype exports, which embed the same bytes) map back to their chapter.
- `storage/drafts.ts`: one IndexedDB record (`lockbox` database, `drafts` store).

## Correctness properties
- P6: `parseExperience(JSON.parse(serialize(e))) = e` for every valid experience.
- P7: For any JSON value, `parseExperience` returns or throws `ExperienceError`, never another error.
- P8: `exportFileName` always matches `^[a-z0-9-]+\.lockbox$`.

## Known limitation
Lock digits are plain text in the file. The lock is a game mechanic, not access control.
