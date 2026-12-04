# Design: Final product polish

## Schema version 3
```ts
goal?: { mode: "lock" } | { mode: "discover"; required: string[] } | { mode: "unlock"; target: string };
clue.digit: "" | "0".."9"           // "" = no number (version 3)
prop.shadow?: boolean; prop.brightness?: number  // 0.4..1.6, optional in version 2 and 3
```
`fileVersion`:
- returns 3 when the goal is not the lock or when any object has no number
- otherwise returns 2 when library objects are used
- otherwise returns 1

`serializeExperience` omits `goal` for lock mysteries. A version 1 or 2 file never carries a goal: a stray `goal` is ignored, as P1 would do. Lighting fields are additive. P1's prop parser drops unknown fields, so they do not need a new version.

## Domain (`domain/goal.ts`)
- `lockClues` lists the numbered objects in order. They drive the combination, the dial count and the evidence code.
- `requiredIds` per mode: lock → numbered objects; discover → `required`, or all objects if the list is empty; unlock → `[target]`.
- `requirementsMet(found)`.
- `goalProblem` covers a missing target, missing required objects, no numbers in lock mode, and required objects that `reachableOrder` cannot reach.
- `draftProblem` order: conditions, objects, placement, names, digit format, goal, title and letter.

## Player (`app/game.ts`)
- Lock mode is unchanged for the chapters. The lock button enables when the numbered objects are found.
- Other modes: when the requirements are met, `play.solved` is set. After 1.1 s, so the object's animation can finish (0 s with reduced motion), `showReward` opens the final letter.
- A found object with no number and a message opens the note dialog.

## Studio (`app/creator.ts`, `ui/Creator.tsx`, `styles/studio.css`)
- The default draft is `showcaseTemplate()`. A blank mystery uses the "find the objects" goal, and new objects have no number.
- Inspector sections are `<details>` elements. "Opens only with" and "Opens only after" set the start state automatically. "Hidden until revealed" is a checkbox.
- The object list is updated in place (a row is rebuilt only when its content changes). Rebuilding the list while a field committed on blur was swallowing the next click on a row; the browser suite caught it.
- Bottom sheet below 720 px: fixed, 50 svh when open, 52 px handle when closed. Opening it scrolls the canvas to the top, with a scroll margin for the sticky toolbar.
- Contact shadow: each library asset may define `ground` (contact line and width). The shadow is a blurred radial ellipse inside the object art, so it is drawn in both Ghost Lens layers.

## Ready-made template: "A Gift in the Archive"
It uses the Lost Archive room plate.
1. Green notebook on the desk, with a message that reveals the key.
2. Brass key in the open drawer. It is hidden until the notebook is read, visible only in the light, and gives "Brass key".
3. Lockbox chest on the right of the desk. It is locked until the player has "Brass key", it is the final object, and it holds the secret.

All three objects have contact shadows and brightness tuned to the lamp-lit desk (0.86 to 0.95). Because the image is a chapter plate, the player also gets the chapter's rain and lamp.

## Correctness properties
- P15: for random condition graphs and random goals, an accepted mystery is always finishable by a player who inspects everything available.
- P16: if every object can be found, locked objects have a reason, and a lock goal has a numbered object, then the mystery is accepted.
- P17: version 2 and 3 files round-trip, including numberless objects and goals.
