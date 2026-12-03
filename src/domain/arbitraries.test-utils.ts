import fc from "fast-check";
import type { Clue, Experience } from "./types";

export const unit = fc.double({ min: 0, max: 1, noNaN: true, noDefaultInfinity: true });
export const digit = fc.constantFrom(..."0123456789".split(""));
const id = fc.stringMatching(/^[a-z0-9-]{1,12}$/);
const text = (max: number) => fc.string({ maxLength: max });
const nonBlank = (max: number) => text(max).filter(value => value.trim().length > 0);

export const image = fc
  .base64String({ minLength: 4, maxLength: 64 })
  .filter(value => value.length > 0)
  .map(data => "data:image/webp;base64," + data);

/** A playable experience: unique ids, placed clues, no interaction conditions. */
export const experience: fc.Arbitrary<Experience> = fc
  .uniqueArray(id, { minLength: 1, maxLength: 6 })
  .chain(ids =>
    fc.record({
      version: fc.constant(1 as const),
      title: nonBlank(70),
      opening: text(180),
      reward: nonBlank(650),
      image,
      clues: fc.tuple(
        ...ids.map(clueId =>
          fc.record({
            id: fc.constant(clueId),
            x: unit,
            y: unit,
            title: nonBlank(60),
            text: text(240),
            digit,
            interaction: fc.constant({
              type: "reveal", animation: "auto", initialState: "ready",
              after: "", requiredItem: "", rewardItem: "", trigger: ""
            } as Clue["interaction"])
          })
        )
      )
    })
  );

import { ASSET_IDS } from "./library";
import type { Prop } from "./types";

export const prop: fc.Arbitrary<Prop> = fc.record({
  asset: fc.constantFrom(...ASSET_IDS),
  scale: fc.double({ min: 0.02, max: 1, noNaN: true }),
  rotation: fc.integer({ min: -180, max: 180 }),
  layer: fc.integer({ min: 0, max: 99 }),
  visibility: fc.constantFrom("always" as const, "lens" as const)
});

/** A playable experience where some objects carry library artwork (schema version 2). */
export const experienceWithProps: fc.Arbitrary<Experience> = experience.chain(base =>
  fc.tuple(...base.clues.map(() => fc.option(prop, { nil: undefined }))).map(props => {
    const clues = base.clues.map((clue, index) => (props[index] ? { ...clue, prop: props[index] } : clue));
    const next: Experience = { ...base, clues };
    next.version = clues.some(clue => clue.prop) ? 2 : 1;
    return next;
  })
);
