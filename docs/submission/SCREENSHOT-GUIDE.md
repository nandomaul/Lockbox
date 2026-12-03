# Screenshot guide

Devpost gallery images work best at 3:2 or 16:9. Use 1440×900 or 1920×1080 for desktop shots, and 390×844 for phone shots, framed on a dark background. Use the deployed P2 build, or a local `npm run build && npm run preview`. Clear site data first so the studio opens on the ready-made template.

Reference captures from the automated screenshot script (`e2e/screens.e2e.mjs`, run with `npm run e2e -- screens`) are in `docs/screenshots/`. They are honest captures of the real UI, but they come from headless Chromium without GPU blur quality. Retake the hero shots in a real browser.

| # | Shot | How to get it | What it should show | Reference |
| --- | --- | --- | --- | --- |
| 1 | **Hero: landing with Ghost Lens** | Open the home page. Rest the cursor on the chest's keyhole. | The beam lighting the chest, the title *Every secret deserves a story.*, and the three actions | none (take fresh) |
| 2 | **Story Mode: The Forgotten Room** | Play Story. Collect the clock and the notebook, then hover near the photograph. | The open notebook, the beam on the frame, evidence 7 and 3 found | none (take fresh) |
| 3 | **Ghost Lens close-up** | In any chapter, park the beam half over an object. | The soft beam edge, the reticle, a revealed marker | none |
| 4 | **Story finale** | Finish Chapter 3. | Daybreak over the observatory and Mira's final entry | none |
| 5 | **Creator Studio overview** | Open Create Mystery. | The four-step guide, the object tray, the canvas with notebook, key and chest, links between them, and the inspector | `creator-studio.webp` |
| 6 | **Object dependencies** | Select the chest. Expand *How the player finds it*. | "Opens only with: Brass key", "Opening this object solves the mystery", and the dashed link from the key to the chest | crop of `creator-studio.webp` |
| 7 | **Validation message** | On the key, set *Opens only after* to the chest. | The *Circular condition* message and Play preview disabled. Undo afterwards. | none |
| 8 | **Try the light in the editor** | Press *Try the light* and hover near the drawer. | The darkened canvas, with the beam revealing the lens-only key | `creator-test-light.webp` |
| 9 | **Custom mystery playback** | Play preview. Read the notebook, collect the key, hover by the chest. | The objects in the scene with shadows, the inventory showing "Brass key", the beam on the chest | `player-props.webp` |
| 10 | **Mystery solved** | Open the chest in preview. | The final letter dialog with no lock | none |
| 11 | **Phone studio** | 390×844, or a real phone. | Canvas first, object tray, four-step guide | `creator-studio-phone.webp` |
| 12 | **Phone settings sheet** | Tap an object. | The bottom sheet at half height with the scene still visible | `creator-studio-phone-sheet.webp` |
| 13 | **Kiro artifacts** | Repository view of `.kiro/` with one spec open, plus terminal output of `npm test` and `npm run e2e`. | Specs, steering and hooks, and real passing output | none |

Before and after comparisons for P2 are in `docs/screenshots/before-p2/` (P1 build) next to the P2 files with the same names.

## Do not
- Do not mock up screens or composite UI that the app does not render.
- Do not show the share sheet unless you captured it on a real device.
- Do not crop out error states to imply features are complete.
