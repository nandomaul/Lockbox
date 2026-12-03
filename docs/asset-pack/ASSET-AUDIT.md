# LOCKBOX asset audit

The approved `LOCKBOX.html` is the art and motion source. Its SHA-256 appears in `ASSET-MANIFEST.json`. The pack reuses the six embedded 1672 × 941 photographs byte for byte. The supplemental materials use the same photographs, geometric layers and CSS effects.

| Approved asset or effect | Production treatment | Deliverable |
| --- | --- | --- |
| The three entrances and the three rooms | Extract embedded WebP photography | Six native, uncropped plates in the chapter folders |
| Opening chest at the Forgotten Room entrance | Sample the approved hinge and keep the front and base fixed | Twelve transparent frames, a sprite sheet, animated preview, hinge layers, material textures and a replacement mask |
| Green notebook | Sample the approved spine hinge and preserve the cover and original page materials | Eight transparent frames, a sprite sheet, animated preview, fixed body, two page surfaces and a replacement mask |
| Stopped wall clock | Extract the photographed rest pose and separate the already-authored animated overlay | Clock body, hour hand, minute hand, rim light and pin cap SVGs with a shared pivot |
| Framed photograph | Keep the approved muted-to-color reveal | Registered frame matte and matching muted and color states, plus an optional blank verso |
| Catalog drawer | Extract the drawer face, CSS file tab and registered rest and raised-tab crops | Layered cutouts and two state crops |
| Magnifier and folder | Extract the photographed optics and approved focus effect | Folder plate, metal body, glass insert and focus layer |
| Archive floor plan | Extract the photograph and the route as separate assets | Paper cutout and SVG route |
| Observatory clock | Separate the approved rotating disk and its fixed rim | Transparent disk and rim with a shared pivot and disk mask |
| Telescope | Separate the visible body, eyepiece glass and approved focus effect | Two registered cutouts and an isolated focus layer |
| Observatory star chart | Extract the photograph and constellation geometry | Paper cutout and SVG constellation |
| Recovered hour and finale | Rasterize the approved dome lighting on the same room photo | Registered night, recovered-hour and daybreak plates, with a sky mask |
| Weather, discovery and lighting | Extract the scene masks and motion parameters | Vector masks, a discovery glint and effect metadata |
| Letter artwork | Derive two blank faces from an approved notebook paper crop | Optional Creator letter surfaces with matching canvas and silhouette |

The menu chest is the approved physical lockbox animation. A correct story combination reveals a letter, and the Observatory unlock brings in dawn. The catalog drawer stays ajar as its tab rises. The in-game photograph uses its front color reveal. These are the visual states captured by the story assets. The blank photo back and letter surfaces are optional reusable materials for Creator Mode.

The scene photos are native 1672 × 941. Isolated photographed props retain the pixels available in those photos. SVG clock parts and effect masks scale to larger output sizes. The animation previews carry the same frame geometry as the individual masters.

## Verification

The asset check matched all six master photographs against their embedded bytes and verified the dimensions and hashes of the exported files. It checked transparency on the alpha rasters, matched all 20 sprite cells pixel for pixel against the individual frames, and compared fixed front and spine regions across each sequence. It also checked matching front and back silhouettes and verified that the three Observatory states share the source geometry. The contact sheets provide a visual review of the closed, intermediate and settled poses.
