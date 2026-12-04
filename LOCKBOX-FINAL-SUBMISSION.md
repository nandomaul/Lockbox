# LOCKBOX — Final Kiroween 2026 Submission

**Name:** LOCKBOX
**Tagline:** Every secret deserves a story.
**Category:** Costume Contest
**Repository:** https://github.com/nandomaul/Lockbox
**Live demo:** https://nandomaul.github.io/Lockbox/
**Demo video:** _add YouTube/Vimeo URL_
**Deadline:** 4 December 2026, 2:00 pm Pacific Time (22:00 UTC; 5 December, 05:00 WIB)

This file collects every submission material in one place. All figures come from commands run in the Kiro sessions and are reproducible from the repository. Items marked **⚠️ MANUAL** have not been verified and must be checked by you.

---

## 0. Status at the time of writing (checked 4 Dec 2026, 10:19 UTC)

| Item | Status | Action |
|---|---|---|
| PR #3: P2 final polish → `main` | **Open, not merged.** CI passed (`0405517`). | **Merge it.** |
| PR #4: submission docs (plus this file) → `feat/lockbox-final-polish` | **Open, not merged.** CI passed (`8f324ab`). | After #3: click *Edit*, change the base to `main`, merge. |
| GitHub Actions | All recent runs passed: PR runs for #3 and #4, pushes to `main` for P0 and P1. | None |
| Production deployment | `bd5ec0c` (**P1**) deployed to GitHub Pages on 3 Dec 08:06 UTC, status *success*. | After merging, wait for the new deploy. |
| Live site content | **The live site is P1.** It does not yet have the ready-made template, the three ways to win, contact shadows or the phone bottom sheet. This document describes P2. | ⚠️ MANUAL: after the deploy, confirm the Creator Studio opens on *A Gift in the Archive*. |
| Repository visibility | Public | None |
| Licence | An MIT `LICENSE` is in the repo, but GitHub reports it as **"NOASSERTION"**. An explanatory paragraph appended below the MIT text stops GitHub from detecting it. | Recommended: move that paragraph into `NOTICE.md` so `LICENSE` is plain MIT. This changes documentation only. |
| `.kiro/` at the repo root | `main` has 4 specs, 5 steering files and 5 hooks. The 5th spec (`final-polish`) arrives with PR #3. | Merge PR #3. |
| Live URL reachability | The deployment API reports success. The Kiro sandbox cannot open github.io, so the page itself was not loaded from here. | ⚠️ MANUAL: open it on desktop and phone. |

---

## 1. Devpost description (paste as-is)

### Inspiration
Treasure hunts, escape rooms and hidden-object games share one feeling: a room that looks ordinary until you look closely. We wanted to make that feeling personal. What if any photograph could hide a secret, and the only way to find it was to search the dark with a light? A dark room, a moving beam and a brass lock felt like the right costume for what is, underneath, a small no-code game engine.

### What it does
LOCKBOX has two halves.

**Story Mode.** Three chapters follow Mira, an archivist who disappeared and left letters behind: *The Forgotten Room*, *The Lost Archive* and *The Last Hour*.
- You move the **Ghost Lens**, a beam of light, across a darkened photograph with a mouse, a finger or the arrow keys.
- Hidden objects appear in the light, and inspecting one plays its animation: a chest lid lifts, a notebook opens, clock hands run backward, a route draws across a floor plan, a star chart lights up.
- Each object gives a digit. The digits open a combination lock, and the lock opens the next letter.
- The story ends at daybreak, and progress is saved in the browser.

**Creator Studio.** Anyone can build their own mystery without code.
- **Start ready-made.** The studio opens on *A Gift in the Archive*: a notebook points to a brass key hidden in an open drawer, and the key opens a chest that holds your secret. A four-step guide covers writing the secret, playing it and sharing it.
- **Use your own photo.** Uploads are rotated to the camera orientation, resized to 1920 px and stripped of EXIF/GPS metadata.
- **Place real objects.** There are 12 objects made from the project artwork: chest, notebook, brass key, letter, archive document, wall clock, observatory clock, magnifier, telescope, framed photograph, floor plan and star chart. Drag them onto the photo, then move, resize, rotate and layer them. Soft contact shadows and a brightness control help them sit in the scene.
- **Give each object a job.** An object can hold a number, give an item, reveal another object, open only with an item or after another object, show a message, or solve the mystery. Some objects are visible only inside the Ghost Lens beam.
- **Choose how the player wins.** Open a combination lock, find the objects, or open a final object.
- **Know when it can't work.** The studio draws the links between objects and describes each one in plain words. When a mystery cannot be finished, it blocks preview and export and names the problem, for example: *Circular condition: "The old chest" → "Brass key" → "The old chest".*
- **Test, then share.**
  - *Try the light* shows what the player will see.
  - *Play animation* tests the selected object.
  - *Play preview* runs the real game.
  - Every edit can be undone.
  - Export creates one `.lockbox` file with the photo embedded. Anyone can open it from the LOCKBOX home screen, with no account or server.
  - On phones that support file sharing, a Share button opens the system share sheet.

On phones the studio puts the scene first and opens settings in a bottom sheet.

### How we built it
One product owner worked with AI tools that had separate roles.

1. **Design prototype and artwork (AI-assisted, before engineering).** An AI-assisted design workflow produced the visual identity, the story copy and a playable single-file HTML prototype. The scene photographs and cutouts were created with OpenAI image generation and prepared into an asset pack with a manifest of sizes, pivots, timings and SHA-256 hashes. The prototype is kept unchanged in `reference/LOCKBOX.html` as the design reference. The asset origin is disclosed in `NOTICE.md` and `docs/asset-pack/ASSET-LICENSES.md`.
2. **Production engineering with Kiro.** Kiro built everything after that, in three spec-driven milestones:
   - verified the asset pack
   - ported the prototype to Vite + React + TypeScript
   - built the reusable engine and the Creator Studio
   - designed the versioned `.lockbox` format and its validator
   - wrote unit, property-based and browser tests
   - set up CI and GitHub Pages

   Section 4 has the details.

### Challenges we ran into
- **Keeping the approved look while replacing the code underneath.** Rewriting the prototype's animations as React state would have risked drifting from the approved motion. The stylesheet and markup were extracted by script instead, and the engine kept the prototype's imperative structure behind typed modules.
- **Making placed objects belong in someone else's photo.** P1 objects looked pasted on. P2 added contact shadows derived from each object's contact line, per-object brightness, and a template positioned by reviewing browser screenshots.
- **Explaining why a mystery is impossible, not just that it is.** The validator follows dependencies, finds the blocked objects and names the loop.
- **Growing the file format without breaking old files.** The format went from version 1 (hotspots) to 2 (placed objects) to 3 (goals and objects without numbers). LOCKBOX always writes the lowest version that holds a mystery.
- **Bugs only a real browser shows.** After typing in a field, the next click on the object list did nothing, because the list was rebuilt between the mouse press and release. A scripted browser run caught it.

### Accomplishments that we're proud of
- The Ghost Lens works with mouse, touch and keyboard, and respects `prefers-reduced-motion`.
- The whole no-code journey runs as a browser test on every pull request: photo, animated chest, hidden key, condition, secret, preview, export, import, solve.
- The mystery validator is checked by property-based tests against a simulated player on random object graphs and goals.
- At the final milestone: 111 unit tests (29 fast-check properties) and 4 browser suites with 109 checks, all passing.
- Files in the original prototype's version 1 format still open.

### What we learned
- Correctness properties written before the code made two schema changes safe.
- Property tests found an edge-of-image rounding bug in the first milestone.
- Scripted browser runs found bugs that code review missed.
- Keeping the approved design as a file in the repository made "don't redesign" a checkable rule.

### What's next (ideas, none built)
Light-direction-aware shadows, more than six objects per mystery, multi-room mysteries, optional sound, and a shared gallery. A gallery would need a backend, which LOCKBOX deliberately avoids today.

---

## 2. Features and technologies

### Features (as implemented in P2)
| Area | Features |
|---|---|
| Story Mode | 3 chapters, per-chapter entrance and object animations, rain on windows, combination lock, daybreak finale, saved progress, chapter picker |
| Ghost Lens | Mouse, touch and keyboard control, Hint button, reduced-motion support |
| Creator Studio | Ready-made template, blank and chapter templates, photo upload with EXIF removal, 12-object library, drag/resize/rotate/layer, contact shadow and brightness, plain-language settings, *Try the light*, *Play animation*, *Play preview*, undo/redo, four-step guide, phone bottom sheet |
| Game logic | Items and inventory, "opens only with" and "opens only after", hidden until revealed, lens-only objects, messages, three ways to win, impossible-mystery detection with named cycles |
| Files | `.lockbox` v1/v2/v3 with the image embedded, Export, Open File, Share where supported, IndexedDB draft save |

### Technologies
TypeScript, React 19, Vite 7, CSS (masks, `matrix3d` projection, keyframes), Canvas 2D, SVG, IndexedDB, localStorage, Web Share API, Vitest, fast-check, Puppeteer, GitHub Actions, GitHub Pages, Kiro (specs, steering, hooks), OpenAI image generation (artwork, before engineering), and the fonts Cormorant Garamond, Inter and IBM Plex Mono (SIL OFL 1.1).

**Devpost "Built with" tags:** typescript, react, vite, vitest, fast-check, puppeteer, github-actions, github-pages, kiro

---

## 3. Technical architecture

```
React (src/ui)  renders the approved markup once
      │
src/app       game.ts (landing, chapters, player, lock) · creator.ts (studio) · files.ts (photo, import, export)
      │        drive the DOM imperatively
src/engine    GhostLens · effects (rain, masks, glints) · props.ts (objects under the lens) · stages/ (one per chapter)
      │
src/domain    geometry · experience (schema v1–v3) · interactions · goal · lock · story · library · history   (pure, tested)
src/storage   localStorage (story progress) · IndexedDB (draft)
```

- **React renders once.** The prototype's tuned pointer tracking and animation timing are preserved by an imperative engine. Every rule lives in pure TypeScript.
- **Ghost Lens.** There are two stacked copies of the photo. The lit copy is masked by `radial-gradient(circle var(--radius) at var(--light-x) var(--light-y), …)`. Pointer events only update CSS variables, batched with `requestAnimationFrame`.
- **Coordinates.** Positions are stored as fractions of the image and mapped through one tested `fitImage` function (contain or cover), so objects stay attached at any screen size.
- **Placed objects.** Each object is drawn in both the dim layer and the lit layer, so it darkens and lights up like the photo. Lens-only objects exist only in the lit layer.
- **Validation.** `dependencies` → reachability fixpoint → named cycle, plus static checks (items no object gives, hidden objects nothing reveals) and goal reachability.
- **Files.** One JSON file with an embedded `data:image/(webp|jpeg|png)` image. Every field is validated as untrusted input. The writer always uses the lowest version that fits.
- **No backend.** There are no accounts and no server. Sharing works by file.
- **CI/CD.** GitHub Actions runs `npm test`, the build (with the Pages base path) and 4 browser suites on every PR, and deploys `main` to GitHub Pages.

Full detail: `docs/ARCHITECTURE.md`.

---

## 4. How Kiro was used (paste into the Kiro usage field)

Kiro (Kiro Web, Vibe mode) was the production software engineer for LOCKBOX. The concept, design direction and a playable HTML prototype came from the product owner and an AI-assisted design workflow. Kiro built everything after that. Its work is recorded in the repository and the pull request history.

**Who did what**
| Contributor | Role |
|---|---|
| Product owner | Concept, product decisions, design approval, manual testing, submission |
| AI-assisted design workflow (ChatGPT, OpenAI image generation) | Visual identity, story copy, `reference/LOCKBOX.html`, scene artwork and asset pack (before engineering) |
| **Kiro** | Feasibility analysis, asset verification, all code in `src/`, `e2e/` and `.github/`, all `.kiro/` specs, steering and hooks, documentation, pull requests |

The prototype and assets were committed on 2 Dec 2026 (`50c9566`). Kiro's first production commit is `5c4265a` on 3 Dec 2026. The only new artwork Kiro made is `public/assets/library/brass_key.svg`, a code-authored vector. Kiro also cropped and downscaled the supplied chest and notebook frames. It generated no images.

**Discovery and asset intake.** Before writing any code, Kiro wrote a feasibility report covering the Ghost Lens technique, normalised coordinates, the file format, persistence risks and a phased plan. It then checked all 95 asset-manifest entries against their SHA-256 hashes, found 0 mismatches, and matched every image embedded in the prototype to its production file by hash.

**Spec-driven development.** There are five specs in `.kiro/specs/`. Each has requirements (EARS-style acceptance criteria), a design with numbered correctness properties, and tasks:
| Spec | Milestone | Properties |
|---|---|---|
| `ghost-lens-engine` | P0 | P1–P5: coordinate round trip, resize invariance, hit-test symmetry, plane projection, story persistence |
| `experience-schema-io` | P0 | P6–P8: export/import identity, the parser only throws its own error type, safe file names |
| `creator-mode` | P0 | Photo downscaling |
| `creator-studio` | P1 | P9–P14: v2 round trip, lowest version written, validator soundness and completeness, undo/redo, prop fuzzing |
| `final-polish` | P2 | P15–P17: goal soundness and completeness, v2/v3 round trip |

The tasks for real-device testing and product-owner visual review are honestly left unchecked.

**Steering.** `.kiro/steering/` holds five files:
- `product`: scope and non-goals
- `tech`: stack and commands
- `conventions`: React renders once, normalised coordinates, existing artwork only, every edit is undoable, never rebuild rows the user may be clicking
- `design-system`: loaded for style and UI files
- `testing`: properties and suites

Some rules were added right after the bug they prevent.

**Hooks.** `.kiro/hooks/` holds five hooks:
- run domain tests on save
- check the object library when it changes
- block ending a turn while TypeScript has errors
- design-fidelity reminder
- browser-suite reminder after engine edits

These are checked-in configuration. In this Kiro Web workflow the same checks were also run explicitly at every milestone. We do not claim the hooks fired automatically.

**Property-based testing.** There are 29 fast-check properties. The key ones:
- coordinate round trips at any screen size and fit mode
- `.lockbox` export/import identity across versions 1–3
- parser fuzzing with arbitrary JSON
- undo history

The most important one compares the mystery validator with a simulated player on random graphs of up to six objects with random goals, 500 runs each way. If the validator accepts a mystery, the player can always finish it. If the player can finish it and every lock has a reason, the validator accepts it.

**Real bugs found and fixed**
| Milestone | Bug | Found by | Fix |
|---|---|---|---|
| P0 | A hotspot exactly on the image edge failed to map back (floating-point error) | Property test | 1e-9 tolerance and clamp |
| P0 | Downscaling property failed on 1 px-high images | Shrunk counterexample | The property was wrong; it now allows rounding |
| P1 | The studio said "add a title" instead of naming the circular condition just created | Browser suite | Condition problems are reported first |
| P2 | The first click on the object list was lost after editing a field (list rebuilt mid-click) | Browser suite | Rows update in place; steering rule added |
| P2 | Goal parser rejected duplicate ids | Unit test | Deduplicate first |

**Engineering trade-offs**
- **Imperative engine under React.** Keeps the approved motion exactly; the cost is less idiomatic React.
- **Two-layer object rendering.** Lighting with no per-frame JavaScript; the cost is two DOM copies per object, at a limit of six objects.
- **Lowest file version.** Old builds keep working; v3 files show "not supported" in P0/P1 builds.
- **Fixpoint plus cycle naming instead of a solver.** Fast and gives clear messages; checked against a simulated player rather than proven.
- **No backend.** Privacy and no cost; the trade-off is no gallery or link sharing.

**Credits used:** ⚠️ MANUAL. Not recorded in the repository. Fill in from the Kiro dashboard: _____ of 4,000 promotional credits.

---

## 5. Development milestones and test results

| Milestone | PR | Status | Scope | Tests at end of milestone |
|---|---|---|---|---|
| P0: port and ship | #1 | Merged 3 Dec 2026 | Typed engine, 3 chapters, Creator Mode, `.lockbox` v1, CI, Pages | 52 unit tests; headless-Chromium smoke runs |
| P1: Creator Studio | #2 | Merged 3 Dec 2026, **currently live** | 12-object library, v2 props, conditions, inventory, undo, templates, guide | 89 unit tests; 3 browser suites, 66 checks |
| P2: final polish | #3 | **Open** | Three ways to win (v3), numberless objects, shadows and brightness, ready-made template, canvas-first and mobile layout | 111 unit tests; 4 browser suites, 109 checks |
| Submission docs | #4 | **Open** | `docs/submission/` and this file | Docs only |

**Latest verified run** (branch `docs/submission` on top of `0405517`, run in the Kiro sandbox on 3 Dec 2026):
| Command | Result |
|---|---|
| `npm test` | 9 files, **111 tests passed** |
| `npm run build` | Type check and build pass. JS 342.94 kB (106.56 kB gzip), CSS 58.63 kB (14.63 kB gzip) |
| `npm run e2e` | 4 suites (`story`, `template`, `creator-studio`, `mobile`), **109 checks passed**, no console errors or failed requests |
| CI on PR #3 and PR #4 | Success |

During P2, the browser suites also passed with the app served under `/Lockbox/` (the Pages path).

**Not measured or not verified:** real iOS/Android devices, Safari, Firefox, the system share sheet, screen-reader use beyond accessible names and focus order, performance on low-end phones, and user feedback. No performance metrics were measured. No user testing took place.

---

## 6. Demo video (about 115 seconds)

### Recording instructions
1. Record **after** the P2 deployment is live, and use the live URL. If it is not live, record from `npm run build && npm run preview` and do not call it "live".
2. Clear site data first, so the story starts at Chapter 1 and the studio opens on the ready-made template.
3. Use a 1440×900 window (or 1920×1080), 100% zoom, a dark desktop, no extensions or bookmarks bar.
4. Prepare a second, cleared browser profile for the import step.
5. Prepare a tab with the GitHub repo on `.kiro/specs/final-polish/requirements.md`, and a terminal showing a **real** `npm test` and `npm run e2e` run.
6. Move the cursor slowly; the light is the star.
7. Narration only. LOCKBOX has no sound, so do not add effects that suggest it does.
8. Add captions from the narration column. Upload as public or unlisted, and check it plays while logged out. Keep it under 3:00.

### Script
| Time | On screen | Narration |
|---|---|---|
| 0:00–0:08 | Landing page. Sweep the light across the chest. | "This is LOCKBOX. Every secret deserves a story." |
| 0:08–0:28 | **Play Story**. The lid opens. Light and click the clock, the notebook and the photograph. | "In Story Mode you search a dark room with the Ghost Lens. Objects come alive in the light, and each one gives a number." |
| 0:28–0:36 | **Open the lock**, type 7-3-1. The letter appears. | "The numbers open the lock, and the lock opens Mira's next letter." |
| 0:36–0:46 | Home, then **Create Mystery**. The studio opens on *A Gift in the Archive*. | "Creator Studio opens on a ready-made mystery, so anyone can start in seconds." |
| 0:46–0:56 | **Edit the secret** and type a short message. | "Write your secret. It hides inside the locked chest." |
| 0:56–1:10 | Select the chest: *Opens only with: Brass key*. Point at the dashed link. On the key, set *Opens only after* to the chest, show the *Circular condition* message, then **Undo**. | "Objects connect without code. The key opens the chest, and the studio tells you when a mystery can't be finished." |
| 1:10–1:30 | **Play preview**. Read the notebook, light the drawer, collect the key, open the chest, and the letter appears. | "Preview is the real game: read the clue, find the hidden key in the light, open the chest." |
| 1:30–1:40 | **Export**. In the second profile, **Open File** and import it. | "Export makes one file with the photo inside. Anyone can open it, with no account." |
| 1:40–1:52 | Repo: `.kiro/specs`, `.kiro/steering`, then the terminal showing `111 passed` and `all suites passed`. | "LOCKBOX was engineered with Kiro: specs, steering, property-based tests and browser tests on every pull request." |
| 1:52–1:55 | Landing page. | "LOCKBOX." |

---

## 7. Screenshots and thumbnail

**Thumbnail concept:** the landing page with the Ghost Lens resting on the chest's brass keyhole. The title *Every secret deserves a story.* is visible on the left and the rest of the room falls into darkness. Crop to 3:2. Take it in a real browser, not headless.

**Gallery, in order.** Take each shot in a real browser at 1440×900 or the phone size shown. Existing headless captures in `docs/screenshots/` can serve as backups.
1. Story Mode, *The Forgotten Room*: the beam on an object, evidence partly found.
2. Ghost Lens close-up: the beam half over a revealed object, with the reticle.
3. Story finale: daybreak over the observatory with Mira's final entry.
4. Creator Studio overview: four-step guide, object tray, canvas with links, inspector (`creator-studio.webp`).
5. Object dependencies: the chest selected, "Opens only with: Brass key", the dashed link from the key.
6. *Try the light* in the editor: the beam revealing the lens-only key (`creator-test-light.webp`).
7. Custom mystery playback: objects with shadows, the inventory showing "Brass key" (`player-props.webp`).
8. Mystery solved: the final letter with no lock.
9. Phone: canvas first, then the bottom sheet open (`creator-studio-phone.webp`, `creator-studio-phone-sheet.webp`).
10. Kiro artifacts: `.kiro/` in the repo next to a terminal with real passing tests.

Do not mock up screens. Do not show the share sheet unless you captured it on a real device.

---

## 8. Mandatory submission checklist

### Must do
- [ ] Merge **PR #3** into `main`.
- [ ] Retarget **PR #4** to `main` and merge it (it contains `docs/submission/` and this file).
- [ ] Wait for the GitHub Pages deploy of the new `main` commit to succeed.
- [ ] ⚠️ MANUAL: open https://nandomaul.github.io/Lockbox/ on desktop and phone. Confirm the studio opens on *A Gift in the Archive*, and play it to the final letter.
- [ ] Record and upload the demo video (section 6). Keep it under 3 minutes and make sure it plays publicly.
- [ ] Fill in the Devpost form:
  - name and tagline
  - description (section 1)
  - Kiro usage (section 4)
  - category **Costume Contest**
  - built-with tags
  - repository URL, live demo URL and video URL
  - thumbnail and gallery (section 7)
- [ ] Keep the disclosure of AI-generated artwork and the AI-assisted prototype. It is already in sections 1 and 4, `NOTICE.md` and `docs/asset-pack/ASSET-LICENSES.md`.
- [ ] ⚠️ MANUAL: re-read https://kiroween.devpost.com/rules. The sandbox got HTTP 403 and could not read it. Confirm:
  - the project was created during the submission period (30 Oct – 4 Dec 2026; this repository starts 2 Dec 2026)
  - the Kiro usage requirements
  - a public repository with an open-source licence
  - `.kiro/` at the repository root
  - disclosure of pre-existing and third-party work
  - video length and visibility
  - the Costume Contest criteria
  - your own eligibility (no claim is made here)
- [ ] Submit before **4 Dec 2026, 2:00 pm PT**.

### Strongly recommended
- [ ] Fix the licence detection: move the paragraph below the MIT text in `LICENSE` into `NOTICE.md`, then confirm GitHub shows "MIT".
- [ ] ⚠️ MANUAL quick device checks on iPhone Safari and Android Chrome: Ghost Lens drag, Chapter 1, the studio bottom sheet, dragging an object, a camera photo upload (orientation), Export, Share, and opening the file on another device.
- [ ] ⚠️ MANUAL: one pass in desktop Safari or Firefox.
- [ ] ⚠️ MANUAL: enter the Kiro credits used (section 4).

---

## 9. Known limitations
- Not yet tested on real iOS/Android devices, Safari or Firefox. The Share button was never exercised, because headless Chromium cannot share files and the button is hidden there.
- `.lockbox` files store answers and messages in plain text. The lock is a game mechanic, not security.
- Version 3 files (new goals or numberless objects) do not open in P0 or P1 builds; those show "not supported".
- At most six objects per mystery. A single scene only. No sound.
- Contact shadows are a soft ellipse and do not follow the photo's light direction.
- Drafts are stored in this browser's IndexedDB. Clearing site data removes them, so Export is the backup.
- Dragging from the library needs a mouse. On touch devices, tap a tile to add the object, then drag it on the canvas.
- Until PR #3 is merged and deployed, the live site is the P1 build.

---

## 10. Optional bonus content
These are not required for a valid submission. ⚠️ MANUAL: check each bonus prize's own rules, required hashtags, handles and deadlines on Devpost.

### Social media post
> I built LOCKBOX for #Kiroween: sweep a ghostly light across a dark photo, find what's hidden, open the lock. Then turn your own photo into a mystery and share it as one file, no account needed. 🔦🗝️
>
> Engineered with @kirodotdev: spec-driven milestones, property-based tests that check the puzzle validator against a simulated player, and browser tests on every PR.
>
> Play: https://nandomaul.github.io/Lockbox/
> Code: https://github.com/nandomaul/Lockbox

### Blog article
**Building LOCKBOX with Kiro: a flashlight, a lock, and a validator that plays the game**

LOCKBOX is a browser game about searching a dark photograph with a beam of light. It also has a no-code studio for turning your own photo into a mystery and sending it as a single file. I built it solo for Kiroween 2026. An AI-assisted design process produced the look, the story and a playable HTML prototype. Kiro did the production engineering. This post is about the engineering.

**Start by trusting nothing.** The design phase ended with a 1.9 MB HTML prototype and a 16 MB asset pack whose manifest listed SHA-256 hashes for 95 files. Kiro hashed every file (0 mismatches) and matched each image embedded in the prototype to its production file by hash. That turned "use the approved artwork" from an assumption into a checked fact.

**Don't rewrite what's approved.** The prototype's chest lid is a `matrix3d` projection of a photographed plane eased with smoothstep, and its rain is a 24-frame canvas loop clipped to the window panes. Re-expressing that as React state was the most likely way to lose the approved feel. So React renders the markup once and a typed engine drives it. Everything that is a *rule* moved into pure TypeScript with tests: where a point lands in an image, whether a file is valid, whether an object can be opened, what the combination is.

**The Ghost Lens is two images and a CSS variable.** A dimmed copy of the photo sits under a lit copy masked by `radial-gradient(circle var(--radius) at var(--light-x) var(--light-y), …)`. Pointer events only update the variables. Positions are fractions of the image, mapped through one `fitImage` function. A fast-check property asserts that every point round-trips at any screen size. It failed on the first run: a hotspot exactly on the image edge mapped to 1.0000000000002 and was rejected. A 1e-9 tolerance fixed it.

**Objects that light up like the photo.** In the Creator Studio, objects you drop onto a photo must respect the darkness. Each object is drawn twice: once after the dim photo, and once after the lit photo inside the same beam mask. So it darkens and glows exactly like the scene, with no per-frame JavaScript. A key marked "only visible in the light" exists only in the lit layer, which is how things hide in the dark. In P1 objects still looked pasted on. P2 added a contact shadow at each object's recorded contact line and a brightness control. The chest's 12 animation frames were cropped to their alpha bounds and downscaled from about 4.8 MB to 290 KB.

**A validator that plays the game.** Creators can build impossible mysteries, such as a key that waits for the chest it opens. The validator lists what each object waits on: its "after" object, every object that gives its required item, and every object that reveals it if it is hidden. It then runs a reachability fixpoint and names any loop among the blocked objects. That is a heuristic, so fast-check checks it against an oracle. Random graphs of up to six objects with random goals are compared with a tiny simulated player that inspects anything available. In one direction, if the validator accepts a mystery, the player always reaches the goal. In the other, if the player can finish and every lock has a reason, the validator accepts it. Those two properties made it safe to change the rules twice.

**A file format that grows without breaking.** A mystery is one JSON file with the photo embedded. Version 1 has hotspots, version 2 adds placed objects, and version 3 adds goals and objects without numbers. The writer always uses the lowest version that fits, so simple mysteries remain readable by older builds, and a property test enforces it.

**Browser tests find what code review won't.** The user journey runs as a scripted browser test in CI on every pull request: upload, place, connect, preview, export, import, solve. It caught two real bugs:
- The studio said "add a title" instead of naming the circular condition the creator had just made.
- After editing a field, the next click on the object list did nothing, because the list was rebuilt between the mouse press and release. Rows now update in place, and a steering rule keeps it that way.

**Numbers, as measured.** At the final milestone: 111 unit tests (29 properties) and 4 browser suites with 109 checks, all passing. Real-device testing is still on my list.

**What I'd keep.** Keep the approved design as a file in the repository. Put every rule in a pure module and give it a property. Script the user's journey in a real browser early.

Play it at https://nandomaul.github.io/Lockbox/. The code is at https://github.com/nandomaul/Lockbox.
