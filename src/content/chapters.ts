import data from "./chapters.data.json";
import { interactionSettings } from "../domain/interactions";
import type { Clue, Experience } from "../domain/types";

/** URL of a file under public/assets, correct for any Vite `base`. */
export const assetUrl = (path: string): string => import.meta.env.BASE_URL + "assets/" + path;

export type { Quad } from "../domain/projective";
import type { Quad } from "../domain/projective";

/** A photographed plane that hinges open (the entrance chest, the notebook). */
export interface HingeArt {
  closed: Quad;
  edge: Quad;
  open: Quad;
  /** Moving surface drawn while the plane lifts. */
  back: string;
  /** Surface revealed underneath. */
  lining: string;
}

export interface Chapter {
  id: string;
  chapterNumber: number;
  theme: string;
  entryTitle: [string, string];
  roomRatio: number;
  cover: string;
  room: string;
  /** Chapter 1 only. */
  colorPrint?: string;
  boxArt?: HingeArt;
  bookArt?: HingeArt;
  sampleGuide: {
    heading: string;
    instruction: string;
    objective?: string;
    rewardHeading: string;
    shortNames: Record<string, string>;
  };
  experience: Experience;
}

interface RawChapter {
  id: string;
  chapterNumber: number;
  theme: string;
  entryTitle: string[];
  roomRatio: number;
  boxArt?: { closed: Quad; edge: Quad; open: Quad };
  bookArt?: { closed: Quad; edge: Quad; open: Quad };
  demo: { title: string; opening: string; reward: string; clues: { id: string; x: number; y: number; title: string; text: string; digit: string }[] };
  sampleGuide: Chapter["sampleGuide"];
  art: Record<string, string>;
}

export const chapters: Chapter[] = (data.chapters as unknown as RawChapter[]).map(raw => {
  const room = assetUrl(raw.art.room);
  const clues: Clue[] = raw.demo.clues.map(clue => ({ ...clue, interaction: interactionSettings() }));
  const hinge = (art: RawChapter["boxArt"], back?: string, lining?: string): HingeArt | undefined =>
    art && back && lining ? { ...art, back: assetUrl(back), lining: assetUrl(lining) } : undefined;
  return {
    id: raw.id,
    chapterNumber: raw.chapterNumber,
    theme: raw.theme,
    entryTitle: [raw.entryTitle[0], raw.entryTitle[1]],
    roomRatio: raw.roomRatio,
    cover: assetUrl(raw.art.cover),
    room,
    colorPrint: raw.art.colorPrint ? assetUrl(raw.art.colorPrint) : undefined,
    boxArt: hinge(raw.boxArt, raw.art.boxBack, raw.art.boxWell),
    bookArt: hinge(raw.bookArt, raw.art.bookBack, raw.art.bookPage),
    sampleGuide: raw.sampleGuide,
    experience: {
      version: 1,
      title: raw.demo.title,
      opening: raw.demo.opening,
      reward: raw.demo.reward,
      image: room,
      clues
    }
  };
});

/** Plate URLs the app itself serves. These are the only non-embedded images accepted. */
export const plateUrls: string[] = chapters.map(chapter => chapter.room);

export const followingChapter = (chapter: Chapter | null): Chapter | null =>
  chapter ? chapters[chapter.chapterNumber] || null : null;
