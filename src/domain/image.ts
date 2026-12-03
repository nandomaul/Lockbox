import type { Size } from "./types";

export const MAX_LONG_EDGE = 1920;

/** Scales `size` down so its longest side is at most `max`. Never upscales. */
export function scaleToLongEdge(size: Size, max = MAX_LONG_EDGE): Size {
  const longest = Math.max(size.width, size.height);
  if (longest <= max) return { width: size.width, height: size.height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(size.width * scale)), height: Math.max(1, Math.round(size.height * scale)) };
}

export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
