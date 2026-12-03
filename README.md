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
- **Creator Mode.** You can:
  - upload a photo (orientation fixed, resized to 1920 px, metadata removed)
  - place up to six hotspots and write each clue with its digit
  - set conditions between objects (locked until, hidden until revealed, required items)
  - write the final letter, preview it, save a draft and export a `.lockbox` file
- **Open File.** Anyone can open a `.lockbox` file from the home screen. Files exported by the original HTML prototype also work.
- **Accessibility.** The app supports keyboard play, accessible labels and `prefers-reduced-motion`. It has no horizontal scrolling at phone width.

## Not included
There are no accounts, cloud sharing, multi-room mysteries or audio. A `.lockbox` file stores its answers in plain text, so the lock is a game mechanic, not a way to keep secrets safe.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit and property-based tests
npm run build    # type check and production build in dist/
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
  styles/    approved stylesheet
public/assets/     production artwork and fonts
reference/         approved HTML prototype (design source)
docs/              architecture, Kiro usage, asset pack documentation
.kiro/             specs, steering and hooks used to build the project
```
Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together.

## `.lockbox` file format (version 1)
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

## Built with Kiro
[docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) explains how specs, steering, hooks and property-based tests were used.
