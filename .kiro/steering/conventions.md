---
inclusion: always
---
# Engineering conventions

## Architecture
- React renders static markup once. The engine drives it imperatively through element ids, exactly as the prototype did. Do not re-render engine-owned nodes from React state; it would reset pointer tracking and running animations.
- New rules go into `src/domain/` as pure functions first, with tests, and are then called from `src/app/`.
- A new chapter is a stage factory registered in `src/engine/stages/index.ts` plus its data in `src/content/chapters.data.json`.
- Coordinates are always normalised 0..1 against the native image and mapped through `fitImage`/`imageBox`. Never store pixel positions. Object size is a fraction of the photo width; height follows the artwork's aspect ratio.
- A new library object is an entry in `src/domain/library.ts` using files already in `public/assets`. Do not hot-link or invent artwork; the library test fails on missing files.
- Do not rebuild DOM rows that the user may be clicking. `renderEditorList` updates rows in place; follow that pattern for any list that re-renders on `change`.
- New goal or object rules go into `domain/goal.ts` or `domain/interactions.ts` first, with a simulator property in `goal.test.ts`.
- Every studio edit goes through `commit()` so it can be undone. Text fields and sliders commit on `change`.
- Object conditions are validated by `interactionProblem`. Add new condition kinds there first and extend the simulator properties in `studio.test.ts`.

## Safety
- Treat imported `.lockbox` files as untrusted. Validate with `parseExperience`; accept only `data:image/(webp|jpeg|png)` images or app-served plate URLs. Never use `innerHTML` with file content.
- Uploaded photos are re-encoded through a canvas, which applies orientation, limits the long edge to 1920 px and strips EXIF/GPS metadata.
- Clue digits are stored in plain text inside a `.lockbox` file. Do not describe the lock as security.

## Changes
- Make incremental, targeted edits. Do not remove features without approval.
- Run `npm test` and `npm run build` before committing.
- Commit messages use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
