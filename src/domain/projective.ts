export type Quad = [number, number][];

export const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/**
 * CSS matrix3d() that maps a 100px square onto a photographed quadrilateral
 * (corner order: top-left, top-right, bottom-right, bottom-left).
 * Returns null for a degenerate quad.
 */
export function planeMatrix(corners: Quad): number[] | null {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(determinant) < 1) return null;
  const g = (sx * dy2 - dx2 * sy) / determinant;
  const h = (dx1 * sy - sx * dy1) / determinant;
  const a = (x1 - x0 + g * x1) / 100;
  const b = (x3 - x0 + h * x3) / 100;
  const d = (y1 - y0 + g * y1) / 100;
  const e = (y3 - y0 + h * y3) / 100;
  return [a, d, 0, g / 100, b, e, 0, h / 100, 0, 0, 1, 0, x0, y0, 0, 1];
}

/** Linear blend between two quads, `progress` 0..1. */
export const blendQuad = (from: Quad, to: Quad, progress: number): Quad =>
  from.map((point, index) => point.map((value, axis) => value + progress * (to[index][axis] - value))) as Quad;
