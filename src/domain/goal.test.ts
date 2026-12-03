import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { draftProblem, ExperienceError, fileVersion, parseExperience, serializeExperience } from "./experience";
import { goalOf, goalProblem, lockClues, parseGoal, requiredIds, requirementsMet } from "./goal";
import { availability, interactionProblem, interactionSettings, reachableOrder } from "./interactions";
import { combinationFor, evidenceCode } from "./lock";
import { experienceWithProps } from "./arbitraries.test-utils";
import type { Clue, Experience, Goal, Interaction } from "./types";

const IMAGE = "data:image/webp;base64,UklGRg==";
const clue = (id: string, digit = "", interaction: Partial<Interaction> = {}, extra: Partial<Clue> = {}): Clue => ({
  id, x: 0.5, y: 0.5, title: id, text: "", digit, interaction: interactionSettings(interaction), ...extra
});
const mystery = (clues: Clue[], goal?: Goal): Experience => ({
  version: 3, title: "T", opening: "", reward: "R", image: IMAGE, clues, ...(goal ? { goal } : {})
});

/** Note → hidden key → locked chest. No numbers. */
const gift = (goal: Goal = { mode: "unlock", target: "chest" }): Experience => mystery([
  clue("note", "", { trigger: "key" }, { text: "Look in the drawer." }),
  clue("key", "", { type: "collect", initialState: "hidden", rewardItem: "Key" }),
  clue("chest", "", { initialState: "locked", requiredItem: "Key" }, { text: "The secret." })
], goal);

describe("objects without a number", () => {
  it("are skipped by the lock and the evidence code", () => {
    const clues = [clue("a", "4"), clue("b"), clue("c", "2")];
    expect(lockClues(clues).map(item => item.id)).toEqual(["a", "c"]);
    expect(combinationFor(lockClues(clues))).toBe("42");
    expect(evidenceCode(clues, new Set(["c"]))).toBe("•2");
  });

  it("need version 3 to be shared and import from version 3 files", () => {
    const file = mystery([clue("a", "4"), clue("b")]);
    expect(fileVersion(file)).toBe(3);
    expect(parseExperience(JSON.parse(serializeExperience(file))).clues[1].digit).toBe("");
  });

  it("are rejected in version 1 and 2 files, which always numbered every object", () => {
    for (const version of [1, 2]) {
      expect(() => parseExperience({ ...mystery([clue("a", "4"), clue("b")]), version })).toThrow(/incomplete/);
    }
  });

  it("a lock needs at least one numbered object", () => {
    expect(draftProblem(mystery([clue("a"), clue("b")]))).toMatch(/Give at least one object a number/);
    expect(draftProblem(mystery([clue("a"), clue("b", "7")]))).toBe("");
  });
});

describe("completion modes", () => {
  it("lock: the numbered objects are required, others are optional", () => {
    const file = mystery([clue("a", "4"), clue("note"), clue("c", "2")]);
    expect(requiredIds(file)).toEqual(["a", "c"]);
    expect(requirementsMet(file, new Set(["a", "c"]))).toBe(true);
    expect(requirementsMet(file, new Set(["a", "note"]))).toBe(false);
  });

  it("discover: every listed object, or every object when the list is empty", () => {
    const all = mystery([clue("a"), clue("b"), clue("c")], { mode: "discover", required: [] });
    expect(requirementsMet(all, new Set(["a", "b"]))).toBe(false);
    expect(requirementsMet(all, new Set(["a", "b", "c"]))).toBe(true);
    const some = { ...all, goal: { mode: "discover" as const, required: ["b"] } };
    expect(requirementsMet(some, new Set(["b"]))).toBe(true);
  });

  it("unlock: only the final object counts, and it is reached through its conditions", () => {
    const file = gift();
    expect(goalProblem(file)).toBe("");
    expect(draftProblem(file)).toBe("");
    expect(reachableOrder(file.clues)).toEqual(["note", "key", "chest"]);
    expect(requirementsMet(file, new Set(["note", "key"]))).toBe(false);
    expect(requirementsMet(file, new Set(["chest"]))).toBe(true);
  });

  it("each mode round-trips through a version 3 file", () => {
    for (const goal of [{ mode: "unlock", target: "chest" }, { mode: "discover", required: ["note", "chest"] }, { mode: "discover", required: [] }] as Goal[]) {
      const file = gift(goal);
      const written = JSON.parse(serializeExperience(file));
      expect(written.version).toBe(3);
      expect(parseExperience(written)).toEqual(file);
    }
  });

  it("a lock goal with numbers everywhere stays a version 1 or 2 file without a goal field", () => {
    const written = JSON.parse(serializeExperience(mystery([clue("a", "1"), clue("b", "2")], { mode: "lock" })));
    expect(written.version).toBe(1);
    expect(written).not.toHaveProperty("goal");
  });
});

describe("impossible completion", () => {
  it.each([
    ["a missing final object", gift({ mode: "unlock", target: "ghost" }), /Choose the final object/],
    ["a removed required object", gift({ mode: "discover", required: ["ghost"] }), /no longer exists/]
  ])("is reported for %s", (_label, file, message) => {
    expect(goalProblem(file)).toMatch(message);
  });

  it("is reported when the final object waits on itself through a loop", () => {
    const file = mystery([
      clue("key", "", { initialState: "locked", after: "chest", rewardItem: "Key" }),
      clue("chest", "", { initialState: "locked", requiredItem: "Key" })
    ], { mode: "unlock", target: "chest" });
    expect(draftProblem(file)).toMatch(/Circular condition/);
  });

  it("rejects files whose goal cannot be read or reached", () => {
    expect(() => parseExperience({ ...gift(), goal: { mode: "win" } })).toThrow(ExperienceError);
    expect(() => parseExperience({ ...gift(), goal: { mode: "unlock", target: "ghost" } })).toThrow(ExperienceError);
    expect(parseGoal({ mode: "discover", required: ["note", "note"] }, new Set(["note"]))).toEqual({ mode: "discover", required: ["note"] });
    expect(parseGoal({ mode: "discover", required: [1] }, new Set(["note"]))).toBeNull();
  });

  // Random condition graphs plus a random goal.
  const scenario = fc.integer({ min: 1, max: 6 }).chain(count => {
    const ids = Array.from({ length: count }, (_, i) => "o" + i);
    const items = ["Key", "Coin", ""];
    const objects = fc.tuple(...ids.map(id => {
      const others = ids.filter(other => other !== id);
      const ref = others.length ? fc.constantFrom("", ...others) : fc.constant("");
      return fc.record({
        state: fc.constantFrom("ready" as const, "hidden" as const, "locked" as const),
        after: ref, trigger: ref,
        requiredItem: fc.constantFrom(...items), rewardItem: fc.constantFrom(...items),
        digit: fc.constantFrom("", "", "3")
      }).map(c => clue(id, c.digit, { initialState: c.state, after: c.after, trigger: c.trigger, requiredItem: c.requiredItem, rewardItem: c.rewardItem }));
    }));
    const goal: fc.Arbitrary<Goal> = fc.oneof(
      fc.constant({ mode: "lock" as const }),
      fc.subarray(ids).map(required => ({ mode: "discover" as const, required })),
      fc.constantFrom(...ids).map(target => ({ mode: "unlock" as const, target }))
    );
    return fc.tuple(objects, goal);
  });

  /** A player who inspects everything that becomes available. Returns what they found. */
  function play(clues: Clue[]): Set<string> {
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
    return found;
  }

  it("never accepts a mystery whose goal a player cannot reach (property)", () => {
    fc.assert(fc.property(scenario, ([clues, goal]) => {
      const file = mystery(clues, goal);
      if (draftProblem(file) === "") {
        const found = play(clues);
        expect(requirementsMet(file, found)).toBe(true);
        if (goalOf(file).mode === "lock") expect(lockClues(clues).length).toBeGreaterThan(0);
      }
    }), { numRuns: 500 });
  });

  it("accepts every reachable goal when all objects can be found and locks have a reason (property)", () => {
    fc.assert(fc.property(scenario, ([clues, goal]) => {
      const file = mystery(clues, goal);
      const lockedWithoutReason = clues.some(item => item.interaction.initialState === "locked" && !item.interaction.after && !item.interaction.requiredItem);
      const everything = play(clues).size === clues.length;
      const numbered = goal.mode !== "lock" || lockClues(clues).length > 0;
      if (everything && !lockedWithoutReason && numbered) expect(draftProblem(file)).toBe("");
    }), { numRuns: 500 });
  });

  it("interaction problems still come first (regression)", () => {
    expect(interactionProblem(gift().clues)).toBe("");
  });
});

describe("legacy files", () => {
  it("a P0/prototype version 1 file imports as a lock mystery", () => {
    const file = { version: 1, title: "Old", opening: "", reward: "R", image: IMAGE, clues: [{ id: "a", x: 0.2, y: 0.3, title: "A", text: "", digit: "5" }] };
    const parsed = parseExperience(file);
    expect(goalOf(parsed)).toEqual({ mode: "lock" });
    expect(parsed.clues[0].interaction.initialState).toBe("ready");
  });

  it("a P1 version 2 file imports unchanged; lighting fields are optional", () => {
    const file = {
      version: 2, title: "P1", opening: "", reward: "R", image: IMAGE,
      clues: [{ id: "box", x: 0.4, y: 0.6, title: "Box", text: "", digit: "4", interaction: { animation: "asset", type: "open" }, prop: { asset: "lockbox", scale: 0.3, rotation: 0, layer: 0, visibility: "always" } }]
    };
    const parsed = parseExperience(file);
    expect(parsed.version).toBe(2);
    expect(parsed.clues[0].prop).toEqual({ asset: "lockbox", scale: 0.3, rotation: 0, layer: 0, visibility: "always" });
  });

  it("a version 2 file ignores a goal field, as P1 would", () => {
    const parsed = parseExperience({ ...gift(), version: 2, clues: [clue("a", "1")], goal: { mode: "discover", required: [] } });
    expect(goalOf(parsed)).toEqual({ mode: "lock" });
  });

  it("validates object lighting", () => {
    const base = { version: 2, title: "T", opening: "", reward: "R", image: IMAGE, clues: [{ id: "box", x: 0.4, y: 0.6, title: "Box", text: "", digit: "4", prop: { asset: "lockbox", scale: 0.3, rotation: 0, layer: 0, visibility: "always", shadow: true, brightness: 0.85 } }] };
    expect(parseExperience(base).clues[0].prop).toMatchObject({ shadow: true, brightness: 0.85 });
    const bright = structuredClone(base);
    bright.clues[0].prop.brightness = 3;
    expect(() => parseExperience(bright)).toThrow(ExperienceError);
  });

  it("version 2 and 3 files round-trip (property)", () => {
    fc.assert(fc.property(experienceWithProps, fc.boolean(), (original, numberless) => {
      const file: Experience = numberless
        ? { ...original, clues: original.clues.map((item, index) => (index === 0 ? item : { ...item, digit: "" })), goal: { mode: "discover", required: [] } }
        : original;
      const parsed = parseExperience(JSON.parse(serializeExperience(file)));
      expect(parsed).toEqual({ ...file, version: fileVersion(file) });
    }));
  });
});
