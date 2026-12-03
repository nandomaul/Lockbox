# Building LOCKBOX with Kiro: a flashlight, a lock, and a validator that plays the game

*Draft. Before publishing, check the numbers against a fresh `npm test` and `npm run e2e`, and add the demo video link.*

LOCKBOX is a browser game about searching a dark photograph with a beam of light. You find the objects that matter, collect what they give you and open a lock. It also has a no-code studio, so you can turn your own photo into a mystery and send it to someone as a single file. I built it solo for Kiroween 2026 with a split workflow:
- an AI-assisted design process produced the look, the story and a playable HTML prototype
- Kiro did the production engineering

This post covers the engineering. It is about the specific problems, not about how fast it went.

## Starting from an approved prototype
The design phase ended with one 1.9 MB HTML file, `LOCKBOX.html`, and a 16 MB asset pack. The prototype had the photographs embedded as data URLs and about two thousand lines of hand-tuned JavaScript. The asset pack had a manifest with sizes, pivots, frame timings and SHA-256 hashes for 95 files.

Kiro's first job was to trust nothing. It hashed every file in the pack (0 mismatches), checked the prototype's own hash, and matched each data URL embedded in the prototype to its production file by hash. That match became the chapter data in the app. It is a small thing, but it meant "use the approved artwork" was a verified fact rather than an assumption.

The big decision came next: **do not rewrite the animations in React.** The prototype's chest lid is a `matrix3d` projection of a photographed plane, eased with smoothstep. Its rain is a 24-frame canvas loop clipped to the window panes. Re-expressing that as component state was the most likely way to break the approved feel. So React renders the markup once, and a typed engine drives it imperatively, as the prototype did. Everything that is a *rule* moved into pure TypeScript and got tests:
- where a point lands inside an image
- whether a file is valid
- whether an object can be opened
- what the lock combination is

## The Ghost Lens is two images and a CSS variable
The light is cheap on purpose. There are two copies of the photo. The bottom copy is dimmed with `filter: brightness(.62)`. The top copy is masked:

```css
--beam: radial-gradient(circle var(--radius) at var(--light-x) var(--light-y), #000 20%, #000c 47%, #0005 76%, transparent 100%);
mask-image: var(--beam);
```

Pointer events only update `--light-x` and `--light-y`, batched with `requestAnimationFrame`. Whether an object is "lit" is a pure function: `distance(center, clue) <= radius * 0.71`. Mouse, touch and arrow keys all go through the same `pointAt`.

Positions are stored as fractions of the image, never as pixels. One function, `fitImage`, works out where the image actually lands for `object-fit: contain` or `cover`, including `object-position`. Every marker, effect and placed object goes through it. A fast-check property asserts that `toImage(box, toSurface(box, p))` returns `p` for any image size, any container size and either fit.

That property failed on its first run. A hotspot placed exactly on the right or bottom edge mapped to `1.0000000000002`, which the "is it inside the image" check rejected. The fix is a 1e-9 tolerance and a clamp. It is the kind of bug you only meet when a user drags a pin into a corner.

## Placed objects have to light up like the photo
For the Creator Studio, I wanted real objects: the chest, the notebook, a brass key. A user should be able to drop them onto their own photo. The problem is that an object drawn on top of the scene ignores the darkness, and the illusion dies.

The fix reuses the lens. `PropStage` inserts one object layer directly after the dim photo and another directly after the lit photo. The lit layer gets the same `--beam` mask. Every object is drawn in both layers, so it darkens and lights up exactly like the photograph, with no JavaScript per frame. A key marked "only visible in the Ghost Lens light" exists only in the lit layer. That one detail made it possible to hide things in the dark.

In P1 the objects still looked pasted on. P2 added two small controls:
- **Contact shadow.** Each library asset records where it touches a surface (for the chest, 97.5% down its box). The shadow is a blurred radial ellipse drawn inside the object, so it lives in both lens layers.
- **Brightness**, per object.

Then Kiro built a ready-made template on the archive photograph and positioned the objects by reviewing headless-browser screenshots until they sat on the desk instead of above it.

The chest animation was also too heavy for a library: 12 frames at 883×569, about 4.8 MB. Cropping the frames to the union of their alpha bounds and downscaling brought them to 290 KB. Objects are shown well below the original frame size, so the smaller frames are enough.

## The interesting part: telling creators their mystery is impossible
Once objects can depend on each other, creators can build mysteries nobody can finish. An object can:
- open only with an item
- open only after another object
- start hidden until something reveals it

A key that waits for the chest it unlocks is a mystery that can never be finished.

The validator works like this:
1. `dependencies(object)` lists what an object waits on: its `after` object, *every* other object that gives its required item, and, if it is hidden, every object that reveals it.
2. `reachableOrder` is a fixpoint. Starting from nothing, it repeatedly marks objects whose conditions are met by what is already reachable.
3. Anything left over is blocked. A depth-first search over the blocked objects finds a loop and names it:

   > Circular condition: "The old chest" → "Brass key" → "The old chest". One of them has to be available first.

That is a heuristic, not a proof. So the tests compare it to an oracle. fast-check generates random graphs of up to six objects with random start states, `after` links, reveals, items and, from P2 on, a random goal: open a lock, find these objects, or open this final object. A tiny simulated player inspects anything available until nothing new opens. Two properties, 500 runs each:
- **Soundness.** If the validator accepts a mystery, the simulated player reaches the goal.
- **Completeness.** If the simulated player can find everything, every locked object has a reason, and a lock goal has at least one numbered object, then the validator accepts it.

These properties gave me the confidence to change the rules twice. The validator has to agree with someone who actually plays the game.

## Growing a file format without breaking old files
A mystery is one JSON file with the photo embedded. The format grew three times:
- **v1**: hotspots, each with a digit.
- **v2**: optional `prop` (library object, size, rotation, layer, visibility).
- **v3**: `goal`, and objects without a number.

The rule from the steering docs is to *always write the lowest version that holds the mystery*. A plain hotspot mystery is still v1, so the original prototype can open it. Older builds reject v3 with "not supported" instead of playing it wrong. A property test checks that the written version is the minimal one, and the parser is fuzzed with arbitrary JSON to make sure it only ever throws its own error type.

## The browser suite found the bugs code review would not
Three browser suites live in the repository and run in CI against the production build: the full story, the Creator Studio acceptance scenario, and a phone layout check. In P2 a fourth was added for the ready-made template. The acceptance scenario is the user story written as a script: upload a photo, drop a chest, add a hidden key, connect them, write a secret, preview, export, re-import and finish.

Two real bugs came from those runs.
- **The wrong problem first.** With the title still empty, the studio said "add a title" instead of "you just made a circular condition". Conditions are now reported first.
- **A lost click.** After typing in a field, the next click on the object list did nothing. The field's blur fired `change`, the handler rebuilt the list, and the button under the mouse was replaced between press and release. Rows are now updated in place, and a steering rule says not to rebuild rows the user may be clicking.

## Specs, steering, hooks
Each milestone started with a spec in `.kiro/specs/`. The useful part was the numbered correctness properties in each design, because they turned straight into tests. The **steering** files hold the decisions that keep paying off: React renders once, coordinates are normalised, library objects must use existing files, write the lowest file version, report condition problems first. **Hooks** are checked in for running domain tests on save, blocking a turn with TypeScript errors, and reminding the agent to run the browser suites after engine edits. I ran those checks explicitly at each milestone. I can't show from the session logs that the hooks fired automatically in Kiro Web, so I won't claim they did.

## Numbers, as measured
At the end of P2:
- 111 unit tests in 9 files, including 29 fast-check properties
- 4 browser suites with 109 checks, passing at `/` and under the GitHub Pages path
- type check and production build: 343 kB of JavaScript (107 kB gzipped)

Not tested yet: real iOS and Android devices, Safari, Firefox and the share sheet.

## What I'd tell someone starting the same way
- **Keep the approved design as a file in the repository.** "Don't redesign" becomes a checkable rule.
- **Put every rule in a pure module and give it a property.** The schema changed twice and the tests told me exactly what broke.
- **Write the user's journey as a browser script early.** It finds the bugs that only exist between a mouse press and release.
