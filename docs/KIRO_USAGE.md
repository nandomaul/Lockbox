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

# P2: Final product polish

## What Kiro did
1. **Spec and records.** Wrote `.kiro/specs/final-polish/` (requirements, design with schema version 3 and properties P15–P17, tasks). Updated the `product`, `conventions` and `testing` steering files.
2. **Before screenshots.** Captured the P1 studio and player at desktop and phone size before changing anything. They are in `docs/screenshots/before-p2/`.
3. **Flexible gameplay.**
   - `domain/goal.ts` with three ways to win.
   - Objects without a number, which messages, items, reveals and final objects need.
   - Schema version 3, written only when needed.
   - Player auto-finish for the non-lock goals.
4. **Studio UX.**
   - The object tray moved above the canvas.
   - The canvas became the widest column, with a sticky toolbar.
   - The inspector is split into collapsible sections in plain language.
   - Added "Play animation", touch-only hints and a phone bottom sheet.
5. **Visual quality.** Added contact shadows and a brightness control for library objects. Built the ready-made template *A Gift in the Archive* from existing assets and tuned its object positions against browser screenshots.
6. **First-time journey.** The studio opens on the template, with a four-step guide whose buttons do each step. Share uses the system share sheet where files can be shared.

## What the tests caught
- **A real UX bug.** After typing in a field, the first click on another object in the list did nothing. The field's blur fired `change`, which rebuilt the list between the mouse press and release. The `creator-studio` browser suite caught it. Rows are now updated in place, and the conventions steering file records the rule.
- **A test-data edge case.** `parseGoal` rejected a list with a duplicate id, because it compared the raw length with the number of objects. It now removes duplicates first.
- **Intended changes.** Some P1 test wording was updated, and the P1 acceptance suite now starts from a blank mystery and chooses the combination lock explicitly, so it keeps covering the legacy lock path.

## Results recorded for this branch
| Check | Result |
| --- | --- |
| `npm test` | 111 tests in 9 files passed, 3 consecutive runs (P1: 89) |
| `npm run build` | type check and build pass |
| `npm run e2e` served at `/` | 4 suites, 109 checks passed, no console errors or failed requests |
| `npm run e2e` served at `/Lockbox/` | 4 suites, 109 checks passed |
| `story` | All three chapters, codes 731, 482 and 619, finale and saved progress unchanged |
| `template` | First-time journey, unlock goal without numbers, export as version 3, import and finish, legacy version 1 import with lock 59 |
| `creator-studio` | P1 acceptance scenario on the combination-lock path |
| `mobile` | Canvas before list, collapsed sheet, half-height open sheet with the scene visible, touch hints, finger drag, undo, play animation |

Not yet tested: real iOS and Android devices, Safari, Firefox, and the share sheet (headless Chromium cannot share files, so the Share button stays hidden there).
