---
inclusion: always
---
# Engineering conventions

## Architecture
- React renders static markup once. The engine drives it imperatively through element ids, exactly as the prototype did. Do not re-render engine-owned nodes from React state; it would reset pointer tracking and running animations.
- New rules go into `src/domain/` as pure functions first, with tests, and are then called from `src/app/`.
- A new chapter is a stage factory registered in `src/engine/stages/index.ts` plus its data in `src/content/chapters.data.json`.
- Coordinates are always normalised 0..1 against the native image and mapped through `fitImage`/`imageBox`. Never store pixel positions.

## Safety
- Treat imported `.lockbox` files as untrusted. Validate with `parseExperience`; accept only `data:image/(webp|jpeg|png)` images or app-served plate URLs. Never use `innerHTML` with file content.
- Uploaded photos are re-encoded through a canvas, which applies orientation, limits the long edge to 1920 px and strips EXIF/GPS metadata.
- Clue digits are stored in plain text inside a `.lockbox` file. Do not describe the lock as security.

## Changes
- Make incremental, targeted edits. Do not remove features without approval.
- Run `npm test` and `npm run build` before committing.
- Commit messages use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
