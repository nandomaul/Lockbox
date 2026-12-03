# Architecture

LOCKBOX is a static single-page app with no backend. Everything runs in the browser.

```
React (src/ui)  --renders once-->  DOM with stable ids
                                     ^
src/app/game.ts     landing, chapters, player, lock, finale   | drive the DOM
src/app/creator.ts  editor                                    | imperatively
src/app/files.ts    photo, import, export                     |
        |
        v
src/engine   GhostLens, effects, stages/{forgottenRoom, lostArchive, lastHour}
        |
        v
src/domain   geometry, projective, experience, interactions, lock, story, image   (pure, tested)
src/storage  localStorage (story), IndexedDB (draft)
```

## Why React renders only once
The approved prototype is carefully tuned imperative code. It handles pointer capture, CSS-variable light tracking, `requestAnimationFrame` hinges and canvas rain. Re-creating it as stateful React components would risk drifting from the approved motion and would re-render nodes that animations rely on. React owns the static markup. The engine owns behaviour. The pure rules sit underneath, where they are easy to test.

## Coordinates
The native plate size is 1672 × 941. Hotspots are stored as fractions (0..1) of the image. `fitImage` calculates where the image actually lands inside its container for `object-fit: contain` (player and editor) or `cover` (landing and finale), including `object-position`. Every marker, tap target and effect layer is placed through that box. This is why positions survive any resize, letterbox or crop.

## Ghost Lens
There are two stacked copies of the scene. The bottom copy is dimmed. The top copy is masked by a radial gradient at `--light-x`/`--light-y` with radius `--radius`. Pointer events only update CSS variables, batched with `requestAnimationFrame`. An object is "lit" when its centre is within 71% of the radius (`isLit`).

## Chapters as stage factories
Each chapter is a `StageFactory(chapter, ctx)` that returns `StageVisuals` with `resize`, `show`, `open`, `aim`, `discover`, and optionally `canInspect` and `complete`. Adding a chapter means adding data to `content/chapters.data.json` and registering a factory in `engine/stages/index.ts`.

## Files and storage
- `.lockbox` files are untrusted input. `parseExperience` validates every field and returns a clean copy. Only `data:image/(webp|jpeg|png)` images are accepted.
- Export always embeds the image. A draft built on a chapter sample keeps a plate URL while editing and is converted to a data URL on export.
- On import, `content/plates.ts` recognises the chapter plates by their bytes, so sample-based files replay with the chapter's own animations.
- Story progress is stored in `localStorage` under `lockbox.story.v1`, and the draft in IndexedDB (`lockbox` database). Both degrade gracefully when storage is blocked.

## Deployment
`.github/workflows/deploy.yml` installs, tests and builds with `VITE_BASE=/<repo>/`, then publishes `dist/` to GitHub Pages on every push to `main`.
