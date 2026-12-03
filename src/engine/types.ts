import type { Chapter } from "../content/chapters";
import type { Box, Clue, Experience } from "../domain/types";
import type { GhostLens } from "./ghostLens";

export type PlayMode = "story" | "preview" | "imported";

export interface Play {
  experience: Experience;
  mode: PlayMode;
  chapter: Chapter | null;
  /** Chapter whose artwork and animations drive the scene (also set for creator previews of samples). */
  artChapter: Chapter | null;
  found: Set<string>;
  solved: boolean;
  combination: string;
}

export type Surface = "landing" | "player";

/** Everything a chapter's scene needs from the host app. */
export interface StageContext {
  landingLens: GhostLens;
  playerLens: GhostLens;
  screen(): string;
  play(): Play | null;
}

export interface StageVisuals {
  /** Target sizes as a fraction of the image, for tap targets over photographed objects. */
  sizes: Record<string, { w: number; h: number }>;
  resize(which: Surface, box: Box): void;
  show(name: string, roomActive?: boolean): void;
  open(enter: () => void): void;
  aim(): void;
  discover(clue: Clue, options?: { restoring?: boolean }): void;
  canInspect?(id: string): boolean;
  complete?(): void;
  dispose?(): void;
}

export type StageFactory = (chapter: Chapter, ctx: StageContext) => StageVisuals;
