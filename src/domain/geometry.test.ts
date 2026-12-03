import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fitImage, isLit, parseObjectPosition, toImage, toSurface } from "./geometry";
import { unit } from "./arbitraries.test-utils";

const size = fc.record({ width: fc.integer({ min: 1, max: 4000 }), height: fc.integer({ min: 1, max: 4000 }) });
const fit = fc.constantFrom("cover" as const, "contain" as const);
const align = fc.record({ x: unit, y: unit });

describe("fitImage", () => {
  it("letterboxes a wide plate inside a tall surface", () => {
    expect(fitImage({ width: 1672, height: 941 }, { width: 836, height: 900 }, "contain")).toEqual({
      x: 0, y: (900 - 470.5) / 2, width: 836, height: 470.5
    });
  });

  it("returns null until the image and surface have a size", () => {
    expect(fitImage({ width: 0, height: 0 }, { width: 10, height: 10 }, "cover")).toBeNull();
    expect(fitImage({ width: 10, height: 10 }, { width: 0, height: 10 }, "cover")).toBeNull();
  });

  it("keeps the image aspect ratio for any surface (property)", () => {
    fc.assert(
      fc.property(size, size, fit, align, (natural, surface, mode, position) => {
        const box = fitImage(natural, surface, mode, position)!;
        expect(box.width / box.height).toBeCloseTo(natural.width / natural.height, 6);
      })
    );
  });

  it("contain stays inside the surface and cover always covers it (property)", () => {
    fc.assert(
      fc.property(size, size, align, (natural, surface, position) => {
        const inner = fitImage(natural, surface, "contain", position)!;
        expect(inner.x).toBeGreaterThanOrEqual(-1e-6);
        expect(inner.y).toBeGreaterThanOrEqual(-1e-6);
        expect(inner.x + inner.width).toBeLessThanOrEqual(surface.width + 1e-6);
        expect(inner.y + inner.height).toBeLessThanOrEqual(surface.height + 1e-6);
        const outer = fitImage(natural, surface, "cover", position)!;
        expect(outer.x).toBeLessThanOrEqual(1e-6);
        expect(outer.y).toBeLessThanOrEqual(1e-6);
        expect(outer.x + outer.width).toBeGreaterThanOrEqual(surface.width - 1e-6);
        expect(outer.y + outer.height).toBeGreaterThanOrEqual(surface.height - 1e-6);
      })
    );
  });
});

describe("hotspot coordinates", () => {
  it("round-trip between image and surface space at any screen size (property)", () => {
    fc.assert(
      fc.property(size, size, fit, unit, unit, (natural, surface, mode, x, y) => {
        const box = fitImage(natural, surface, mode)!;
        const back = toImage(box, toSurface(box, { x, y }));
        expect(back).not.toBeNull();
        expect(back!.x).toBeCloseTo(x, 6);
        expect(back!.y).toBeCloseTo(y, 6);
      })
    );
  });

  it("points outside the displayed image are not placeable", () => {
    const box = { x: 10, y: 20, width: 100, height: 50 };
    expect(toImage(box, { x: 5, y: 30 })).toBeNull();
    expect(toImage(box, { x: 50, y: 71 })).toBeNull();
    expect(toImage(box, { x: 60, y: 45 })).toEqual({ x: 0.5, y: 0.5 });
  });

  it("keep the same relative place after a resize (property)", () => {
    fc.assert(
      fc.property(size, size, size, unit, unit, (natural, first, second, x, y) => {
        const a = fitImage(natural, first, "contain")!;
        const b = fitImage(natural, second, "contain")!;
        const pa = toSurface(a, { x, y });
        const pb = toSurface(b, { x, y });
        expect((pa.x - a.x) / a.width).toBeCloseTo((pb.x - b.x) / b.width, 6);
        expect((pa.y - a.y) / a.height).toBeCloseTo((pb.y - b.y) / b.height, 6);
      })
    );
  });
});

describe("Ghost Lens hit test", () => {
  it("lights the centre and not beyond 71% of the radius", () => {
    expect(isLit({ x: 0, y: 0 }, { x: 0, y: 0 }, 100)).toBe(true);
    expect(isLit({ x: 0, y: 0 }, { x: 71, y: 0 }, 100)).toBe(true);
    expect(isLit({ x: 0, y: 0 }, { x: 72, y: 0 }, 100)).toBe(false);
  });

  it("is symmetric and scale invariant (property)", () => {
    const p = fc.record({ x: fc.double({ min: -2000, max: 2000, noNaN: true }), y: fc.double({ min: -2000, max: 2000, noNaN: true }) });
    fc.assert(
      fc.property(p, p, fc.double({ min: 1, max: 400, noNaN: true }), fc.integer({ min: 1, max: 8 }), (a, b, r, k) => {
        expect(isLit(a, b, r)).toBe(isLit(b, a, r));
        const scaled = (q: { x: number; y: number }) => ({ x: q.x * k, y: q.y * k });
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (Math.abs(d - r * 0.71) > 1e-6) expect(isLit(scaled(a), scaled(b), r * k)).toBe(isLit(a, b, r));
      })
    );
  });
});

describe("parseObjectPosition", () => {
  it("reads percentages and centres anything else", () => {
    expect(parseObjectPosition("25% 100%")).toEqual({ x: 0.25, y: 1 });
    expect(parseObjectPosition("center")).toEqual({ x: 0.5, y: 0.5 });
  });
});
