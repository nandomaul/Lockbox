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
