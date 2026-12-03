# Requirements: `.lockbox` schema, import and export

## Requirement 1: Compatibility
1. The file format SHALL remain `.lockbox` schema version 1: `{version, title, opening, reward, image, clues[{id, x, y, title, text, digit, interaction?}]}`.
2. Files exported by the HTML prototype SHALL open unchanged. Missing `interaction` fields SHALL default.
3. A file whose image is a chapter plate SHALL replay with that chapter's animations.

## Requirement 2: Validation
1. Import SHALL reject files over 17 MB, invalid JSON, other versions, over-long text, more than six clues, duplicate or unsafe ids, positions outside 0..1 and non-digit lock values.
2. Images SHALL be `data:image/webp|jpeg|png;base64` only. Remote URLs and SVG SHALL be rejected.
3. Unknown fields SHALL be dropped. Import errors SHALL show a readable message and leave the app unchanged.
4. Object conditions that make the mystery impossible to finish SHALL be rejected.

## Requirement 3: Export
1. Export SHALL embed the image, so the file plays offline in any browser.
2. File names SHALL be a safe slug of the title with the `.lockbox` extension.

## Requirement 4: Drafts
1. Save SHALL store the draft in IndexedDB. Reload SHALL restore it.
2. IF IndexedDB is unavailable THEN Save SHALL tell the user to export a copy.
