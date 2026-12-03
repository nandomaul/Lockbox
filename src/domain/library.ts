import type { InteractionKind } from "./types";

/** How an object's own artwork changes when the player inspects it. */
export type AssetMotion = "sprite" | "swap" | "clock" | "disk" | "overlay" | "none";

export type LayerRole = "base" | "rest" | "revealed" | "hour" | "minute" | "disk" | "overlay";

export interface LibraryLayer {
  /** Path under public/assets. */
  path: string;
  role: LayerRole;
  /** Placement inside the object box as [left, top, width, height] fractions. Defaults to the full box. */
  rect?: [number, number, number, number];
}

export interface LibraryAsset {
  id: string;
  name: string;
  category: "Containers" | "Items" | "Instruments" | "Pictures";
  /** Width / height of the artwork. */
  aspect: number;
  /** Default width as a fraction of the photo width. */
  scale: number;
  type: InteractionKind;
  motion: AssetMotion;
  layers: LibraryLayer[];
  /** Frame-by-frame sequence played once, holding the last frame. */
  frames?: { paths: string[]; times: number[] };
  /** Item the object gives the player by default. */
  rewardItem?: string;
  /** Objects such as keys start hidden in the dark and only show under the Ghost Lens. */
  lensOnly?: boolean;
  /**
   * Where the object touches a surface, for its contact shadow: `y` is the contact line and `width`
   * the shadow width, both as fractions of the object box. Absent for wall-hung objects.
   */
  ground?: { y: number; width: number };
}

const range = (count: number, path: (index: number) => string): string[] =>
  Array.from({ length: count }, (_, index) => path(index + 1));
const two = (value: number): string => String(value).padStart(2, "0");

/**
 * Objects a creator can place on any photo. Every file is an existing production asset,
 * except the brass key vector authored for the Creator Studio.
 */
export const LIBRARY: readonly LibraryAsset[] = [
  {
    id: "lockbox", name: "Lockbox chest", category: "Containers", aspect: 520 / 333, scale: 0.3, ground: { y: 0.975, width: 0.94 },
    type: "open", motion: "sprite",
    layers: [{ path: "library/lockbox_01.webp", role: "base" }],
    frames: {
      paths: range(12, index => "library/lockbox_" + two(index) + ".webp"),
      times: [0, 95, 162, 229, 296, 363, 430, 497, 564, 631, 698, 765]
    }
  },
  {
    id: "notebook", name: "Green notebook", category: "Containers", aspect: 420 / 188, scale: 0.22, ground: { y: 0.95, width: 0.78 },
    type: "read", motion: "sprite",
    layers: [{ path: "library/book_01.webp", role: "base" }],
    frames: { paths: range(8, index => "library/book_" + two(index) + ".webp"), times: [0, 16, 100, 190, 290, 390, 490, 590] }
  },
  {
    id: "brass-key", name: "Brass key", category: "Items", aspect: 240 / 96, scale: 0.08, ground: { y: 0.82, width: 0.92 },
    type: "collect", motion: "none", rewardItem: "Brass key", lensOnly: true,
    layers: [{ path: "library/brass_key.svg", role: "base" }]
  },
  {
    id: "letter", name: "Blank letter", category: "Items", aspect: 592 / 356, scale: 0.16, ground: { y: 0.94, width: 0.96 },
    type: "read", motion: "none",
    layers: [{ path: "shared/reusable/letter_front.webp", role: "base" }]
  },
  {
    id: "document", name: "Archive document", category: "Items", aspect: 429 / 106, scale: 0.2, ground: { y: 0.9, width: 0.96 },
    type: "read", motion: "none",
    layers: [{ path: "chapter-02/magnifier/archive_document.webp", role: "base" }]
  },
  {
    id: "wall-clock", name: "Wall clock", category: "Instruments", aspect: 197 / 206, scale: 0.12,
    type: "rotate", motion: "clock",
    layers: [
      { path: "chapter-01/clock/clock_body.svg", role: "base" },
      { path: "chapter-01/clock/clock_rim_light.svg", role: "base" },
      { path: "chapter-01/clock/clock_hour_hand.svg", role: "hour" },
      { path: "chapter-01/clock/clock_minute_hand.svg", role: "minute" },
      { path: "chapter-01/clock/clock_axis_cap.svg", role: "base" }
    ]
  },
  {
    id: "observatory-clock", name: "Observatory clock", category: "Instruments", aspect: 383 / 423, scale: 0.16,
    type: "rotate", motion: "disk",
    layers: [
      { path: "chapter-03/clock/observatory_clock_rim.webp", role: "base" },
      { path: "chapter-03/clock/observatory_clock_disk.webp", role: "disk", rect: [62 / 383, 68 / 423, 286 / 383, 286 / 423] }
    ]
  },
  {
    id: "magnifier", name: "Magnifier", category: "Instruments", aspect: 236 / 75, scale: 0.14, ground: { y: 0.82, width: 0.92 },
    type: "reveal", motion: "none",
    layers: [
      { path: "chapter-02/magnifier/magnifier_body.webp", role: "base" },
      { path: "chapter-02/magnifier/magnifier_glass.webp", role: "base" }
    ]
  },
  {
    id: "telescope", name: "Brass telescope", category: "Instruments", aspect: 373 / 556, scale: 0.13, ground: { y: 0.985, width: 0.5 },
    type: "reveal", motion: "none",
    layers: [
      { path: "chapter-03/telescope/telescope_body.webp", role: "base" },
      { path: "chapter-03/telescope/telescope_eyepiece_glass.webp", role: "base" }
    ]
  },
  {
    id: "photograph", name: "Framed photograph", category: "Pictures", aspect: 280 / 214, scale: 0.14, ground: { y: 0.97, width: 0.82 },
    type: "reveal", motion: "swap",
    layers: [
      { path: "chapter-01/photograph/photograph_front.webp", role: "rest" },
      { path: "chapter-01/photograph/photograph_revealed.webp", role: "revealed" },
      { path: "chapter-01/photograph/photograph_frame.webp", role: "revealed" }
    ]
  },
  {
    id: "floor-plan", name: "Floor plan", category: "Pictures", aspect: 445 / 328, scale: 0.2,
    type: "reveal", motion: "overlay",
    layers: [
      { path: "chapter-02/floor-plan/archive_floor_plan.webp", role: "base" },
      { path: "chapter-02/floor-plan/archive_floor_plan_route.svg", role: "overlay" }
    ]
  },
  {
    id: "star-chart", name: "Star chart", category: "Pictures", aspect: 321 / 265, scale: 0.18,
    type: "reveal", motion: "overlay",
    layers: [
      { path: "chapter-03/star-chart/observatory_star_chart.webp", role: "base" },
      { path: "chapter-03/star-chart/star_chart_constellation.svg", role: "overlay" }
    ]
  }
];

export const ASSET_IDS: readonly string[] = LIBRARY.map(asset => asset.id);

export const libraryAsset = (id: string | undefined): LibraryAsset | undefined => LIBRARY.find(asset => asset.id === id);

/** Every file the library needs, for preloading and integrity checks. */
export const assetPaths = (asset: LibraryAsset): string[] =>
  Array.from(new Set([...asset.layers.map(layer => layer.path), ...(asset.frames?.paths ?? [])]));
