import { isPlaced, isPosition } from "./geometry";
import { interactionProblem, interactionSettings } from "./interactions";
import type { Clue, Experience } from "./types";

export const MAX_CLUES = 6;
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
export const MAX_FILE_BYTES = 17 * 1024 * 1024;
export const FILE_EXTENSION = ".lockbox";

/** Raised for any input the player or creator cannot use. Message is user-facing. */
export class ExperienceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExperienceError";
  }
}

const embeddedImage = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;

/** SVG, remote URLs and anything outside webp/jpeg/png data URLs are rejected. */
export function isEmbeddedImage(source: unknown): source is string {
  return typeof source === "string" && source.length <= MAX_FILE_BYTES && embeddedImage.test(source);
}

export interface ParseOptions {
  /** Drafts may hold unplaced or incomplete clues. */
  allowDraft?: boolean;
  /** App-served plate URLs that may stand in for an embedded image (never remote URLs). */
  allowedImageUrls?: readonly string[];
}

const isText = (value: unknown, maxLength: number): value is string =>
  typeof value === "string" && value.length <= maxLength;

/**
 * Validates untrusted `.lockbox` JSON and returns a clean copy.
 * Throws ExperienceError; never returns partially valid data.
 */
export function parseExperience(value: unknown, options: ParseOptions = {}): Experience {
  const { allowDraft = false, allowedImageUrls = [] } = options;
  const record = value as Record<string, unknown> | null;
  if (
    !record || typeof record !== "object" || record.version !== 1 ||
    !isText(record.title, 70) || !isText(record.opening, 180) || !isText(record.reward, 650) ||
    !Array.isArray(record.clues) || record.clues.length > MAX_CLUES
  ) {
    throw new ExperienceError("This file is not a supported LOCKBOX mystery.");
  }
  if (!allowDraft && (!record.title.trim() || !record.reward.trim() || !record.clues.length)) {
    throw new ExperienceError("The mystery is missing its title, clues, or final letter.");
  }
  const image = record.image;
  if (!isEmbeddedImage(image) && !(typeof image === "string" && allowedImageUrls.includes(image))) {
    throw new ExperienceError("Choose a JPG, PNG, or WebP up to 12 MB.");
  }
  const ids = new Set<string>();
  const clues = (record.clues as unknown[]).map((raw): Clue => {
    const clue = raw as Record<string, unknown> | null;
    const validId = !!clue && typeof clue.id === "string" && /^[a-z0-9-]{1,64}$/.test(clue.id) && !ids.has(clue.id);
    const coordinates = !!clue && ((isPosition(clue.x) && isPosition(clue.y)) || (allowDraft && clue.x === null && clue.y === null));
    if (
      !clue || !validId || !coordinates || !isText(clue.title, 60) || !isText(clue.text, 240) ||
      !isText(clue.digit, 1) || !/^[0-9]?$/.test(clue.digit as string)
    ) {
      throw new ExperienceError("This mystery has a clue the player cannot read.");
    }
    if (!allowDraft && (!clue.digit || !(clue.title as string).trim())) {
      throw new ExperienceError("One of the clues is incomplete.");
    }
    ids.add(clue.id as string);
    return {
      id: clue.id as string,
      x: clue.x as number | null,
      y: clue.y as number | null,
      title: clue.title as string,
      text: clue.text as string,
      digit: clue.digit as string,
      interaction: interactionSettings(clue.interaction)
    };
  });
  const issue = !allowDraft && interactionProblem(clues);
  if (issue) throw new ExperienceError(issue);
  return { version: 1, title: record.title, opening: record.opening, reward: record.reward, image: image as string, clues };
}

/** Message explaining why a draft cannot be previewed or exported, or "" when ready. */
export function draftProblem(draft: Experience): string {
  if (!draft.title.trim() || !draft.reward.trim()) return "Add a mystery title and a final letter before using Preview or Export.";
  if (!draft.clues.length) return "Add at least one clue before using Preview or Export.";
  if (draft.clues.some(clue => !isPlaced(clue))) return "Place each clue on the photo to enable Preview and Export.";
  if (draft.clues.some(clue => !clue.title.trim() || !/^[0-9]$/.test(clue.digit))) return "Give every clue a title and a lock digit.";
  return interactionProblem(draft.clues);
}

export function exportFileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mystery";
  return slug + FILE_EXTENSION;
}

export const serializeExperience = (experience: Experience): string => JSON.stringify(experience);
