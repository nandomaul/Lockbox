# Notices and asset origin

## Code
Application source code is released under the MIT licence (see `LICENSE`).

The MIT licence covers the application source code only. It does not cover:
- Fonts in `public/assets/shared/fonts/` (Cormorant Garamond, Inter, IBM Plex Mono), which remain under the SIL Open Font License 1.1. See the OFL texts alongside the font files.
- Project artwork in `public/assets/` and `docs/asset-pack/`. See the sections below and `docs/asset-pack/ASSET-LICENSES.md` for origin and terms.

## Fonts
Cormorant Garamond, Inter and IBM Plex Mono are distributed under the SIL Open Font License 1.1. Their licence texts are in `public/assets/shared/fonts/`.

## Artwork and AI disclosure
The scene photographs and derived layers were created for this project with OpenAI image generation, then cut out, masked and composed for animation. Interface symbols, clock vectors, route overlays and masks were authored for the project. The full record, including the manifest licence ids, is in `docs/asset-pack/ASSET-LICENSES.md`.

## Creator Studio library
`public/assets/library/` contains two kinds of file:
- Chest and notebook frames cropped and downscaled from the supplied sprite masters (`docs/asset-pack/sprites/`). Same artwork, same origin and licence ID (`lockbox_project_artwork`).
- `brass_key.svg`, a vector key authored in code during development with Kiro for the Creator Studio, under the project vector licence (`lockbox_project_vectors`).

All other library objects use the production asset files unchanged.

## Pre-existing work
`reference/LOCKBOX.html` is the approved single-file design prototype created for this project on 2 December 2026, during the Kiroween 2026 submission period. The React/TypeScript application ports its markup, styles and behaviour. See `docs/KIRO_USAGE.md` for what was built in Kiro.
