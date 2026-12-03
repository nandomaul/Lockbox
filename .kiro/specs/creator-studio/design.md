# Design: Creator Studio

## Data model: `.lockbox` version 2
Version 2 adds one optional field per clue. Everything else is unchanged.

```ts
prop?: {
  asset: string;                 // library id, e.g. "lockbox", "brass-key"
  scale: number;                 // width as a fraction of photo width, 0.02..1
  rotation: number;              // degrees, -180..180
  layer: number;                 // integer 0..99, higher draws in front
  visibility: "always" | "lens"; // "lens": only inside the Ghost Lens beam
}
```
The clue's `x`/`y` is the object's centre. Height follows the artwork's aspect ratio, so one number keeps proportions at any size. `interaction.animation` gains `"asset"` (the object's own animation).

`fileVersion()` returns 2 only when a clue has a prop or uses `"asset"`. `serializeExperience` always writes the lowest version that holds the content. Plain hotspot mysteries therefore stay version 1. A version 1 file that happens to contain `prop` is read as version 1 and the prop is dropped, which is what the prototype would do.

## Modules
| Module | Responsibility |
| --- | --- |
| `domain/library.ts` | Library definitions: layers, roles, frame sequences, defaults. Pure data, no URLs. |
| `domain/experience.ts` | `parseProp`, version handling, `fileVersion`, condition problems reported before missing text |
| `domain/interactions.ts` | `dependencies`, `reachableOrder`, cycle detection, `inventoryItems`, richer `interactionProblem` |
| `domain/history.ts` | Pure bounded undo/redo stack |
| `content/templates.ts` | Chapter and blank templates, `objectFromAsset` |
| `content/library.ts` | Thumbnails and preloading |
| `engine/props.ts` | `propElement`, `placeProp`, `playProp`, `settleProp`, and `PropStage` for the player |
| `app/creator.ts` | Studio controller: library, drag/resize/rotate, inspector, links, test light, undo, guide |
| `app/game.ts` | Mounts `PropStage`, plays object animations, shows the inventory |

## Rendering objects under the Ghost Lens
`PropStage` inserts two full-surface layers into the lens surface: one right after the dimmed photo and one right after the lit photo. The lit layer uses the same `--beam` mask as the lit photo. Every object is drawn in both layers, so it darkens and lights exactly like the photograph. A `"lens"` object exists only in the lit layer, which makes a key invisible until the light passes over it. An inner world is sized to the image box from `fitImage`, and objects inside it are positioned in percentages.

## Validation
`dependencies(clue)` lists what an object waits on: its `after` object, every other object that gives its required item, and, if hidden, every object that reveals it. `reachableOrder` is the fixed point of `availability`. Problems are checked in this order:
1. references and locked objects without a requirement
2. required items no other object gives, and hidden objects nothing reveals
3. unreachable objects, reported as a named cycle when the blocked objects wait on each other

## Undo
Snapshots copy the clues and share the image string, so 60 steps cost little memory. Discrete actions commit immediately. Text fields and sliders commit on `change`, so one edit is one step.

## Correctness properties
- P9: version 2 export then import is the identity, for random experiences with random props.
- P10: the written version is 2 exactly when some object has a prop.
- P11: for random condition graphs, if `interactionProblem` is empty then a simulated player finishes the mystery (soundness).
- P12: if a simulated player finishes and every locked object has a requirement, then `interactionProblem` is empty (completeness).
- P13: undo walks back through recorded states and redo walks forward, within the limit.
- P14: arbitrary JSON in `prop` only ever raises `ExperienceError`.
