import fc from "fast-check";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ExperienceError, fileVersion, parseExperience, serializeExperience } from "./experience";
import { canRedo, canUndo, createHistory, record, redo, undo } from "./history";
import { availability, interactionProblem, interactionSettings, inventoryItems, reachableOrder } from "./interactions";
import { ASSET_IDS, assetPaths, LIBRARY } from "./library";
import { experienceWithProps } from "./arbitraries.test-utils";
import type { Clue, Experience, Interaction } from "./types";

const clue = (id: string, interaction: Partial<Interaction> = {}, extra: Partial<Clue> = {}): Clue => ({
  id, x: 0.5, y: 0.5, title: id, text: "", digit: "1", interaction: interactionSettings(interaction), ...extra
});

/** The acceptance scenario: a hidden key that unlocks an animated box holding a secret message. */
const boxAndKey = (): Experience => ({
  version: 2,
  title: "Sam's Birthday Box",
  opening: "",
  reward: "Happy birthday!",
  image: "data:image/webp;base64,UklGRg==",
  clues: [
    clue("box", { type: "open", animation: "asset", initialState: "locked", requiredItem: "Brass key" },
      { text: "The treasure is under the stair.", digit: "4", prop: { asset: "lockbox", scale: 0.3, rotation: 0, layer: 0, visibility: "always" } }),
    clue("key", { type: "collect", rewardItem: "Brass key" },
      { digit: "2", prop: { asset: "brass-key", scale: 0.08, rotation: 15, layer: 1, visibility: "lens" } })
  ]
});

describe("object library", () => {
  it("has unique ids and files that exist in public/assets", () => {
    expect(new Set(ASSET_IDS).size).toBe(ASSET_IDS.length);
    for (const asset of LIBRARY) {
      expect(asset.aspect).toBeGreaterThan(0);
      for (const file of assetPaths(asset)) expect(fs.existsSync(path.resolve("public/assets", file)), file).toBe(true);
      if (asset.frames) {
        expect(asset.frames.times).toHaveLength(asset.frames.paths.length);
        expect([...asset.frames.times].sort((a, b) => a - b)).toEqual(asset.frames.times);
      }
    }
  });
});

describe(".lockbox version 2", () => {
  it("export then import keeps every placed object (property)", () => {
    fc.assert(
      fc.property(experienceWithProps, original => {
        expect(parseExperience(JSON.parse(serializeExperience(original)))).toEqual(original);
      })
    );
  });

  it("writes version 1 whenever no object uses library artwork (property)", () => {
    fc.assert(
      fc.property(experienceWithProps, original => {
        const written = JSON.parse(serializeExperience(original));
        expect(written.version).toBe(original.clues.some(item => item.prop) ? 2 : 1);
      })
    );
  });

  it("accepts the box-and-key mystery and keeps its objects", () => {
    const parsed = parseExperience(JSON.parse(JSON.stringify(boxAndKey())));
    expect(parsed.version).toBe(2);
    expect(parsed.clues.map(item => item.prop?.asset)).toEqual(["lockbox", "brass-key"]);
    expect(fileVersion(parsed)).toBe(2);
  });

  it("ignores artwork in version 1 files, as the prototype would", () => {
    const file = { ...boxAndKey(), version: 1 };
    const parsed = parseExperience(file);
    expect(parsed.version).toBe(1);
    expect(parsed.clues.every(item => !item.prop)).toBe(true);
    expect(parsed.clues[0].interaction.animation).toBe("auto");
  });

  it.each([
    ["an unknown asset", { asset: "dragon" }],
    ["a size below 2%", { scale: 0.001 }],
    ["a size above the photo", { scale: 1.5 }],
    ["an angle outside ±180°", { rotation: 270 }],
    ["a fractional layer", { layer: 1.5 }],
    ["a non-numeric size", { scale: "big" }]
  ])("rejects an object with %s", (_label, patch) => {
    const file = boxAndKey() as unknown as { clues: { prop: Record<string, unknown> }[] };
    file.clues[0].prop = { ...file.clues[0].prop, ...patch };
    expect(() => parseExperience(file)).toThrow(ExperienceError);
  });

  it("never throws anything but ExperienceError for mutated props (property)", () => {
    fc.assert(
      fc.property(fc.jsonValue(), replacement => {
        const file = boxAndKey() as unknown as { clues: Record<string, unknown>[] };
        file.clues[1].prop = replacement;
        try {
          parseExperience(file);
        } catch (error) {
          expect(error).toBeInstanceOf(ExperienceError);
        }
      })
    );
  });
});

describe("conditions", () => {
  it("solves the box-and-key mystery only in order", () => {
    const { clues } = boxAndKey();
    expect(interactionProblem(clues)).toBe("");
    expect(reachableOrder(clues)).toEqual(["key", "box"]);
    expect(availability(clues[0], clues, new Set()).reason).toBe("Find Brass key to inspect this object.");
    expect(inventoryItems(clues, new Set(["key"]))).toEqual(["Brass key"]);
  });

  it("names a circular condition", () => {
    const clues = [clue("a", { initialState: "locked", after: "b" }), clue("b", { initialState: "locked", requiredItem: "Coin" }), clue("c", { rewardItem: "Coin", initialState: "locked", after: "a" })];
    expect(interactionProblem(clues)).toBe("Circular condition: “a” → “b” → “c” → “a”. One of them has to be available first.");
  });

  it("reports items no object gives and hidden objects nothing reveals", () => {
    expect(interactionProblem([clue("box", { initialState: "locked", requiredItem: "Key" })])).toMatch(/No object gives “Key”/);
    expect(interactionProblem([clue("box", { initialState: "locked", requiredItem: "Key", rewardItem: "Key" })])).toMatch(/No object gives/);
    expect(interactionProblem([clue("a"), clue("b", { initialState: "hidden" })])).toMatch(/Nothing reveals the hidden object “b”/);
  });

  // Random condition graphs over existing objects, without self references.
  const graph = fc.integer({ min: 1, max: 6 }).chain(count => {
    const ids = Array.from({ length: count }, (_, i) => "o" + i);
    const items = ["Key", "Coin", ""];
    return fc.tuple(...ids.map(id => {
      const others = ids.filter(other => other !== id);
      const ref = others.length ? fc.constantFrom("", ...others) : fc.constant("");
      return fc.record({
        initialState: fc.constantFrom("ready" as const, "hidden" as const, "locked" as const),
        after: ref,
        trigger: ref,
        requiredItem: fc.constantFrom(...items),
        rewardItem: fc.constantFrom(...items)
      }).map(config => clue(id, config));
    }));
  });

  /** A player who inspects anything available until nothing new opens. */
  function simulate(clues: Clue[]): boolean {
    const found = new Set<string>();
    for (let progress = true; progress;) {
      progress = false;
      for (const item of clues) {
        if (!found.has(item.id) && availability(item, clues, found).ready) {
          found.add(item.id);
          progress = true;
        }
      }
    }
    return found.size === clues.length;
  }

  it("never accepts a mystery a player cannot finish (property)", () => {
    fc.assert(fc.property(graph, clues => {
      if (interactionProblem(clues) === "") expect(simulate(clues)).toBe(true);
    }), { numRuns: 400 });
  });

  it("accepts every finishable mystery whose locked objects have a requirement (property)", () => {
    fc.assert(fc.property(graph, clues => {
      const lockedWithoutReason = clues.some(item => item.interaction.initialState === "locked" && !item.interaction.after && !item.interaction.requiredItem);
      if (simulate(clues) && !lockedWithoutReason) expect(interactionProblem(clues)).toBe("");
    }), { numRuns: 400 });
  });
});

describe("undo history", () => {
  const values = fc.array(fc.integer(), { minLength: 1, maxLength: 80 });

  it("undo walks back through recorded states and redo walks forward (property)", () => {
    fc.assert(fc.property(fc.integer(), values, (first, later) => {
      let history = createHistory(first);
      const states = [first];
      for (const value of later) {
        const next = record(history, value);
        if (next !== history) states.push(value);
        history = next;
      }
      const kept = states.slice(-61);
      for (let i = kept.length - 1; i > 0; i -= 1) {
        expect(history.present).toBe(kept[i]);
        history = undo(history);
      }
      expect(history.present).toBe(kept[0]);
      expect(canUndo(history)).toBe(false);
      for (let i = 1; i < kept.length; i += 1) {
        history = redo(history);
        expect(history.present).toBe(kept[i]);
      }
      expect(canRedo(history)).toBe(false);
    }));
  });

  it("a new change after undo clears redo, and identical states are not recorded", () => {
    let history = record(record(createHistory(1), 2), 3);
    history = undo(history);
    expect(canRedo(history)).toBe(true);
    history = record(history, 9);
    expect(canRedo(history)).toBe(false);
    expect(record(history, 9)).toBe(history);
  });
});
