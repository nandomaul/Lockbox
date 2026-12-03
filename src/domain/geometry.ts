import type { Box, Fit, Point, Size } from "./types";

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

/**
 * Where an image of `natural` size lands inside a `surface` once object-fit
 * scaling and object-position offsets are applied. All hotspot coordinates are
 * normalised against this box, so they survive any resize, crop or letterbox.
 */
export function fitImage(natural: Size, surface: Size, fit: Fit, align: Point = { x: 0.5, y: 0.5 }): Box | null {
  if (!surface.width || !surface.height || !natural.width || !natural.height) return null;
  const scaleX = surface.width / natural.width;
  const scaleY = surface.height / natural.height;
  const scale = fit === "cover" ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
  const width = natural.width * scale;
  const height = natural.height * scale;
  return { x: (surface.width - width) * align.x, y: (surface.height - height) * align.y, width, height };
}

/** Reads a CSS `object-position` value such as "50% 40%". Non-percentages centre. */
export function parseObjectPosition(value: string): Point {
  const [horizontal, vertical] = value.split(" ");
  const align = (part: string | undefined): number => (part?.endsWith("%") ? parseFloat(part) / 100 : 0.5);
  return { x: align(horizontal), y: align(vertical) };
}

/** Normalised image point to surface pixels. */
export const toSurface = (box: Box, point: Point): Point => ({
  x: box.x + point.x * box.width,
  y: box.y + point.y * box.height
});

/** Surface pixels to a normalised image point, or null outside the image. */
export function toImage(box: Box, point: Point): Point | null {
  const x = (point.x - box.x) / box.width;
  const y = (point.y - box.y) / box.height;
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
  return { x, y };
}

export const isPosition = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;

export const isPlaced = (clue: { x: unknown; y: unknown }): clue is { x: number; y: number } =>
  isPosition(clue.x) && isPosition(clue.y);

/** Ghost Lens hit test: is the clue inside the lit area? Distances are in surface pixels. */
export function isLit(center: Point, clue: Point, radius: number): boolean {
  return Math.hypot(center.x - clue.x, center.y - clue.y) <= radius * 0.71;
}
