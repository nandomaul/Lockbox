# LOCKBOX — Devpost submission

**Category:** Costume Contest
**Tagline:** Every secret deserves a story.
**One-line pitch:** Sweep a ghostly light across a dark photograph, find what is hidden, and open the lock. Then turn your own photo into a mystery for someone else.

> Before submitting, check every claim here against the deployed build. The live site is built from `main`. Until PR #3 (P2) and the docs PR are merged and deployed, the live site is the P1 build, which does not have the ready-made template, the three ways to win, or the bottom sheet described below.

---

## Inspiration
Treasure hunts, escape rooms and "find the hidden object" games all share the same feeling: a room that looks ordinary until you look closely. We wanted to bottle that feeling and make it personal. The question was simple: what if any photograph could hide a secret, and the only way to find it was to search the dark with a light?

Kiroween's Costume Contest asked for a hauntingly polished interface. A dark room, a moving beam and a brass lock felt like the right costume for a product that is, underneath, a small no-code game engine.

## What it does
LOCKBOX has two halves.

**Story Mode.** Three chapters follow Mira, an archivist who disappeared and left a trail of letters: *The Forgotten Room*, *The Lost Archive* and *The Last Hour*.
- The player moves the **Ghost Lens**, a beam of light, across a darkened photograph with a mouse, a finger or the arrow keys.
- Hidden objects appear in the light. Inspecting them plays their animation: a chest lid lifts, a notebook opens, clock hands run backward, a drawer tab rises, a route draws itself across a floor plan, a star chart lights up.
- Each object gives a digit. The digits open a combination lock, and the lock opens the next letter.
- The final chapter ends at daybreak. Progress is saved in the browser.

**Creator Studio.** Anyone can build their own mystery without code.
- **Start ready-made.** The studio opens on *A Gift in the Archive*: a notebook points to a brass key hidden in an open drawer, and the key opens a chest that holds your secret. A four-step guide covers writing the secret, playing it and sharing it.
- **Use your own photo.** Uploads are rotated to the camera's orientation, resized to 1920 px and stripped of EXIF/GPS metadata before anything is stored.
- **Place real objects.** Drag from a library of 12 objects made from the project's production artwork: chest, notebook, brass key, letter, archive document, wall clock, observatory clock, magnifier, telescope, framed photograph, floor plan, star chart. Move, resize, rotate and layer them by mouse, touch or keyboard. A soft contact shadow and a brightness control help them sit in the photo.
- **Give each object a job.** It can hold a number, give an item, reveal another object, open only with an item or after another object, show a message, or solve the mystery. Some objects can be visible only inside the Ghost Lens beam.
- **Choose how the player wins.** Open a combination lock, find the objects, or open a final object.
- **Get told when it can't work.** The studio draws the links between objects on the canvas and describes each object in plain words. It blocks preview and export when a mystery cannot be finished, naming the problem: a circular condition, an item no object gives, a hidden object nothing reveals, or an unreachable final object.
- **Test before sharing.** *Try the light* darkens the canvas so you see what the player sees. *Play animation* plays the selected object's animation. *Play preview* runs the real game. Every edit can be undone.
- **Share it.** Export a single `.lockbox` file with the photo embedded. Anyone can open it from the LOCKBOX home screen, with no account or server. On phones that support file sharing, a Share button opens the system share sheet.

On phones the studio puts the scene first and opens settings in a bottom sheet.

## How we built it
LOCKBOX was built by one product owner working with AI tools that had separate roles.

1. **Design prototype and artwork (AI-assisted, before engineering).** The visual identity, the three story chapters and a playable single-file HTML prototype were produced in an AI-assisted design workflow. The scene photographs and derived cutouts were created with OpenAI image generation and prepared into an asset pack with a manifest of sizes, pivots, timings and SHA-256 hashes. `docs/asset-pack/ASSET-LICENSES.md` records this. The prototype was committed on 2 December 2026 and is kept unchanged in `reference/LOCKBOX.html` as the design source.
2. **Production engineering with Kiro.** Kiro was the software engineer for everything after that:
   - verifying the asset pack against its manifest
   - porting the prototype to Vite + React + TypeScript
   - building the reusable engine and the Creator Studio
   - designing the `.lockbox` file format and its validator
   - writing the unit, property-based and browser tests
   - setting up CI and GitHub Pages deployment
   - writing the documentation

   Work was split into three milestones (P0, P1, P2). Each had a Kiro spec with requirements, a design with correctness properties, and tasks. `docs/submission/KIRO-DEVELOPMENT-STORY.md` has the full account.

**Architecture in one paragraph.** React renders the approved markup once, and a small imperative engine drives it. This preserves the prototype's tuned pointer tracking and animation timing. The Ghost Lens is two stacked copies of the photo, and the lit copy is masked by a radial gradient that follows CSS variables. Every position is a fraction of the image, mapped through one `fitImage` function, so hotspots stay attached at any screen size. Placed objects are drawn twice, in the dim layer and in the lit layer, so they darken and light up exactly like the photograph. All game rules live in pure TypeScript modules with tests: geometry, file validation, conditions, goals, lock, story progress and undo history. There is no backend. Story progress is in `localStorage`, drafts are in IndexedDB, and mysteries travel as files.

## Challenges we ran into
- **Keeping the approved look while changing the code underneath.** Rewriting the prototype's animations as React state would have risked drifting from the approved motion. Instead, the stylesheet and markup were extracted programmatically, and the engine kept the prototype's imperative structure behind typed modules.
- **Making placed objects look like they belong.** P1 screenshots showed objects that looked pasted on. P2 added contact shadows derived from each object's contact line, per-object brightness, and a template whose objects were positioned by reviewing browser screenshots.
- **Telling creators exactly why a mystery is broken.** "Unreachable" is not useful. The validator follows dependencies (an `after` object, every object that gives a required item, every object that reveals a hidden one), finds the blocked objects and names the loop, for example: *Circular condition: "The old chest" → "Brass key" → "The old chest".*
- **Growing the file format without breaking old files.** The format went from version 1 (hotspots) to 2 (placed objects) to 3 (goals and objects without numbers). LOCKBOX always writes the lowest version that holds a mystery, so simple mysteries remain readable by older builds.
- **Bugs that only a real browser shows.** One example: after typing in a field, the next click on the object list did nothing. The field's blur rebuilt the list between the mouse press and release. The browser suite caught it, and the list now updates rows in place.

## Accomplishments that we're proud of
- **Ghost Lens works the same everywhere.** Mouse, touch and keyboard all drive it, and it respects `prefers-reduced-motion`.
- **A fully no-code creator journey.** The acceptance scenario runs in CI on every pull request: upload a photo, place an animated chest, hide a key, connect them, write a secret, preview, export, import and finish.
- **A validator checked against a simulated player.** Property-based tests generate random object graphs and random goals and compare the validator with a player who inspects everything available. The validator never accepts a mystery that player cannot finish, and it accepts every finishable one whose locked objects have a reason.
- **Tests on every pull request.** Recorded at the end of P2: 111 unit tests in 9 files (29 fast-check properties) and 4 browser suites with 109 checks. The browser suites run against the production build both at `/` and under the GitHub Pages path.
- **Compatible files.** Version 1 files in the format the original HTML prototype exported still open. This is covered by unit tests and a browser check.

## What we learned
- **Specs pay off when the requirements will grow.** Writing correctness properties first made the schema changes in P1 and P2 safe. The tests said exactly what each new version could and could not change.
- **Property tests find edge cases.** A hotspot placed exactly on the image edge could fail to map back because of floating-point error. A property test found it in P0.
- **The browser suite is the honest reviewer.** Both the lost-click bug and the confusing problem order in the studio were found by scripted browser runs, not by reading code.
- **Keep the approved design as a reference file.** Having `reference/LOCKBOX.html` in the repository made "do not redesign" a checkable rule.

## What's next
These are ideas, not commitments, and none is built:
- light-direction-aware shadows
- more than six objects per mystery
- multi-room mysteries
- optional sound
- a hosted gallery of shared mysteries (this would need a backend, which LOCKBOX deliberately avoids today)

## Built with
TypeScript, React 19, Vite 7, CSS (masks, `matrix3d` projection, keyframe animation), Canvas 2D (rain), SVG, IndexedDB, localStorage, Web Share API, Vitest, fast-check, Puppeteer (browser suites), GitHub Actions, GitHub Pages, Kiro (specs, steering, hooks), OpenAI image generation (artwork, pre-engineering), and the fonts Cormorant Garamond, Inter and IBM Plex Mono (SIL OFL 1.1).

## Links (fill in before submitting)
- Live demo: https://nandomaul.github.io/Lockbox/ (verify it serves the merged P2 build)
- Repository: https://github.com/nandomaul/Lockbox
- Demo video: _add YouTube or Vimeo URL_
- Blog post: _add URL if published_
