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

export interface Clue {
  id: string;
  /** Normalised 0..1 across the image. null while unplaced in a draft. */
  x: number | null;
  y: number | null;
  title: string;
  text: string;
  /** Single digit "0".."9" (empty only in drafts). */
  digit: string;
  interaction: Interaction;
}

/** The portable `.lockbox` file, schema version 1. */
export interface Experience {
  version: 1;
  title: string;
  opening: string;
  reward: string;
  /** Data URL (portable) or a registered chapter plate URL (in-app only). */
  image: string;
  clues: Clue[];
}

export interface PlacedClue extends Clue {
  x: number;
  y: number;
}
