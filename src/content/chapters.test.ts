import { describe, expect, it } from "vitest";
import { chapters } from "./chapters";
import { blankTemplate, chapterTemplate, objectFromAsset } from "./templates";
import { draftProblem, parseExperience, serializeExperience } from "../domain/experience";
import { combinationFor } from "../domain/lock";
import { LIBRARY } from "../domain/library";

// Regression: the three original chapters keep their content, combinations and templates.
describe("original chapters", () => {
  it("keep their titles and combinations", () => {
    expect(chapters.map(chapter => [chapter.experience.title, combinationFor(chapter.experience.clues)])).toEqual([
      ["The Forgotten Room", "731"],
      ["The Lost Archive", "482"],
      ["The Last Hour", "619"]
    ]);
  });

  it.each(chapters.map(chapter => [chapter.experience.title, chapter] as const))("%s is a valid version 1 mystery and template", (_title, chapter) => {
    expect(draftProblem(chapter.experience)).toBe("");
    const template = chapterTemplate(chapter);
    expect(draftProblem(template)).toBe("");
    const portable = { ...template, image: "data:image/webp;base64,UklGRg==" };
    const written = JSON.parse(serializeExperience(portable));
    expect(written.version).toBe(1);
    expect(parseExperience(written)).toEqual(portable);
  });

  it("The Last Hour template keeps the clock first", () => {
    const template = chapterTemplate(chapters[2]);
    expect(template.clues.filter(clue => clue.interaction.after === "clock").map(clue => clue.id)).toEqual(["scope", "chart"]);
  });
});

describe("studio templates", () => {
  it("a blank template keeps the photo and has no objects", () => {
    expect(blankTemplate("data:image/webp;base64,AA==")).toMatchObject({ clues: [], title: "", image: "data:image/webp;base64,AA==" });
  });

  it.each(LIBRARY.map(asset => [asset.name, asset.id] as const))("%s starts with its default behaviour", (_name, id) => {
    const asset = LIBRARY.find(item => item.id === id)!;
    const object = objectFromAsset(id, { x: 0.25, y: 0.75 }, 3);
    expect(object).toMatchObject({ x: 0.25, y: 0.75, title: asset.name, prop: { asset: id, layer: 3, scale: asset.scale } });
    expect(object.interaction.type).toBe(asset.type);
    expect(object.interaction.animation).toBe(asset.motion === "none" ? "auto" : "asset");
    expect(object.prop!.visibility).toBe(asset.lensOnly ? "lens" : "always");
  });
});

describe("ready-made template", () => {
  it("is valid, needs no numbers and is solved in the intended order", async () => {
    const { showcaseTemplate } = await import("./templates");
    const { reachableOrder } = await import("../domain/interactions");
    const { goalOf } = await import("../domain/goal");
    const template = showcaseTemplate();
    expect(draftProblem(template)).toBe("");
    expect(template.clues.every(clue => clue.digit === "")).toBe(true);
    expect(goalOf(template)).toEqual({ mode: "unlock", target: "gift-chest" });
    expect(reachableOrder(template.clues)).toEqual(["gift-notebook", "gift-key", "gift-chest"]);
    expect(template.clues.every(clue => clue.prop?.shadow)).toBe(true);
    const portable = { ...template, image: "data:image/webp;base64,UklGRg==" };
    expect(parseExperience(JSON.parse(serializeExperience(portable)))).toEqual(portable);
  });
});
