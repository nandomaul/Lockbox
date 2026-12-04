# Submission checklist

Deadline: **4 December 2026, 2:00 pm Pacific Time** (5 December 2026, 05:00 WIB), per the submission-period line on the official rules page.

Status key: ✅ verified in this repository, ⬜ to do, ⚠️ needs your final check.

## Code and deployment
- ✅ The repository https://github.com/nandomaul/Lockbox is public (GitHub API reported `private: false` on 3 Dec 2026).
- ✅ The GitHub Pages workflow deploys `main`. The last recorded deployment was `bd5ec0c` (P1) on 3 Dec 2026.
- ⬜ Merge PR #3 (P2 final polish), then this documentation PR.
- ⚠️ Confirm the Pages deployment for the merged commit succeeds, then open https://nandomaul.github.io/Lockbox/ on desktop and phone. The Kiro sandbox could not reach github.io, so the live URL was not opened from here.
- ⚠️ On the live site, check that the studio opens on *A Gift in the Archive* (this confirms P2 is deployed).

## License and attribution
- ✅ `LICENSE`: MIT, covering application code only.
- ✅ `NOTICE.md`: fonts under SIL OFL 1.1, AI-generated artwork disclosure, the Kiro-authored brass key vector, and the derived sprite frames.
- ✅ `docs/asset-pack/ASSET-LICENSES.md`: origin record for every asset licence ID.
- ✅ The OFL texts sit next to the font files in `public/assets/shared/fonts/`.
- ⚠️ In the Devpost description, state that the artwork was created with OpenAI image generation and that the design prototype was AI-assisted. `DEVPOST-SUBMISSION.md` already does.

## Kiro artifacts
- ✅ `.kiro/` is tracked at the repository root.
- ✅ Specs: `ghost-lens-engine`, `experience-schema-io`, `creator-mode`, `creator-studio`, `final-polish`.
- ✅ Steering: `product`, `tech`, `conventions`, `design-system`, `testing`.
- ✅ Hooks: five JSON hooks. They are documented as configuration, without claiming they fired automatically.
- ✅ Kiro usage records: `docs/KIRO_USAGE.md` and `docs/submission/KIRO-DEVELOPMENT-STORY.md`.
- ⬜ Fill in **credits used** in `KIRO-DEVELOPMENT-STORY.md` from the Kiro dashboard.

## Devpost form fields
- ⬜ Project name: LOCKBOX
- ⬜ Tagline: *Every secret deserves a story.*
- ⬜ Category: Costume Contest
- ⬜ Description: paste from `DEVPOST-SUBMISSION.md`.
- ⬜ "Built with" tags: TypeScript, React, Vite, Vitest, fast-check, Puppeteer, GitHub Actions, GitHub Pages, Kiro.
- ⬜ Repository URL, live demo URL and video URL.
- ⬜ Gallery images: see `SCREENSHOT-GUIDE.md`.
- ⚠️ Kiro usage write-up: the rules require meaningful Kiro use to be described. Use the "How we built it" section and link `KIRO-DEVELOPMENT-STORY.md`.
- ⚠️ Any extra questions on the form, such as the Kiro features used or bonus prize opt-ins. Answer from the actual records only.

## Demo video
- ⬜ Record following `DEMO-SCRIPT.md`. Keep it under 3:00 (the script targets 2:45).
- ⬜ Upload as public or unlisted on YouTube or Vimeo, and check it plays while logged out.
- ⬜ Show only deployed or locally built behaviour. Show real `npm test` and `npm run e2e` output.

## Manual testing still to do (not verified by automated tests)
- ⬜ iPhone Safari: Ghost Lens drag, story chapter 1, studio bottom sheet, object drag and handles, photo upload from the camera (orientation), Export and Share.
- ⬜ Android Chrome: same list.
- ⬜ Desktop Safari and Firefox: one story chapter, the ready-made template end to end, Export, Open File.
- ⬜ Open an exported `.lockbox` on a different device from the one that made it.
- ⬜ Screen reader spot check (VoiceOver or NVDA): landing actions, lock dials, studio object list.

## Known limitations (state these honestly)
- Not tested on real mobile devices, Safari or Firefox at the time of writing.
- `.lockbox` answers and messages are stored in plain text in the file. The lock is a game mechanic, not security.
- Version 3 files (new goals or numberless objects) do not open in P0 or P1 builds.
- At most six objects per mystery. A single scene only. No sound.
- Contact shadows are a soft ellipse and do not follow the photo's light direction.
- Drafts live in this browser's IndexedDB. Clearing site data removes them, so Export is the backup.
- Drag from the library works with a mouse. On touch devices, tap a tile to add the object, then drag it on the canvas.

## Official rules: verify yourself before submitting
The Kiro sandbox could not load the rules page (HTTP 403). Only the snippets below and your own summary of Section 4 were available. Check each against https://kiroween.devpost.com/rules:
- ⚠️ **Newly created during the submission period (30 Oct – 4 Dec 2026).** The repository starts on 2 Dec 2026 (`5688c24`). The prototype and assets were committed on 2 Dec 2026 (`50c9566`). Confirm that no pre-period work is included, and disclose the AI-assisted prototype as pre-engineering work from the same period.
- ⚠️ **Meaningful use of Kiro, with documentation.**
- ⚠️ **Public repository with an open-source licence, and `.kiro/` tracked at the root.**
- ⚠️ **Disclosure of third-party and pre-existing work, and respect for licences and IP.**
- ⚠️ **Demo video length limit and visibility.** Earlier editions said "under three minutes". Confirm for 2026.
- ⚠️ **Category requirements for the Costume Contest.**
- ⚠️ **Eligibility of the entrant** (country, age, employment). We make no claim about it here.
- ⚠️ **Bonus prizes** (blog, social posts): their own requirements and deadlines.
