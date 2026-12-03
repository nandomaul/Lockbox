import { chapters, type Chapter } from "./chapters";
import { interactionSettings, sampleTypes } from "../domain/interactions";
import { libraryAsset } from "../domain/library";
import type { Clue, Experience, Point } from "../domain/types";

/** A chapter sample as an editable draft, with its original animations selected. */
export function chapterTemplate(chapter: Chapter): Experience {
  const experience = structuredClone(chapter.experience);
  for (const clue of experience.clues) {
    const after = chapter.id === "last-hour" && clue.id !== "clock" ? "clock" : "";
    clue.interaction = interactionSettings({
      type: sampleTypes[chapter.id][clue.id],
      animation: "chapter",
      initialState: after ? "locked" : "ready",
      after
    });
  }
  return experience;
}

/** An empty mystery on the given photo. */
export const blankTemplate = (image: string): Experience => ({
  version: 1,
  title: "",
  opening: "",
  reward: "",
  image,
  clues: []
});

export const TEMPLATE_BLANK = "blank";

export const templateOptions = (): [string, string][] => [
  [TEMPLATE_BLANK, "Blank mystery (keep photo)"],
  ...chapters.map((chapter): [string, string] => [chapter.id, "Chapter " + chapter.chapterNumber + " · " + chapter.experience.title])
];

let sequence = 0;
export const newClueId = (): string => "clue-" + Date.now().toString(36) + "-" + ++sequence;

/** A new object made from a library asset, centred on `at`, with the asset's default behaviour. */
export function objectFromAsset(assetId: string, at: Point, layer: number): Clue {
  const asset = libraryAsset(assetId);
  if (!asset) throw new Error("Unknown library asset " + assetId);
  return {
    id: newClueId(),
    x: Number(at.x.toFixed(5)),
    y: Number(at.y.toFixed(5)),
    title: asset.name,
    text: "",
    digit: "0",
    interaction: interactionSettings({
      type: asset.type,
      animation: asset.motion === "none" ? "auto" : "asset",
      rewardItem: asset.rewardItem ?? ""
    }),
    prop: { asset: asset.id, scale: asset.scale, rotation: 0, layer, visibility: asset.lensOnly ? "lens" : "always" }
  };
}
