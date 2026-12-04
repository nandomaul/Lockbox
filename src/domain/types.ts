export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** A rectangle in surface pixels. */
export interface Box extends Point, Size {}

export type Fit = "cover" | "contain";

export type InteractionKind =
  | "reveal"
  | "open"
  | "flip"
  | "read"
  | "rotate"
  | "unlock"
  | "collect"
  | "trigger";

export type MotionPreset =
  | "auto"
  | "asset"
  | "chapter"
  | "glow"
  | "hinge"
  | "turn"
  | "page"
  | "spin"
  | "release"
  | "lift"
  | "pulse"
  | "none";

export type InitialState = "ready" | "hidden" | "locked";

export interface Interaction {
  type: InteractionKind;
  animation: MotionPreset;
  initialState: InitialState;
  /** Id of an object that must be inspected first. */
  after: string;
  requiredItem: string;
  rewardItem: string;
  /** Id of an object this one reveals when inspected. */
  trigger: string;
}

/** A placed library object (schema version 2). The clue's x/y is the object's centre. */
export interface Prop {
  /** Library asset id, see domain/library.ts. */
  asset: string;
  /** Width as a fraction of the photo width. Height follows the artwork's aspect ratio. */
  scale: number;
  /** Degrees, -180..180. */
  rotation: number;
  /** Stacking order; higher draws in front. */
  layer: number;
  /** "lens": only visible inside the Ghost Lens beam. */
  visibility: "always" | "lens";
  /** Soft contact shadow under the object so it sits on the photo. */
  shadow?: boolean;
  /** Brightness multiplier to match the photo's lighting, 0.4..1.6 (1 = unchanged). */
  brightness?: number;
}

export interface Clue {
  id: string;
  /** Normalised 0..1 across the image. null while unplaced in a draft. */
  x: number | null;
  y: number | null;
  title: string;
  text: string;
  /** Single digit "0".."9" for the combination lock. Empty means the object holds no number (version 3). */
  digit: string;
  interaction: Interaction;
  /** Optional placed artwork (version 2 only). */
  prop?: Prop;
}

/**
 * How the player wins.
 * - lock: enter every numbered object's digit into the combination lock (the original rule).
 * - discover: find every object listed in `required` (all objects when the list is empty).
 * - unlock: inspect the `target` object, usually a locked box.
 */
export type Goal =
  | { mode: "lock" }
  | { mode: "discover"; required: string[] }
  | { mode: "unlock"; target: string };

/**
 * The portable `.lockbox` file. Version 1 is the original hotspot format.
 * Version 2 adds optional `prop` artwork on clues and the "asset" animation.
 * Version 3 adds `goal` and objects without a number.
 */
export interface Experience {
  version: 1 | 2 | 3;
  title: string;
  opening: string;
  reward: string;
  /** Data URL (portable) or a registered chapter plate URL (in-app only). */
  image: string;
  clues: Clue[];
  /** Absent means the combination lock. */
  goal?: Goal;
}

export interface PlacedClue extends Clue {
  x: number;
  y: number;
}
