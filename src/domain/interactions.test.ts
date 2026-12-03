import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { availability, interactionProblem, interactionSettings } from "./interactions";
import type { Clue, Interaction } from "./types";

const clue = (id: string, interaction: Partial<Interaction> = {}): Clue => ({
  id, x: 0.5, y: 0.5, title: id, text: "", digit: "1", interaction: interactionSettings(interaction)
});

describe("interactionSettings", () => {
  it("always returns a complete, bounded record (property)", () => {
    fc.assert(
      fc.property(fc.anything(), value => {
        const settings = interactionSettings(value);
        expect(Object.keys(settings).sort()).toEqual(["after", "animation", "initialState", "requiredItem", "rewardItem", "trigger", "type"]);
        expect(settings.requiredItem.length).toBeLessThanOrEqual(40);
        expect(settings.after.length).toBeLessThanOrEqual(64);
      })
    );
  });

  it("is idempotent (property)", () => {
    fc.assert(fc.property(fc.anything(), value => { expect(interactionSettings(interactionSettings(value))).toEqual(interactionSettings(value)); }));
  });
});

describe("availability", () => {
  const clues = [
    clue("key", { rewardItem: "Brass key" }),
    clue("box", { initialState: "locked", requiredItem: "brass KEY " }),
    clue("note", { initialState: "locked", after: "box", trigger: "secret" }),
    clue("secret", { initialState: "hidden" })
  ];

  it("gates objects behind items, order and triggers", () => {
    const none = new Set<string>();
    expect(availability(clues[1], clues, none)).toMatchObject({ visible: true, ready: false, reason: "Find brass KEY to inspect this object." });
    expect(availability(clues[1], clues, new Set(["key"])).ready).toBe(true);
    expect(availability(clues[2], clues, new Set(["key"]))).toMatchObject({ ready: false, reason: "Inspect box first." });
    expect(availability(clues[3], clues, new Set(["key", "box"])).visible).toBe(false);
    expect(availability(clues[3], clues, new Set(["key", "box", "note"])).ready).toBe(true);
    expect(interactionProblem(clues)).toBe("");
  });

  it("reports self references, missing targets and unreachable objects", () => {
    expect(interactionProblem([clue("a", { after: "a" })])).toMatch(/existing object/);
    expect(interactionProblem([clue("a", { trigger: "ghost" })])).toMatch(/existing object/);
    expect(interactionProblem([clue("a", { initialState: "locked" })])).toMatch(/Set a requirement/);
    expect(interactionProblem([clue("a", { initialState: "hidden" })])).toMatch(/cannot be reached/);
  });

  it("a chain of 'after' links is always solvable in order (property)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 6 }), count => {
        const chain = Array.from({ length: count }, (_, i) => clue("c" + i, i ? { initialState: "locked", after: "c" + (i - 1) } : {}));
        expect(interactionProblem(chain)).toBe("");
        const found = new Set<string>();
        for (const item of chain) {
          expect(availability(item, chain, found).ready).toBe(true);
          found.add(item.id);
        }
      })
    );
  });
});
