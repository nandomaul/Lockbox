# Requirements: Final product polish (P2)

## Introduction
Make LOCKBOX feel like a finished consumer product. Objects can do different jobs, there are three ways to win, the studio puts the scene first, objects sit naturally in photos, and a first-time creator can play and share a mystery within a minute. The Story Mode chapters do not change.

## Requirement 1: Flexible objects
1. An object SHALL NOT need a number. An object can hold a number, give an item, reveal another object, open with an item or after another object, show a message, or solve the mystery.
2. WHEN an object without a number but with a message is found THEN the player SHALL see the message right away.
3. Objects without a number SHALL NOT add a dial to the lock and SHALL NOT show a digit.

## Requirement 2: Three ways to win
1. **Combination lock**: the numbered objects are required, and the lock opens with their digits in object order. This is the original rule and the default.
2. **Find the objects**: the mystery is solved when the player finds every object marked "Needed to finish", or every object if none is marked.
3. **Open the final object**: the mystery is solved when the player inspects the chosen final object.
4. WHEN a "find" or "final object" mystery is solved THEN the final letter SHALL appear without a lock.
5. The validator SHALL reject a mystery whose goal cannot be reached: a missing final object, a removed required object, a lock with no numbered object, or a required object behind an impossible condition.

## Requirement 3: Compatibility
1. Version 1 and 2 files SHALL import unchanged and play with the combination lock.
2. A mystery with another goal or a numberless object SHALL be written as version 3. Everything else keeps the lowest version that holds it.
3. The three chapters SHALL keep their content, codes and behaviour.

## Requirement 4: Studio layout and language
1. The scene canvas SHALL be the largest area. The object library SHALL be a compact tray above the canvas.
2. Object settings SHALL be grouped into collapsible sections: What it does, How the player finds it, Appearance, and Animation and more. Appearance SHALL appear only for library objects, and "Needed to finish" only in "find" mode.
3. Labels SHALL use everyday words (for example "Opens only with" instead of "Required item").
4. Play preview SHALL stay visible in a sticky toolbar.
5. "Play animation" SHALL play the selected object's animation on the canvas and then reset it.
6. Keyboard instructions SHALL be hidden on touch devices and replaced by touch instructions.
7. On phones, the canvas SHALL come first and settings SHALL open in a bottom sheet that leaves the scene visible.

## Requirement 5: Visual quality
1. Objects SHALL support an optional soft contact shadow and a brightness control.
2. The studio SHALL include a ready-to-play template, built only from existing assets, whose objects sit naturally on the photo and whose dependencies form a clear chain.

## Requirement 6: First-time experience
1. The studio SHALL open on the ready-made template with a four-step guide: start from the template or your photo, write the secret, play it, share it.
2. Each step SHALL have a button that does the step. "Edit the secret" SHALL select the final object and focus its message.
3. Where the system share sheet supports files, a Share button SHALL send the `.lockbox` file.
