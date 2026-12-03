# Design: Creator Mode

`app/creator.ts` ports the prototype editor: sidebar list, scene canvas with pins and a placement cursor, inspector for objects and for mystery details. It reuses `imageBox`/`toImage` from the engine so hotspot maths is identical in editor and player. Validation comes from `draftProblem` and `interactionProblem`, the same functions used at import.

`preparePhoto` decodes with `createImageBitmap(file, { imageOrientation: "from-image" })`, falls back to an `<img>`, draws to a canvas and encodes WebP (JPEG fallback). Re-encoding drops all metadata.

Property: `scaleToLongEdge` never upscales and preserves aspect ratio within rounding.
