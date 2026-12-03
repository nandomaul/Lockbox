import { isPlaced, isPosition } from "./geometry";
import { interactionProblem, interactionSettings } from "./interactions";
import { ASSET_IDS } from "./library";
import type { Clue, Experience, Prop } from "./types";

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
  /** Library asset ids a version 2 prop may use. */
  knownAssets?: readonly string[];
}

export const MIN_PROP_SCALE = 0.02;
export const MAX_PROP_SCALE = 1;
export const MAX_LAYER = 99;

/** Validates a version 2 prop. Throws ExperienceError. */
function parseProp(value: unknown, knownAssets: readonly string[]): Prop {
  const prop = value as Record<string, unknown> | null;
  if (!prop || typeof prop !== "object" || typeof prop.asset !== "string" || !knownAssets.includes(prop.asset)) {
    throw new ExperienceError("This mystery uses an object that is not in the LOCKBOX library.");
  }
  const number = (key: string, min: number, max: number): number => {
    const raw = prop[key];
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < min || raw > max) {
      throw new ExperienceError("This mystery has an object with an invalid size, angle or layer.");
    }
    return raw;
  };
  const layer = number("layer", 0, MAX_LAYER);
  if (!Number.isInteger(layer)) throw new ExperienceError("This mystery has an object with an invalid size, angle or layer.");
  return {
    asset: prop.asset,
    scale: number("scale", MIN_PROP_SCALE, MAX_PROP_SCALE),
    rotation: number("rotation", -180, 180),
    layer,
    visibility: prop.visibility === "lens" ? "lens" : "always"
  };
}

/** Lowest schema version that can represent the experience, so plain hotspot files stay version 1. */
export const fileVersion = (experience: Pick<Experience, "clues">): 1 | 2 =>
  experience.clues.some(clue => clue.prop || clue.interaction?.animation === "asset") ? 2 : 1;

const isText = (value: unknown, maxLength: number): value is string =>
  typeof value === "string" && value.length <= maxLength;

/**
 * Validates untrusted `.lockbox` JSON and returns a clean copy.
 * Throws ExperienceError; never returns partially valid data.
 */
export function parseExperience(value: unknown, options: ParseOptions = {}): Experience {
  const { allowDraft = false, allowedImageUrls = [], knownAssets = ASSET_IDS } = options;
  const record = value as Record<string, unknown> | null;
  if (
    !record || typeof record !== "object" || (record.version !== 1 && record.version !== 2) ||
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
    const interaction = interactionSettings(clue.interaction);
    const prop = record.version === 2 && clue.prop !== undefined ? parseProp(clue.prop, knownAssets) : undefined;
    // Object animations need artwork; version 1 files never have any.
    if (interaction.animation === "asset" && !prop) interaction.animation = "auto";
    const parsed: Clue = {
      id: clue.id as string,
      x: clue.x as number | null,
      y: clue.y as number | null,
      title: clue.title as string,
      text: clue.text as string,
      digit: clue.digit as string,
      interaction
    };
    if (prop) parsed.prop = prop;
    return parsed;
  });
  const issue = !allowDraft && interactionProblem(clues);
  if (issue) throw new ExperienceError(issue);
  const experience: Experience = { version: 1, title: record.title, opening: record.opening, reward: record.reward, image: image as string, clues };
  experience.version = fileVersion(experience);
  return experience;
}

/** Message explaining why a draft cannot be previewed or exported, or "" when ready. */
export function draftProblem(draft: Experience): string {
  // Broken conditions come first: the creator just made them and needs to see why.
  const conditions = interactionProblem(draft.clues);
  if (conditions) return conditions;
  if (!draft.clues.length) return "Add at least one object before using Preview or Export.";
  if (draft.clues.some(clue => !isPlaced(clue))) return "Place each clue on the photo to enable Preview and Export.";
  if (draft.clues.some(clue => !clue.title.trim() || !/^[0-9]$/.test(clue.digit))) return "Give every clue a title and a lock digit.";
  if (!draft.title.trim() || !draft.reward.trim()) return "Add a mystery title and a final letter before using Preview or Export.";
  return "";
}

export function exportFileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mystery";
  return slug + FILE_EXTENSION;
}

/** Writes the file with the lowest version that holds its content. */
export const serializeExperience = (experience: Experience): string =>
  JSON.stringify({ ...experience, version: fileVersion(experience) });
