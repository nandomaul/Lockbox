# LOCKBOX animation specifications

## Coordinate contract

The image-space origin is the top-left pixel of an approved 1672 × 941 plate. Read `placement.originPx`, `placement.sizePx` and `placement.normalizedRect` from `ASSET-MANIFEST.json`. Normalized rectangles use left, top, width and height. Map the coordinates through the actual displayed image rectangle, including its crop or any letterbox. Use the sprite’s frame rectangle from `contentRectsPx` with a fixed destination rectangle for an entire sequence.

The photographic sprite and cutout masters supply the source material color. Apply the renderer’s scene light consistently. The approved entrance uses brightness .78 and saturation .85 for the base and .84 and .88 for the hinge plane. The approved room uses brightness .65 and saturation .83 for the base and .77 and .82 for the moving book surface. Scene lighting and Ghost Lens effects remain renderer operations. The three Observatory lighting plates already have their state-specific color baked in.

The cutouts use straight alpha. Treat the white region of a replacement mask as the photographed area to cut away. Treat the white region of a weather or sky mask as the area to receive that effect. Keep the original photographic source in the scene behind these registered object layers.

## Opening sequences

| Object | Master sequence | Sample interval | Result |
| --- | --- | --- | --- |
| Entrance lockbox | 12 frames at 883 × 569 | 0–765 ms, including the 95 ms entrance delay and a 670 ms hinge motion | The lid stays open and the original entrance transition proceeds |
| Green notebook | 8 frames at 603 × 285 | 0–590 ms | The open spread remains visible on the table |

Use the exact timestamp array from the manifest. Display frames in order and hold the last frame for the open state. Each sprite sheet has four columns with a two-pixel transparent gutter around every cell. Use the individual frames if atlas sampling is inconvenient. The animated WebPs in `asset-previews/` have an extra settled-pose hold for review.

At the first opening sample, use the replacement mask under the moving object. Display one complete frame per sample. For the layered method, draw the fixed body first, then the well or right page, then a single moving surface. The book opens around a diagonal spine axis and the chest opens around its rear hinge. Both endpoints are in the manifest. The reference uses smoothstep interpolation from the edge quadrilateral to the open quadrilateral. Use the final visual state directly in reduced-motion mode.

## Chapter 01 · The Forgotten Room

| Object | Layer or state change | Suggested timing |
| --- | --- | --- |
| Entrance lockbox | Original closed crop, fixed chest, inner well, one hinged lid | Start at 95 ms. Animate the lid over 670 ms. The approved entrance transition starts at 1220 ms and enters the room at about 1430 ms. |
| Notebook | Grounded closed crop, fixed book body, fixed right page, hinged left page | 590 ms. Maintain the resulting open spread. |
| Clock | Draw the vector face over its photographed rest pose, then rim light, hour hand, minute hand and pin cap | The hand overlays make a reverse turn over 1080 ms. Remove the temporary overlay after 1700 ms to restore the photograph. |
| Photograph | Use the muted front, then reveal the color insert with the approved slight lift | 1420 ms. Hold the color front. Optional Creator backs share the same silhouette. |

The wall-clock SVGs share a 160 × 160 viewBox. Their source pivot is (80, 80), or (416.5, 249) in scene coordinates. Use the rotation values and timing in the manifest. The initial hand assembly can be checked in `asset-previews/clock_assembly.svg`. Animate the vector overlay as a unit relative to the wall clock’s display rectangle. The photographed clock is the reduced-motion pose.

The optional Creator flip uses the two matching photo surfaces and a central pivot. Bind authored text or a clue value at runtime. The stock chapter asset reveals the color front.

## Chapter 02 · The Lost Archive

| Object | Layer or state change | Suggested timing |
| --- | --- | --- |
| Entrance | Push into the approved archive door plate | 570 ms |
| Drawer | Translate the file tab from (0, 44) to (0, 0). Crop it at scene y = 476 and keep the drawer face in front. | 640 ms |
| Magnifier | Draw the focus overlay over the glass. Use the visible metal body and lens insert for reusable placement. | 700 ms |
| Floor plan | Run the route path from full stroke-dash offset to zero. Add the end ring and runtime digit. | 820 ms |

The drawer’s two reference crops retain their scene position. The tab, focus and route artwork ships blank at the digit anchors so the evidence number remains data. If the photographed folder plate is used, place optics animation over its existing magnifier. For a separately positioned object, assemble the two magnifier cutouts on the shared fabric or scene.

## Chapter 03 · The Last Hour

| Object | Layer or state change | Suggested timing |
| --- | --- | --- |
| Entrance | Push into the approved brass clock door | 680 ms |
| Observatory clock | Keep the outer rim fixed. Replace the photographed disk with the transparent rotating disk around scene point (306, 440). | 910 ms |
| Recovered hour | Transition between the same photo’s night and recovered-hour states | 960 ms |
| Telescope | Register the body and eyepiece glass. Light the same eyepiece through its focus overlay. | 660 ms |
| Star chart | Reveal the constellation path and nodes on the same chart | 880 ms |
| Daybreak and final cinematic | Change the same room to the daybreak plate and show the letter above it | 1100 ms sky transition. The letter enters over 1000 ms after a 180 ms delay. |

Use the observatory disk as one assembly. The radius is 139 pixels in the reference scene. The rotating disk and hour-recovery effect are triggered by the clock interaction. The telescope and star chart use the existing recovered-hour requirement. On the final correct combination, use the daybreak plate as the cinematic backdrop. The same photo, dome, furniture and focal placement appear in all three environmental states.

## Atmosphere and reduced motion

`effects/atmosphere.json` records the scene-space panes, a 24-frame rain cycle at 24 fps, glint and lamp parameters, and finale crop positions. Use the glass masks and carry the rain position across the 24-frame wrap. Apply the mild lamp flicker and short discovery glint within the approved scene. Use settled layers, the retained illustration and the destination plate when the player requests reduced motion.
