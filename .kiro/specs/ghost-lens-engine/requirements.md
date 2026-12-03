# Requirements: Ghost Lens engine and story chapters

## Introduction
Port the approved `reference/LOCKBOX.html` game to a typed, reusable engine without visual or gameplay changes.

## Requirement 1: Ghost Lens
**User story:** As a player, I want to sweep a light across a dark photo so that I can discover hidden objects.

Acceptance criteria
1. WHEN a mouse moves over the scene THEN the lit disc SHALL follow the pointer within one animation frame.
2. WHEN a finger touches and drags on the scene THEN the light SHALL follow the finger, and a tap on a revealed marker SHALL collect it only after the light has been aimed at it.
3. WHEN the scene has focus and an arrow key is pressed THEN the light SHALL move, and Enter or Space SHALL collect the first revealed object.
4. A marker SHALL be revealed only while its centre is within 71% of the lens radius.
5. WHEN the viewport, orientation or fit mode changes THEN markers SHALL stay on the same photographed object.
6. WHEN Hint is pressed THEN the light SHALL move to the next object the player can inspect.

## Requirement 2: Story chapters
1. The story SHALL have three chapters with the approved copy, clue positions and combinations (731, 482, 619).
2. Each chapter SHALL play its approved entrance and object animations (chest and notebook hinges, clock, colour photo, drawer, magnifier, floor plan, observatory clock, telescope, star chart).
3. IN The Last Hour, the telescope and star chart SHALL NOT respond until the clock has been recovered.
4. WHEN the final chapter is unlocked THEN the daybreak finale SHALL show Mira's final entry.
5. Progress SHALL persist in localStorage and resume at the first incomplete chapter. IF storage is blocked THEN progress SHALL last for the tab and the menu SHALL say so.

## Requirement 3: Lock
1. The lock SHALL have one dial per clue and SHALL open only for the clue digits in clue order.
2. Dials SHALL accept typing, paste, arrow keys and the up/down buttons, and wrap from 9 to 0.
3. A wrong combination SHALL keep the lock closed and show feedback.

## Requirement 4: Accessibility and motion
1. All controls SHALL be reachable by keyboard and have accessible names.
2. WHEN `prefers-reduced-motion: reduce` is set THEN animations SHALL jump to their settled state and rain SHALL stop.
3. Layouts SHALL not scroll horizontally at 390 px width.
