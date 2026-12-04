---
inclusion: always
---
# LOCKBOX product

LOCKBOX turns a photograph into a short mystery. A player sweeps a light (the Ghost Lens) across a darkened scene, collects one digit from each object and opens a combination lock to read a final letter.

## Two ways to play
- **Story**: three authored chapters about Mira (The Forgotten Room, The Lost Archive, The Last Hour) with bespoke animations and a daybreak finale.
- **Creator Studio**: a no-code builder. Upload a photo, drag objects from the library (chest, notebook, key, letter, clocks, telescope, pictures), arrange them, choose their animation, connect them with items and conditions, write clues and a final letter, test with the Ghost Lens, preview, undo/redo, save a draft and export a portable `.lockbox` file that anyone can open on the home screen.
- The three chapters double as editable templates that show what creators can build.
- The studio opens on the ready-made template "A Gift in the Archive" (notebook → hidden key → locked chest) with a four-step guide: template or photo, write the secret, play, share.
- Objects can hold a number, give an item, reveal or unlock another object, show a message, or solve the mystery. Three ways to win: combination lock (default and the chapters' rule), find the objects, open the final object.
- Use everyday words in the studio UI ("Opens only with", "Only visible in the Ghost Lens light"), not schema terms.

## Source of truth
- `reference/LOCKBOX.html` is the approved art, motion and gameplay reference. Match it. Do not redesign screens, copy, timing or layout without the product owner's approval.
- `docs/asset-pack/` holds the asset manifest, animation spec, audit and licence record.

## Scope rules
- No backend, accounts, payments, multiplayer, analytics, paid APIs, AI chat features or new story chapters.
- Keep `.lockbox` version 1 files (including prototype exports) importable. Write version 1 whenever a mystery has no library objects; version 2 only adds `prop` and the `"asset"` animation.
- Prefer one complete creator journey over more features: upload, place, connect, write, preview, export, import, solve.
- Desktop and mobile browsers, keyboard and touch, and `prefers-reduced-motion` must all keep working.
- Clearly separate working features from planned ones in every document.
