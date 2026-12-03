# Design: Ghost Lens engine

## Strategy
React renders the prototype's markup once (`src/ui/*`). Imperative controllers attach to element ids, matching the prototype line for line where behaviour matters. This keeps the approved visuals and timings intact and limits porting risk. Pure logic moves into `src/domain/` so it can be tested.

## Modules
| Module | Responsibility |
| --- | --- |
| `domain/geometry.ts` | `fitImage` (object-fit math), `toSurface`/`toImage`, `isLit` hit test |
| `domain/projective.ts` | `planeMatrix` (square to quad `matrix3d`), `blendQuad`, `smoothstep` |
| `domain/lock.ts`, `domain/story.ts` | Combination, dial maths, story progress |
| `engine/ghostLens.ts` | Pointer, touch and keyboard handling, CSS variables `--light-x/y`, `--radius` |
| `engine/effects.ts` | Rain canvas clipped to window panes, glass masks, glints |
| `engine/stages/*.ts` | One `StageFactory` per chapter, registered by chapter id |
| `app/game.ts` | Landing, chapter gateway, player, evidence, lock, finale |

## Ghost Lens rendering
Two copies of the photo are stacked. The lower one is dimmed by CSS. The upper one is masked by a radial gradient centred at `--light-x/--light-y`. Pointer moves only update CSS variables, batched with `requestAnimationFrame`.

## Correctness properties
- P1: For any image size, surface size and fit, `toImage(box, toSurface(box, p)) = p`.
- P2: The normalised position of a hotspot is unchanged by resizing.
- P3: `isLit` is symmetric and invariant under uniform scaling.
- P4: `planeMatrix(q)` maps the corners of a 100 px square onto `q`.
- P5: Story progress round-trips through storage, and completion is permanent.
