import { isPlaced, isPosition } from "./geometry";
import { interactionProblem, interactionSettings } from "./interactions";
import { goalOf, goalProblem, parseGoal } from "./goal";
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
export const MIN_BRIGHTNESS = 0.4;
export const MAX_BRIGHTNESS = 1.6;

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
  const parsed: Prop = {
    asset: prop.asset,
    scale: number("scale", MIN_PROP_SCALE, MAX_PROP_SCALE),
    rotation: number("rotation", -180, 180),
    layer,
    visibility: prop.visibility === "lens" ? "lens" : "always"
  };
  // Optional lighting fields. Older builds ignore them, so they do not need a new version.
  if (typeof prop.shadow === "boolean") parsed.shadow = prop.shadow;
  if (prop.brightness !== undefined) parsed.brightness = number("brightness", MIN_BRIGHTNESS, MAX_BRIGHTNESS);
  return parsed;
}

/**
 * Lowest schema version that can represent the experience, so older builds keep opening
 * everything they can: 1 for hotspots, 2 for library objects, 3 for other goals or objects without a number.
 */
export function fileVersion(experience: Pick<Experience, "clues" | "goal">): 1 | 2 | 3 {
  if (goalOf(experience).mode !== "lock" || experience.clues.some(clue => clue.digit === "")) return 3;
  return experience.clues.some(clue => clue.prop || clue.interaction?.animation === "asset") ? 2 : 1;
}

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
    !record || typeof record !== "object" || ![1, 2, 3].includes(record.version as number) ||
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
  const version = record.version as 1 | 2 | 3;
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
    // Objects without a number exist from version 3; earlier files always numbered every object.
    if (!allowDraft && ((!clue.digit && version < 3) || !(clue.title as string).trim())) {
      throw new ExperienceError("One of the clues is incomplete.");
    }
    ids.add(clue.id as string);
    const interaction = interactionSettings(clue.interaction);
    const prop = version >= 2 && clue.prop !== undefined ? parseProp(clue.prop, knownAssets) : undefined;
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
  const experience: Experience = { version: 1, title: record.title, opening: record.opening, reward: record.reward, image: image as string, clues };
  if (version === 3 && record.goal !== undefined) {
    const goal = parseGoal(record.goal, ids);
    if (!goal) throw new ExperienceError("This mystery has a finish rule LOCKBOX cannot read.");
    if (goal.mode !== "lock") experience.goal = goal;
  }
  const issue = !allowDraft && (interactionProblem(clues) || goalProblem(experience));
  if (issue) throw new ExperienceError(issue);
  experience.version = fileVersion(experience);
  return experience;
}

/** Message explaining why a draft cannot be previewed or exported, or "" when ready. */
export function draftProblem(draft: Experience): string {
  // Broken conditions come first: the creator just made them and needs to see why.
  const conditions = interactionProblem(draft.clues);
  if (conditions) return conditions;
  if (!draft.clues.length) return "Add at least one object to play or share the mystery.";
  if (draft.clues.some(clue => !isPlaced(clue))) return "Place each object on the photo to play or share the mystery.";
  if (draft.clues.some(clue => !clue.title.trim())) return "Give every object a name.";
  if (draft.clues.some(clue => !/^[0-9]?$/.test(clue.digit))) return "A lock number is a single digit from 0 to 9.";
  const goal = goalProblem(draft);
  if (goal) return goal;
  if (!draft.title.trim() || !draft.reward.trim()) return "Add a title and a final letter to play or share the mystery.";
  return "";
}

export function exportFileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mystery";
  return slug + FILE_EXTENSION;
}

/** Writes the file with the lowest version that holds its content. */
export function serializeExperience(experience: Experience): string {
  const { goal, ...rest } = experience;
  const version = fileVersion(experience);
  return JSON.stringify(version === 3 && goal && goal.mode !== "lock" ? { ...rest, version, goal } : { ...rest, version });
}
