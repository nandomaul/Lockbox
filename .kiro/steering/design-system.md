---
inclusion: fileMatch
fileMatchPattern: "src/{styles,ui}/**"
---
# Design system

The approved visual language lives in `src/styles/lockbox.css`, extracted unchanged from `reference/LOCKBOX.html` (font data URLs were replaced with files under `public/assets/shared/fonts/`).

- Type: Cormorant Garamond (display, italic accents), Inter (UI), IBM Plex Mono (labels, codes). All SIL OFL 1.1.
- Palette: near-black green surfaces, brass accent (`button-brass`), warm parchment text. Chapter themes switch through `body.archive-edition` and `body.observatory-edition`.
- Icons: the inline SVG symbol library in `src/ui/IconLibrary.tsx` (`#icon-*`).
- Motion: timings come from `docs/asset-pack/ANIMATION-SPEC.md`. Every animation needs a settled reduced-motion state.

Rules
- Reuse existing classes before adding new ones. No new gradients, cards or borders without approval.
- Keep touch targets at least 44 px and keep visible focus styles.
