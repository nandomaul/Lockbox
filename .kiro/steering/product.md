---
inclusion: always
---
# LOCKBOX product

LOCKBOX turns a photograph into a short mystery. A player sweeps a light (the Ghost Lens) across a darkened scene, collects one digit from each object and opens a combination lock to read a final letter.

## Two ways to play
- **Story**: three authored chapters about Mira (The Forgotten Room, The Lost Archive, The Last Hour) with bespoke animations and a daybreak finale.
- **Creator Mode**: upload a photo, place up to six hotspots, write clues and a final letter, preview, save a draft and export a portable `.lockbox` file that anyone can open on the home screen.

## Source of truth
- `reference/LOCKBOX.html` is the approved art, motion and gameplay reference. Match it. Do not redesign screens, copy, timing or layout without the product owner's approval.
- `docs/asset-pack/` holds the asset manifest, animation spec, audit and licence record.

## Scope rules
- No backend, accounts, analytics, paid APIs or AI chat features.
- Keep `.lockbox` schema version 1 compatible with files exported by the prototype.
- Desktop and mobile browsers, keyboard and touch, and `prefers-reduced-motion` must all keep working.
- Clearly separate working features from planned ones in every document.
