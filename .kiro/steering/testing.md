---
inclusion: fileMatch
fileMatchPattern: "src/**/*.test.ts"
---
# Testing

- Domain rules get example tests plus fast-check properties. Shared generators live in `src/domain/arbitraries.test-utils.ts`.
- Properties wrap assertions in a block body (`value => { expect(...); }`) so fast-check never treats a returned value as a failure.
- When a property finds a counterexample, decide whether the code or the property is wrong and record the reason in a comment.

Current properties
1. `.lockbox` export then import returns an identical experience.
2. `parseExperience` only ever throws `ExperienceError`, for arbitrary JSON and for mutated valid files.
3. Hotspot coordinates round-trip between image and surface space for any image, screen size and fit mode.
4. A hotspot keeps the same relative position after a resize.
5. `fitImage` keeps aspect ratio; `contain` stays inside, `cover` covers.
6. The Ghost Lens hit test is symmetric and scale invariant.
7. Interaction settings are complete, bounded and idempotent; `after` chains are always solvable.
8. Lock dials wrap correctly; only the exact combination opens the lock.
9. Story progress survives save and reload; completed chapters stay completed.
10. Photo downscaling never upscales and preserves aspect ratio within rounding.
11. `.lockbox` version 2 round-trips with random library objects; the written version is 2 exactly when an object has a prop.
12. The condition validator agrees with a simulated player: it never accepts an unfinishable mystery, and it accepts every finishable one whose locked objects have a requirement.
13. Undo and redo walk the recorded history in both directions within the limit.
14. Arbitrary JSON in `prop` only raises `ExperienceError`.

15. For random condition graphs and goals, an accepted mystery is always finishable (P15), and every finishable one with reasons for its locks is accepted (P16).
16. Version 2 and 3 files round-trip with numberless objects and goals (P17).

Regression
- `src/content/chapters.test.ts` pins the chapter titles, combinations (731, 482, 619) and templates.
- `npm run e2e` runs four suites: `story` (all three chapters), `template` (first-time journey on the ready-made mystery, unlock goal, export/import, legacy v1 import), `creator-studio` (photo → chest → hidden key → condition → secret → lock goal → preview → export → import → solve) and `mobile` (phone layout, bottom sheet, touch drag, undo, play animation). Run it after any change to `src/engine` or `src/app`.
