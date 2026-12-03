# Demo video script (target 2:45, hard limit 2:50)

Record at 1440×900 (or 1920×1080 scaled to 1440×900), dark desktop, browser at 100% zoom, no extensions visible. Use the deployed P2 build. Before recording, clear site data so the studio opens on the ready-made template and the story starts at Chapter 1. Keep the cursor slow. The Ghost Lens is the hero of the video.

Prepare in advance:
- A second browser profile, or a cleared one, for the import step.
- A short, personal secret to type, for example *"Your present is behind the third book on the top shelf."*
- VS Code or the GitHub file view open on `.kiro/specs/final-polish/requirements.md` and `.kiro/steering/`.
- A terminal with `npm test` and `npm run e2e` already run, with the output visible. Do not fake output: show a real run or a recording of one.

| Time | Screen and action | Narration (English) |
| --- | --- | --- |
| 0:00–0:10 | Landing page. Move the cursor slowly so the light sweeps across the chest on the desk. | "This is LOCKBOX. Every secret deserves a story." |
| 0:10–0:22 | Click **Play Story**. The chest lid opens and the scene pushes into The Forgotten Room. | "In Story Mode you follow Mira, an archivist who disappeared and left letters behind. Your only tool is the Ghost Lens." |
| 0:22–0:42 | Sweep the light across the room. Click the clock (the hands run backward), the notebook (it opens) and the photograph (it turns to colour). The evidence fills: 7, 3, 1. | "Objects respond to the light. Each one gives a number. A mouse, a finger or the arrow keys all work, and reduced-motion settings are respected." |
| 0:42–0:52 | **Open the lock**. Type 7-3-1 and Unlock. The letter appears. | "The numbers open the lock, and the lock opens the next letter. There are three chapters, ending at daybreak." |
| 0:52–1:02 | Go home and click **Create Mystery**. The studio opens on *A Gift in the Archive* with the four-step guide. | "Then you make your own. Creator Studio opens on a ready-made mystery, so you can play something in seconds." |
| 1:02–1:15 | Click **Edit the secret** and type the secret into the chest. Open **Title, ending & final letter** and change the final letter. | "Step two: write your secret. It lives inside the locked chest." |
| 1:15–1:35 | Click the brass key in the object list. Point at **How the player finds it**: hidden until the notebook reveals it, visible only in the light. Click the chest: *Opens only with: Brass key*, *Opening this object solves the mystery*. Point at the dashed links on the canvas. | "Objects connect without code. The notebook reveals a key that only shows under the light. The key opens the chest, and opening the chest wins. The studio draws these links and checks them." |
| 1:35–1:45 | On the key, set **Opens only after** to the chest. Show the red message *Circular condition: … → …* and the disabled Play preview. Press **Undo**. | "If a mystery can't be finished, it tells you exactly why, and everything can be undone." |
| 1:45–1:52 | Drag a **Lockbox chest** from the tray, resize it with the corner handle, then press **Undo**. Optional: **Play animation**. | "Drag in real objects from the library, resize them, turn them, and test their animation." |
| 1:52–2:15 | **Play preview**. Click the chest: *Find Brass key*. Click the notebook: its message opens. Sweep the light to the drawer: the key appears. Collect it: it moves to the inventory. Open the chest: the lid animates and the final letter appears. | "Preview is the real game. The chest refuses, the notebook points to the drawer, the light finds the key, and the chest opens on your letter." |
| 2:15–2:28 | **Back to editor**, then **Export**, and show the `.lockbox` file. In the cleared profile, use the home page **Open File** to import it. Show the mystery title. Two clicks are enough to show it plays. | "Export makes one file with the photo inside. Anyone can open it from the home page, with no account and no server." |
| 2:28–2:45 | Cut to the repository: `.kiro/specs/final-polish/requirements.md`, then `.kiro/steering/`, then the terminal showing `111 passed` and `all suites passed`. | "LOCKBOX was engineered with Kiro: specs with correctness properties for each milestone, steering rules, property-based tests that check the validator against a simulated player, and browser tests that run the whole journey on every pull request." |
| 2:45–2:50 | Back to the landing page, light resting on the chest. | "LOCKBOX. Every secret deserves a story." |

## Recording notes
- **Pace.** The narration is about 257 words, which suits a calm 2:45. If you run long, shorten the 1:45–1:52 segment first.
- **Honesty checks.** Show only what the deployed build does. If P2 is not deployed yet, record from a local `npm run build && npm run preview`, and do not call it "live" in the video.
- **Accessibility.** Optionally show the keyboard for two seconds in Story Mode (arrow keys move the light, Enter collects).
- **Audio.** Narration only. LOCKBOX has no sound, so do not add effects that imply it does.
- **Captions.** Burn in captions, or upload an SRT built from the narration column.
