# How Kiro was used

This document records what happened. Where something is planned rather than done, it says so.

## Workflow
1. **Discovery.** Kiro assessed technical feasibility for the LOCKBOX concept: Ghost Lens rendering, hotspot coordinates, the portable file format, persistence and risks.
2. **Reference intake.** Kiro inspected the approved `LOCKBOX.html` prototype and the asset pack. It verified all 95 manifest hashes and the prototype's SHA-256. It matched every embedded data URL and font in the prototype to its production asset file by hash.
3. **Specs.** Three specs live in `.kiro/specs/`:
   - `ghost-lens-engine`
   - `experience-schema-io`
   - `creator-mode`

   Each spec has requirements, a design with correctness properties, and tasks that track what was done.
4. **Implementation.** Kiro scaffolded Vite + React + TypeScript. It extracted the approved stylesheet and markup programmatically, then ported the prototype into typed modules:
   - `domain` (pure rules)
   - `engine` (GhostLens, effects, chapter stages)
   - `app` (controllers)
5. **Testing.** Kiro wrote example tests and fast-check property tests (52 tests in total). It ran headless-Chromium checks of the full story, Creator Mode, import/export, mobile layout and reduced motion.

## Steering
`.kiro/steering/` holds:
- `product.md`: scope, the source of truth and non-goals
- `tech.md`: stack, commands and layout
- `conventions.md`: architecture rules, input safety and commit style
- `design-system.md`: loaded for style and UI files
- `testing.md`: loaded for test files

## Hooks
`.kiro/hooks/` holds:
- `domain-tests-on-save.json`: runs domain tests when `src/domain` changes
- `verify-before-stop.json`: blocks ending a turn while TypeScript reports errors
- `fidelity-reminder.json`: reminds the agent to check style and markup edits against the prototype

## What property-based testing caught
- **Edge rounding.** A hotspot placed exactly on the right or bottom edge could fail to map back to the image because of floating-point error. `toImage` now uses a 1e-9 tolerance and clamps the result.
- **Faulty test assumptions.** Image downscaling was checked against an aspect-ratio tolerance that was too tight for 1 px-high images. Shrunk counterexamples (`1922×21`, `3841×1`) showed that the property, not the code, was wrong. The property now allows half a pixel of rounding and a 1 px minimum side.

## Changes from the prototype
- Uploaded photos are re-encoded: orientation applied, long edge capped at 1920 px, EXIF/GPS removed. The prototype stored the original file.
- Export embeds chapter plates as data URLs, and import recognises them, so sample-based files remain portable.
- IndexedDB database renamed from `lockbox-html-prototype` to `lockbox`. Drafts saved in the prototype file are not migrated.

## Browser verification (headless Chromium, recorded during development)
| Check | Result |
| --- | --- |
| Landing at 1440×900 | Renders, no console errors |
| Full story: chapters 1 to 3, wrong then correct codes, finale | Pass. Progress saved as all three completed |
| Creator: upload, place 3 hotspots, edit, save, export (209 KB), preview, solve | Pass |
| Import exported file, malformed file, remote-image file | Plays / rejected with message / rejected with message |
| Reload restores draft | Pass |
| 390×844 touch + reduced motion: story, creator, no horizontal overflow | Pass |
| Export chapter sample and re-import keeps chapter art | Pass |

Not yet verified: real iOS and Android devices, Safari and Firefox.

# P1: Creator Studio

## What Kiro did
1. **Spec.** Wrote `.kiro/specs/creator-studio/`: requirements, a design with the version 2 schema and properties P9–P14, and tasks. It also updated the `product`, `tech`, `conventions` and `testing` steering files and added two hooks:
   - `library-integrity-on-save.json` runs the library and schema tests when the library or its artwork changes.
   - `e2e-reminder-on-engine-save.json` asks for the browser suites after engine or controller edits.
2. **Assets.** Measured every production asset from the manifest (size, alpha, pivots). It cropped the chest and notebook frame sequences to their alpha bounds and downscaled them: 12 chest frames went from about 4.8 MB to 290 KB. It authored the brass key as a vector and defined 12 library objects using existing files.
3. **Implementation.**
   - schema version 2 with version selection
   - `PropStage`, which renders objects in the dimmed and lit layers of the Ghost Lens
   - object animations
   - inventory
   - a validator with named cycles
   - undo history
   - templates
   - the studio controller (library, drag/resize/rotate, condition inspector, links, test light, guide)
4. **Tests.** Wrote unit and property tests, and browser suites that now live in the repository (`e2e/`) and run in CI.

## What the tests caught
- **Problem order.** With a title still missing, the studio reported "Add a mystery title" instead of the circular condition the creator had just made. `draftProblem` now reports broken conditions first.
- **A test bug, not an app bug.** The acceptance script picked objects by matching text. "Brass key" also appears in the chest's condition summary ("Locked until the player carries “Brass key”"), so the script selected the wrong object. Objects are now matched by title.
- **Intended behaviour changes.** Three P0 tests changed for documented reasons: version 2 is now valid, unreachable loops are reported as named cycles, and condition problems come before missing text.

## Results recorded for this branch
| Check | Result |
| --- | --- |
| `npm test` | 89 tests in 8 files passed (P0: 52) |
| `npm run build` | type check and build pass |
| `npm run e2e`, served at `/` and at `/Lockbox/` | 3 suites, 66 checks passed, no console errors or failed requests |
| `story` suite | All three chapters, wrong then right codes (731, 482, 619), the Observatory clock-first rule, finale, saved progress |
| `creator-studio` suite | Acceptance scenario, run in preview and again after export and import |
| `mobile` suite | 390×844 touch with reduced motion: chapter 1 taps, tap to add, finger drag, undo, no horizontal scroll |

The browser runs used headless Chromium in the Kiro sandbox. Real iOS and Android devices, Safari and Firefox have not been tested yet.
