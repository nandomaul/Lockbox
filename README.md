# LOCKBOX

**Every secret deserves a story.**

LOCKBOX turns a photograph into a short mystery. Players sweep the **Ghost Lens**, a light that reveals objects hidden in a darkened scene. Each object holds one digit, and the digits open a combination lock with a personal letter inside.

Built for **Kiroween 2026** (Costume Contest).

- Live demo: GitHub Pages (published from `main` by `.github/workflows/deploy.yml`)
- Licence: MIT for code. See [NOTICE.md](NOTICE.md) for fonts and artwork.

## What works today
- **Story mode.** There are three chapters of Mira's story: *The Forgotten Room*, *The Lost Archive* and *The Last Hour*. Each has its own entrance, object animations, rain on the windows and a daybreak finale. Progress is saved in the browser and resumes where you left off.
- **Ghost Lens.** You can steer the light with a mouse, touch or the arrow keys. A Hint button guides the light to the next clue.
- **Combination lock.** There is one dial per clue. You can type, paste, use the arrow keys or the dial buttons.
- **Ready in a minute.** The studio opens on a ready-made mystery, *A Gift in the Archive*. A notebook points to a key hidden in an open drawer, and the key opens a chest that holds your secret. A four-step guide takes you from writing the secret to playing it and sharing the file.
- **Creator Studio.** A no-code builder for your own mystery:
  - upload a photo (orientation fixed, resized to 1920 px, metadata removed), or start from a template: blank or any of the three chapters
  - drag objects from the library onto the photo: lockbox chest, green notebook, brass key, letter, archive document, wall clock, observatory clock, magnifier, telescope, framed photograph, floor plan, star chart
  - move, resize, rotate and layer them by mouse, touch or keyboard
  - pick each object's animation (its own animation, such as the chest lid opening, or a generic motion)
  - give each object a job: hold a number, give an item, reveal or unlock another object, show a message, or solve the mystery
  - choose how the player wins: open a combination lock, find the objects, or open a final object
  - connect objects without code: an object gives an item, another unlocks with it, waits for another object, starts hidden until revealed, or shows only under the Ghost Lens
  - make objects sit in the photo with a soft contact shadow and a brightness control, and test any object's animation with **Play animation**
  - see the links on the canvas, get a plain-language summary per object, and get a clear message when a mystery cannot be finished (circular conditions, missing items, objects nothing reveals)
  - test the Ghost Lens on the canvas, preview the real game, undo and redo every change, save a draft and export a `.lockbox` file
  - follow the four-step guide; on phones, settings open in a bottom sheet below the scene
- **Inventory.** Items the player collects (such as the brass key) are listed under the evidence, and collected objects leave the scene.
- **Open File.** Anyone can open a `.lockbox` file from the home screen. Files exported by the original HTML prototype also work.
- **Accessibility.** The app supports keyboard play, accessible labels and `prefers-reduced-motion`. It has no horizontal scrolling at phone width.

## Not included
There are no accounts, cloud sharing, multiplayer, multi-room mysteries or audio. A mystery holds up to six objects. A `.lockbox` file stores its answers in plain text, so the lock is a game mechanic, not a way to keep secrets safe.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit and property-based tests
npm run build    # type check and production build in dist/
npm run e2e      # browser suites against dist/ (set CHROME_PATH to Chrome or Chromium)
```
Requires Node.js 20 or newer.

## Project structure
```
src/
  domain/    pure game rules: geometry, .lockbox schema, interactions, lock, story (tested)
  engine/    reusable engine: GhostLens, effects, one stage per chapter
  app/       screen controllers: game (landing, player, lock), creator, files
  content/   chapter data and asset URLs
  storage/   localStorage progress, IndexedDB drafts
  ui/        React markup for each screen
e2e/         browser suites: three chapters, Creator Studio acceptance, phone layout
  styles/    approved stylesheet
public/assets/     production artwork and fonts
reference/         approved HTML prototype (design source)
docs/              architecture, Kiro usage, asset pack documentation
.kiro/             specs, steering and hooks used to build the project
```
Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together.

## Screenshots
| Creator Studio | Try the light | Player |
| --- | --- | --- |
| ![Creator Studio](docs/screenshots/creator-studio.webp) | ![Try the light](docs/screenshots/creator-test-light.webp) | ![Player](docs/screenshots/player-props.webp) |

| Phone | Phone, settings sheet |
| --- | --- |
| ![Phone](docs/screenshots/creator-studio-phone.webp) | ![Settings sheet](docs/screenshots/creator-studio-phone-sheet.webp) |

The P1 versions are in `docs/screenshots/before-p2/` for comparison.

## `.lockbox` file format
```json
{
  "version": 1,
  "title": "Grandma's Garden",
  "opening": "Find the three numbers.",
  "reward": "Happy birthday! Look under the blue pot.",
  "image": "data:image/webp;base64,…",
  "clues": [
    {
      "id": "pot", "x": 0.42, "y": 0.61,
      "title": "The blue pot", "text": "Count the petals.", "digit": "4",
      "interaction": { "type": "reveal", "animation": "auto", "initialState": "ready",
                       "after": "", "requiredItem": "", "rewardItem": "", "trigger": "" }
    }
  ]
}
```
Positions are fractions of the image width and height, so hotspots stay attached at any screen size. The lock combination is the clue digits in order.

**Version 2** adds an optional `prop` to a clue when it uses a library object, and the `"asset"` animation:
```json
"prop": { "asset": "lockbox", "scale": 0.3, "rotation": 0, "layer": 0, "visibility": "always" }
```
`scale` is the object's width as a fraction of the photo width. `visibility: "lens"` hides the object until the Ghost Lens passes over it. Mysteries without library objects are still written as version 1, and every version 1 file still opens. An object may also set `"shadow": true` and `"brightness": 0.85`.

**Version 3** adds a way to win and objects without a number (`"digit": ""`):
```json
"goal": { "mode": "unlock", "target": "gift-chest" }
"goal": { "mode": "discover", "required": [] }
```
Without `goal`, the player opens a combination lock built from the numbered objects. LOCKBOX always writes the lowest version that holds the mystery.

## Built with Kiro
[docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) explains how specs, steering, hooks and property-based tests were used.
