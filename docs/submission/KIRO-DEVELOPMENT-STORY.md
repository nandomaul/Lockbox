# How Kiro built LOCKBOX

This is a factual record. Every number below was produced by commands run in the Kiro sessions and can be reproduced from the repository. Where something was not measured or not verified, this document says so.

## Who did what

| Contributor | Role in LOCKBOX |
| --- | --- |
| Product owner (one person) | Concept, product decisions, design approval, manual testing, submission |
| AI-assisted design workflow (ChatGPT, OpenAI image generation) | Visual identity, story copy, the playable single-file prototype `reference/LOCKBOX.html`, scene photographs and the asset pack with its manifest. Recorded in `docs/asset-pack/ASSET-LICENSES.md` and `NOTICE.md`. All of this came before engineering. |
| **Kiro** (Kiro Web, Vibe mode) | Feasibility analysis, asset verification, all production code in `src/`, `e2e/` and `.github/`, the `.kiro/` specs, steering and hooks, the documentation in `docs/`, pull requests, and this submission package |

The prototype and asset pack were committed on 2 December 2026 (`50c9566`). Kiro's first production commit is `5c4265a` on 3 December 2026. Nothing in `src/` was copied from outside the project. The prototype's markup and CSS were extracted from `reference/LOCKBOX.html` by script and then ported to typed modules.

Kiro also wrote one new piece of artwork: `public/assets/library/brass_key.svg`, a vector key for the Creator Studio. Kiro also cropped and downscaled the chest and notebook frames from the supplied sprite masters. It did not generate any images.

## Milestones

### P0: port and ship (PR #1, merged 3 Dec 2026)
- **Feasibility report.** Before any code: the simplest reliable Ghost Lens technique (CSS mask over a duplicated image), normalised coordinates, file format, persistence risks and a P0/P1 plan.
- **Asset intake.** Checked all 95 manifest entries against their SHA-256 hashes (0 mismatches) and checked the prototype's own hash. It also matched every data URL embedded in the prototype to the corresponding production file by hash, which is how `src/content/chapters.data.json` was built.
- **Port.** Ported the prototype to Vite + React + TypeScript:
  - `src/domain`: pure rules (geometry, `.lockbox` validation, conditions, lock, story progress)
  - `src/engine`: `GhostLens`, rain and masks, one stage factory per chapter
  - `src/app`: screen controllers
- **Change from the prototype.** Uploaded photos are now re-encoded through a canvas: orientation applied, long edge capped at 1920 px, EXIF/GPS removed.
- **Tests and deployment.**
  - Unit and property tests: 52 at the end of P0.
  - Headless-Chromium runs of all three chapters, Creator Mode, import/export and the phone layout.
  - A GitHub Actions workflow that tests, builds and deploys to GitHub Pages.

### P1: Creator Studio (PR #2, merged 3 Dec 2026)
- **`.lockbox` version 2.** An optional `prop` per object (library asset, size, rotation, layer, visibility).
- **Library and rendering.**
  - A 12-object library built from existing assets.
  - The chest's 12 frames were cropped and downscaled from about 4.8 MB to 290 KB.
  - `PropStage` draws each object in both the dim and the lit layer of the Ghost Lens. Lens-only objects exist only in the lit layer.
- **Studio.** Drag and drop, move/resize/rotate/layer, a condition inspector with links on the canvas, an inventory, undo/redo, templates, the *Test light* mode and a first-time guide.
- **Validator.** Named cycles, missing items and hidden objects that nothing reveals.
- **Browser suites in CI.** Three suites were added to the repository: `story`, `creator-studio` (the acceptance scenario) and `mobile`. They run in CI with the runner's Chrome.
- **Result.** 89 unit tests; 3 browser suites with 66 checks.

### P2: final polish (PR #3, open at the time of writing)
- **Version 3.** Three ways to win (`goal`) and objects without a number.
- **Player.** Auto-finish for the non-lock goals, and immediate messages for objects without a number.
- **Lighting.** Contact shadows and brightness for objects.
- **Ready-made template.** *A Gift in the Archive*.
- **Studio layout.** Canvas first, plain-language collapsible sections, *Play animation*, touch-only hints, a phone bottom sheet, a four-step guide and Share.
- **Result.** 111 unit tests; 4 browser suites with 109 checks.

## Specification-driven development
Five specs live in `.kiro/specs/`. Each has `requirements.md` (user stories with EARS-style acceptance criteria), `design.md` (modules, data model, numbered correctness properties) and `tasks.md` (checked when done, unchecked when not):

| Spec | Milestone | Properties |
| --- | --- | --- |
| `ghost-lens-engine` | P0 | P1–P5: coordinate round trip, resize invariance, hit-test symmetry, plane projection, story persistence |
| `experience-schema-io` | P0 | P6–P8: export/import identity, parser only throws `ExperienceError`, safe file names |
| `creator-mode` | P0 | photo downscaling |
| `creator-studio` | P1 | P9–P14: v2 round trip, lowest version written, validator soundness and completeness, undo/redo, prop fuzzing |
| `final-polish` | P2 | P15–P17: goal soundness and completeness, v2/v3 round trip |

The specs are honest about gaps. The tasks for product-owner visual review and real-device testing are still unchecked.

## Steering and hooks
**Steering** (`.kiro/steering/`):
- `product.md`: scope and non-goals. No backend, accounts, payments, multiplayer or new chapters. Use the lowest file version.
- `tech.md`: stack, commands and layout.
- `conventions.md`: React renders once, coordinates are always normalised, library objects must use existing files, every edit goes through `commit()`, never rebuild rows the user may be clicking.
- `design-system.md`: loaded only for style and UI files. Points to the approved stylesheet.
- `testing.md`: the property list and how to run the browser suites.

Some of these rules were written after a bug, so the bug stays fixed. For example, the "never rebuild rows" rule came from the P2 lost-click bug.

**Hooks** (`.kiro/hooks/`, five files):
- `domain-tests-on-save`: runs the domain tests when `src/domain` changes.
- `library-integrity-on-save`: runs the library and schema tests when the library or its artwork changes.
- `verify-before-stop`: blocks ending a turn while TypeScript has errors.
- `fidelity-reminder`: reminds the agent to compare style and markup edits against the prototype.
- `e2e-reminder-on-engine-save`: asks for the browser suites after engine edits.

The hooks are configuration in the repository. The development in this project ran in Kiro Web sessions where hook output was not visible in the session log, so we do not claim they fired during development. The checks they describe were run explicitly at every milestone, and those runs are recorded below.

## Property-based testing
The tests use fast-check: 29 `fc.assert` properties across the unit tests. The most valuable ones:
- **Coordinates round-trip.** For any image size, screen size and fit mode, `toImage(box, toSurface(box, p)) = p`.
- **Files round-trip.** For random experiences, with random library objects and with numberless objects and goals, export then import returns the same experience. The written version is the lowest one that holds it.
- **The parser fails safely.** For arbitrary JSON, and for valid files with one field replaced by arbitrary JSON, the parser either returns a clean experience or throws `ExperienceError`, nothing else.
- **The validator agrees with a simulated player.** Random graphs of up to six objects, with random start states, `after` links, reveals, items and a random goal, are checked against a player who repeatedly inspects anything available. If the validator accepts the mystery, that player always reaches the goal (500 runs per property). If that player can find everything, locked objects have a reason and a lock goal has a numbered object, the validator accepts it.
- **Undo walks the history.** Undo goes back through every recorded state within the limit, and redo goes forward.

## Real bugs found, and what fixed them
| Milestone | What went wrong | How it was found | Fix |
| --- | --- | --- | --- |
| P0 | A hotspot exactly on the right or bottom edge of the image could fail to map back to the image because of floating-point error | Property test, coordinate round trip | `toImage` tolerates 1e-9 and clamps |
| P0 | Downscaling property failed for 1 px-high images (`1922×21`, `3841×1`) | Shrunk counterexamples | The property was wrong, not the code: it now allows half a pixel of rounding and the 1 px minimum side |
| P1 | With the title still empty, the studio reported "Add a title" instead of the circular condition the creator had just made | `creator-studio` browser suite | `draftProblem` reports condition problems first |
| P2 | After typing in a field, the next click on the object list did nothing, because blur fired `change` and rebuilt the list mid-click | `creator-studio` browser suite | The list updates rows in place, and a steering rule records it |
| P2 | `parseGoal` rejected a "required" list with duplicate ids | Unit test | Deduplicate before validating |

Test-script bugs were also found and fixed. They were not product bugs. A text match picked "Brass key" out of another object's condition summary, so objects are now matched by title. Dial typing in an early smoke script was also corrected.

## Engineering decisions and trade-offs
- **React renders once; an imperative engine drives the DOM.** This keeps the approved motion and pointer behaviour exactly. The cost is less idiomatic React, offset by keeping every rule in pure, tested modules.
- **Normalised coordinates through a single `fitImage`.** Layout bugs cannot move hotspots. All placement goes through one tested function.
- **Two-layer rendering for objects.** Objects light up exactly like the photo with no per-frame JavaScript. The cost is two DOM copies per object, at a limit of six objects.
- **The lowest file version that fits.** Simple mysteries stay readable by older builds. Version 3 files do not open in P0 or P1 builds, which show "not supported".
- **Reachability fixpoint plus cycle naming**, instead of a general solver. It is fast, deterministic, and gives messages a creator can act on. It is checked against a simulated player rather than proven.
- **No backend.** There are no accounts, costs or privacy exposure, and sharing works by file. The trade-off is that there is no gallery or link sharing.
- **Browser suites in the repository and in CI, using the runner's Chrome.** In the Kiro sandbox, a Chromium build from npm (`@sparticuz/chromium`) was used locally. It is not a project dependency.

## Test results (latest verified run)
Recorded on branch `docs/submission`, based on `feat/lockbox-final-polish` at `0405517`, before this documentation was written:

| Command | Result |
| --- | --- |
| `npm test` | 9 files, **111 tests passed** |
| `npm run build` | type check and build pass; JS 342.94 kB (106.56 kB gzip), CSS 58.63 kB (14.63 kB gzip) |
| `npm run e2e` | 4 suites (`story`, `template`, `creator-studio`, `mobile`), **109 checks passed**, no console errors or failed requests |
| CI on PR #3 | `npm test`, build and browser suites: success |

During P2, the same browser suites also passed when the app was served under `/Lockbox/` (the GitHub Pages path). Code size at that commit: about 4,900 lines of application TypeScript, 950 lines of unit tests and 650 lines of browser suites.

**Not verified:** real iOS and Android devices, Safari, Firefox, the system share sheet, screen readers beyond accessible names and focus order, and performance on low-end phones. No performance metrics were measured, and no user feedback was collected.

## Credits used
Kiro credit usage was not recorded in the repository or the session. Fill this in from the Kiro account dashboard before publishing: _____ credits of the 4,000 promotional credits.
