# Requirements: Creator Studio (P1)

## Introduction
Turn Creator Mode into a no-code studio for building mysteries on any photo, using the existing production artwork and the existing engine. The three chapters stay as they are and act as templates.

Out of scope: accounts, payments, multiplayer, backend services and new story chapters.

## Requirement 1: Object library
**User story:** As a creator, I want to place real objects on my photo so that the mystery looks like LOCKBOX, not like hotspots.
1. The studio SHALL offer a library of objects made from the existing production assets, grouped by category.
2. WHEN a library object is dragged onto the photo THEN it SHALL be added at the drop point. WHEN it is tapped or activated with the keyboard THEN it SHALL be added near the centre.
3. Each object SHALL default to a sensible interaction (the chest opens, the key is collected and gives "Brass key", the notebook is read).
4. The library SHALL contain only files that exist under `public/assets`.

## Requirement 2: Arranging objects
1. A selected object SHALL move by pointer or touch drag, resize from a corner handle and rotate from a top handle.
2. The same changes SHALL be possible with the keyboard and with inspector sliders.
3. Objects SHALL have a stacking layer (Send back, Bring forward) and SHALL be removable.
4. Objects SHALL keep their position relative to the photo at any screen size.

## Requirement 3: Animation
1. WHEN the player inspects an object with "Object animation" THEN its own artwork SHALL animate (chest and notebook frame sequences, clock hands, observatory dial, photo colour reveal, route and constellation overlays).
2. The creator SHALL also be able to choose a generic motion (glow, hinge, flip, page lift, spin, release, lift, pulse) or none.
3. WHEN reduced motion is requested THEN objects SHALL jump to their final state.

## Requirement 4: Conditions and inventory
1. An object SHALL be able to give an item, require an item, wait for another object, start hidden until revealed by another object, and reveal another object.
2. "Unlocks with item" SHALL list the items other objects give. Choosing one SHALL lock the object automatically.
3. An object SHALL be able to be visible only inside the Ghost Lens beam.
4. The player SHALL see collected items in an inventory, and collected objects SHALL leave the scene.
5. The studio SHALL draw the links between dependent objects on the canvas and describe each object's conditions in words.

## Requirement 5: Validation
1. Preview and Export SHALL stay disabled while the mystery cannot be finished, with a message that names the problem.
2. The validator SHALL detect circular conditions, items no object gives, hidden objects nothing reveals, locked objects without a requirement, references to missing objects, and unreachable objects.
3. Import SHALL reject unknown library assets and out-of-range size, angle or layer values.
4. The validator SHALL never accept a mystery that a player who inspects everything available cannot finish.

## Requirement 6: Templates, preview, undo, onboarding
1. Templates SHALL include a blank mystery and the three chapters.
2. Uploading a photo onto an untouched chapter template SHALL start a blank mystery on that photo.
3. Preview SHALL play the draft with the real player, and Back to editor SHALL keep the draft. A "Test light" mode SHALL simulate the Ghost Lens on the canvas.
4. Every editing action SHALL be undoable and redoable (buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y).
5. A first-time guide SHALL list the steps and tick them off as the draft progresses. It SHALL be dismissable and reopenable.

## Requirement 7: Compatibility
1. Files without library objects SHALL be written as `.lockbox` version 1 and stay readable by P0 and the prototype.
2. Files with library objects SHALL be written as version 2. P0 builds and the prototype reject version 2 files with their "not supported" message instead of playing them incorrectly.
3. Version 1 files, including prototype exports, SHALL still import unchanged.
4. The three chapters SHALL play exactly as before.

## Acceptance scenario
A new user uploads a photograph, places an animated box, adds a hidden key, connects the key to the box's unlock condition, writes a secret message, previews, exports, imports the file again and completes the mystery without writing code.
