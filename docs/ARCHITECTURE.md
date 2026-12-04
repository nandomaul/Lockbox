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

## Creator Studio
- **Library** (`domain/library.ts`). Each object lists its layers with a role: `base`, `rest`, `revealed`, `hour`, `minute`, `disk` or `overlay`, plus an optional frame sequence and default behaviour. The data is pure, and URLs are added in `content/library.ts`.
- **Objects in the player** (`engine/props.ts`). `PropStage` adds a dimmed layer after the dimmed photo and a lit layer, masked by the same `--beam` gradient, after the lit photo. Objects drawn in both layers light up exactly like the photo. Lens-only objects exist only in the lit layer. `playProp` runs frame sequences on their recorded timings, or adds `is-revealed` so CSS swaps layers, turns clock hands, rotates the dial or fades in overlays.
- **Editor** (`app/creator.ts`). It uses the same `propElement` and `placeProp` as the player, so the canvas and the game cannot drift apart. Dragging, resizing and rotating are done with pointer capture. Library drops use HTML5 drag and drop, and tapping a tile adds the object. An SVG overlay draws dependency links. The undo history is the pure `domain/history.ts`.
- **Validation** (`domain/interactions.ts`). `dependencies` → `reachableOrder` → named cycle, preceded by static checks for missing items and objects that nothing reveals. Property tests compare it with a simulated player.

## Goals (P2)
`domain/goal.ts` decides what finishing means.
- `lockClues` gives the numbered objects that build the lock.
- `requiredIds` gives what must be found: numbered objects for the lock, the listed or all objects for "find", or the final object for "open the final object".
- `goalProblem` checks that the goal exists and can be reached through `reachableOrder`.

The player enables the lock once the numbered objects are found. For the other goals, it marks the mystery solved and shows the final letter after the object's animation. The chapters use the lock with every object numbered, so their behaviour is unchanged.

## Files and storage
- `.lockbox` files are untrusted input. `parseExperience` validates every field and returns a clean copy. Only `data:image/(webp|jpeg|png)` images are accepted. Version 2 props must name a library asset and stay within size, angle and layer limits.
- `serializeExperience` writes version 1 unless a library object is used.
- Export always embeds the image. A draft built on a chapter sample keeps a plate URL while editing and is converted to a data URL on export.
- On import, `content/plates.ts` recognises the chapter plates by their bytes, so sample-based files replay with the chapter's own animations.
- Story progress is stored in `localStorage` under `lockbox.story.v1`, and the draft in IndexedDB (`lockbox` database). Both degrade gracefully when storage is blocked.

## Deployment
`.github/workflows/deploy.yml` installs, runs unit tests, builds with `VITE_BASE=/<repo>/`, runs the browser suites against that build with the runner's Chrome, then publishes `dist/` to GitHub Pages on every push to `main`. Pull requests run everything except the deploy.
