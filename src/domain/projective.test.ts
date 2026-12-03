import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { blendQuad, planeMatrix, smoothstep, type Quad } from "./projective";
import { scaleToLongEdge } from "./image";

/** Applies a CSS matrix3d (column-major) to a 2D point. */
function apply(m: number[], x: number, y: number): [number, number] {
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}

describe("planeMatrix", () => {
  it("maps a 100px square onto the approved chest quad", () => {
    const closed: Quad = [[853, 376], [1568, 385], [1508, 445], [723, 436]];
    const m = planeMatrix(closed)!;
    const corners: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100]];
    corners.forEach(([x, y], i) => {
      const [px, py] = apply(m, x, y);
      expect(px).toBeCloseTo(closed[i][0], 4);
      expect(py).toBeCloseTo(closed[i][1], 4);
    });
  });

  it("returns null for a collapsed quad", () => {
    expect(planeMatrix([[0, 0], [0, 0], [0, 0], [0, 0]])).toBeNull();
  });
});

describe("motion helpers", () => {
  it("smoothstep and quad blending hit both endpoints (property)", () => {
    const quad = fc.array(fc.tuple(fc.integer({ min: 0, max: 1672 }), fc.integer({ min: 0, max: 941 })), { minLength: 4, maxLength: 4 }) as fc.Arbitrary<Quad>;
    fc.assert(
      fc.property(quad, quad, (a, b) => {
        expect(smoothstep(0)).toBe(0);
        expect(smoothstep(1)).toBe(1);
        expect(blendQuad(a, b, 0)).toEqual(a);
        expect(blendQuad(a, b, 1)).toEqual(b);
      })
    );
  });
});

describe("scaleToLongEdge", () => {
  it("never upscales, caps the long edge and keeps the aspect ratio (property)", () => {
    const side = fc.integer({ min: 1, max: 12000 });
    fc.assert(
      fc.property(side, side, (width, height) => {
        const out = scaleToLongEdge({ width, height });
        expect(Math.max(out.width, out.height)).toBeLessThanOrEqual(Math.min(1920, Math.max(width, height)));
        expect(out.width).toBeLessThanOrEqual(width);
        expect(out.height).toBeLessThanOrEqual(height);
        // Each side is rounded to whole pixels, so allow half a pixel of drift on either side.
        const scale = Math.max(out.width, out.height) / Math.max(width, height);
        // A side never collapses below one pixel.
        if (out.width > 1) expect(Math.abs(out.width - width * scale)).toBeLessThanOrEqual(0.5 + 1e-9);
        if (out.height > 1) expect(Math.abs(out.height - height * scale)).toBeLessThanOrEqual(0.5 + 1e-9);
      })
    );
  });
});
