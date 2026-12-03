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

/** An empty mystery on the given photo. The player wins by finding every object until the creator chooses otherwise. */
export const blankTemplate = (image: string): Experience => ({
  version: 3,
  title: "",
  opening: "",
  reward: "",
  image,
  clues: [],
  goal: { mode: "discover", required: [] }
});

export const TEMPLATE_BLANK = "blank";
export const TEMPLATE_SHOWCASE = "gift-in-the-archive";

/**
 * The ready-to-play Creator Studio template: a notebook points to a key hidden in the open drawer,
 * the key opens the chest, and the chest holds the secret. No numbers, no lock: opening the chest wins.
 */
export function showcaseTemplate(): Experience {
  const room = chapters[1].room;
  const prop = (asset: string, scale: number, layer: number, extra: Partial<NonNullable<Clue["prop"]>> = {}) =>
    ({ asset, scale, rotation: 0, layer, visibility: "always" as const, shadow: true, brightness: 1, ...extra });
  return {
    version: 3,
    title: "A Gift in the Archive",
    opening: "Someone left a locked chest on the archive desk. Find out what is inside.",
    reward: "Happy birthday! Your real present is waiting in the hall cupboard. Love, Mira",
    image: room,
    goal: { mode: "unlock", target: "gift-chest" },
    clues: [
      {
        id: "gift-notebook", x: 0.335, y: 0.735, digit: "",
        title: "The green notebook",
        text: "I left the key in the drawer that is still open. Bring the light close, it hides in the dark.",
        interaction: interactionSettings({ type: "read", animation: "asset", trigger: "gift-key" }),
        prop: prop("notebook", 0.13, 1, { rotation: -6, brightness: 0.92 })
      },
      {
        id: "gift-key", x: 0.212, y: 0.548, digit: "",
        title: "The brass key",
        text: "",
        interaction: interactionSettings({ type: "collect", initialState: "hidden", rewardItem: "Brass key" }),
        prop: prop("brass-key", 0.042, 2, { rotation: -14, visibility: "lens", brightness: 0.95 })
      },
      {
        id: "gift-chest", x: 0.705, y: 0.672, digit: "",
        title: "The locked chest",
        text: "Inside, under a folded map, a card in Mira's hand: “Look in the hall cupboard.”",
        interaction: interactionSettings({ type: "open", animation: "asset", initialState: "locked", requiredItem: "Brass key" }),
        prop: prop("lockbox", 0.2, 0, { brightness: 0.86 })
      }
    ]
  };
}

export const templateOptions = (): [string, string][] => [
  [TEMPLATE_SHOWCASE, "Ready-made: A Gift in the Archive"],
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
    digit: "",
    interaction: interactionSettings({
      type: asset.type,
      animation: asset.motion === "none" ? "auto" : "asset",
      rewardItem: asset.rewardItem ?? ""
    }),
    prop: {
      asset: asset.id, scale: asset.scale, rotation: 0, layer, visibility: asset.lensOnly ? "lens" : "always",
      shadow: Boolean(asset.ground), brightness: 1
    }
  };
}
