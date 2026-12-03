---
inclusion: always
---
# Tech stack and commands

- Vite 7, React 19, TypeScript (strict), plain CSS in `src/styles/lockbox.css`.
- Vitest with fast-check for unit and property-based tests.
- No runtime dependencies beyond React. Ask before adding one.
- Static hosting on GitHub Pages. `VITE_BASE` sets the base path (`/Lockbox/` in CI).

## Commands
- `npm install`
- `npm run dev` (local server)
- `npm test` (single run, never watch mode in automation)
- `npm run typecheck`
- `npm run build` (type check, then production build into `dist/`)
- `npm run e2e` (browser suites against `dist/`; needs `CHROME_PATH`, optional `CHROME_ARGS` and `E2E_BASE`)

## Layout
- `src/domain/`: pure, DOM-free logic (geometry, schema validation, interactions, lock, story progress, object library, undo history). Every rule here has tests.
- `src/engine/`: reusable game engine. `GhostLens`, effects (rain, masks, glints), `props.ts` (library objects under the lens) and one stage factory per chapter in `src/engine/stages/`.
- `src/app/`: screen controllers (`game.ts` for landing, player and lock; `creator.ts` for Creator Mode; `files.ts` for photo, import and export).
- `src/content/`: chapter data, templates, library thumbnails and asset URLs.
- `src/storage/`: localStorage story progress and IndexedDB drafts.
- `src/ui/`: React components that render the approved markup once.
- `public/assets/`: production assets served at runtime. `public/assets/library/` holds the studio's derived sprite frames and the authored brass key.
- `e2e/`: browser suites (`story`, `creator-studio`, `mobile`) and a screenshot script (`screens`).
