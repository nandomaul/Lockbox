import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { draftProblem, ExperienceError, exportFileName, parseExperience, serializeExperience } from "./experience";
import { experience } from "./arbitraries.test-utils";
import type { Experience } from "./types";

const valid = (): Experience => ({
  version: 1,
  title: "Grandma's Garden",
  opening: "Find three numbers.",
  reward: "Happy birthday!",
  image: "data:image/webp;base64,UklGRg==",
  clues: [
    { id: "a", x: 0.1, y: 0.2, title: "Pot", text: "", digit: "4", interaction: undefined as never },
    { id: "b", x: 0.5, y: 0.5, title: "Gate", text: "", digit: "2", interaction: undefined as never }
  ]
});

describe("parseExperience", () => {
  it("export then import returns the same experience (property)", () => {
    fc.assert(
      fc.property(experience, original => {
        expect(parseExperience(JSON.parse(serializeExperience(original)))).toEqual(original);
      })
    );
  });

  it("never throws anything but ExperienceError for arbitrary JSON (property)", () => {
    fc.assert(
      fc.property(fc.jsonValue(), value => {
        try {
          parseExperience(value);
        } catch (error) {
          expect(error).toBeInstanceOf(ExperienceError);
        }
      })
    );
  });

  it("never throws anything but ExperienceError for mutated valid files (property)", () => {
    const keys = ["version", "title", "opening", "reward", "image", "clues"];
    fc.assert(
      fc.property(experience, fc.constantFrom(...keys), fc.jsonValue(), (original, key, replacement) => {
        const broken = { ...original, [key]: replacement };
        try {
          const parsed = parseExperience(broken);
          expect(parsed.version).toBe(1);
        } catch (error) {
          expect(error).toBeInstanceOf(ExperienceError);
        }
      })
    );
  });

  it("fills in default interactions for prototype files without them", () => {
    const parsed = parseExperience(valid());
    expect(parsed.clues[0].interaction).toEqual({
      type: "reveal", animation: "auto", initialState: "ready", after: "", requiredItem: "", rewardItem: "", trigger: ""
    });
  });

  it("drops unknown fields", () => {
    const parsed = parseExperience({ ...valid(), script: "alert(1)" } as unknown);
    expect(parsed).not.toHaveProperty("script");
  });

  it.each([
    ["remote image URL", { image: "https://example.com/a.png" }],
    ["SVG image", { image: "data:image/svg+xml;base64,PHN2Zz4=" }],
    ["unknown schema version 4", { version: 4 }],
    ["title over 70 characters", { title: "x".repeat(71) }],
    ["more than six clues", { clues: Array.from({ length: 7 }, (_, i) => ({ id: "c" + i, x: 0.5, y: 0.5, title: "t", text: "", digit: "1" })) }],
    ["empty reward", { reward: " " }]
  ])("rejects %s", (_label, patch) => {
    expect(() => parseExperience({ ...valid(), ...patch })).toThrow(ExperienceError);
  });

  it.each([
    ["duplicate ids", (e: Experience) => { e.clues[1].id = "a"; }],
    ["unsafe id", (e: Experience) => { e.clues[0].id = "<b>"; }],
    ["position outside the photo", (e: Experience) => { e.clues[0].x = 1.2; }],
    ["two-character digit", (e: Experience) => { e.clues[0].digit = "12"; }],
    ["letter digit", (e: Experience) => { e.clues[0].digit = "a"; }],
    ["unplaced clue outside drafts", (e: Experience) => { e.clues[0].x = null; e.clues[0].y = null; }]
  ])("rejects a clue with %s", (_label, mutate) => {
    const file = valid();
    mutate(file);
    expect(() => parseExperience(file)).toThrow(ExperienceError);
  });

  it("accepts unplaced clues and app plate URLs only in drafts", () => {
    const draft = { ...valid(), image: "/assets/chapter-01/forgotten_room_room.webp" };
    draft.clues[0].x = null;
    draft.clues[0].y = null;
    expect(() => parseExperience(draft)).toThrow(ExperienceError);
    const parsed = parseExperience(draft, { allowDraft: true, allowedImageUrls: [draft.image] });
    expect(parsed.clues[0].x).toBeNull();
  });

  it("rejects an object graph the player cannot finish", () => {
    const file = valid() as unknown as { clues: Record<string, unknown>[] };
    file.clues[0].interaction = { initialState: "locked", after: "b" };
    file.clues[1].interaction = { initialState: "locked", after: "a" };
    expect(() => parseExperience(file)).toThrow(/Circular condition: “Pot” → “Gate” → “Pot”/);
  });
});

describe("draftProblem", () => {
  it("is empty for every playable experience (property)", () => {
    fc.assert(fc.property(experience, e => { expect(draftProblem(e)).toBe(""); }));
  });

  it("explains what is missing", () => {
    const draft = parseExperience(valid());
    draft.clues[1].x = null;
    draft.title = "";
    expect(draftProblem(draft)).toMatch(/Place each object/);
    draft.clues[1].x = 0.5;
    expect(draftProblem(draft)).toMatch(/title/);
  });
});

describe("exportFileName", () => {
  it("makes a safe .lockbox name", () => {
    expect(exportFileName("Grandma's Garden!")).toBe("grandma-s-garden.lockbox");
    expect(exportFileName("???")).toBe("mystery.lockbox");
  });

  it("is always a safe file name (property)", () => {
    fc.assert(fc.property(fc.string(), title => { expect(exportFileName(title)).toMatch(/^[a-z0-9-]+\.lockbox$/); }));
  });
});
