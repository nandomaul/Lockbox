import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { emptyStory, parseStory, recordProgress } from "./story";

const chapters = [
  { id: "forgotten-room", clueIds: ["clock", "book", "frame"] },
  { id: "lost-archive", clueIds: ["drawer", "lens", "plan"] },
  { id: "last-hour", clueIds: ["clock", "scope", "chart"] }
];
const chapterId = fc.constantFrom(...chapters.map(c => c.id));
const outcome = fc.constantFrom("discover" as const, "complete" as const, "restart" as const);

describe("story progress", () => {
  it("reads unknown or corrupt storage as an empty story", () => {
    expect(parseStory(null, chapters)).toEqual(emptyStory());
    expect(parseStory("{not json", chapters)).toEqual(emptyStory());
    expect(parseStory('{"version":2}', chapters)).toEqual(emptyStory());
  });

  it("drops unknown chapters and clues, and Observatory evidence without the clock", () => {
    const raw = JSON.stringify({
      version: 1,
      completed: ["forgotten-room", "bogus"],
      evidence: { "lost-archive": ["drawer", "ghost"], "last-hour": ["scope"], "forgotten-room": ["clock"] }
    });
    expect(parseStory(raw, chapters)).toEqual({ version: 1, completed: ["forgotten-room"], evidence: { "lost-archive": ["drawer"] } });
  });

  it("survives a save and reload for any sequence of events (property)", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(chapterId, fc.subarray(["clock", "book", "frame", "drawer", "lens", "plan", "scope", "chart"]), outcome)), events => {
        let state = emptyStory();
        for (const [id, found, result] of events) state = recordProgress(state, id, found, result);
        const reloaded = parseStory(JSON.stringify(state), chapters);
        expect(reloaded.completed.sort()).toEqual([...state.completed].sort());
        for (const id of reloaded.completed) expect(reloaded.evidence[id]).toBeUndefined();
      })
    );
  });

  it("a completed chapter stays completed (property)", () => {
    fc.assert(
      fc.property(chapterId, fc.array(fc.tuple(fc.subarray(["clock", "book"]), outcome)), (id, later) => {
        let state = recordProgress(emptyStory(), id, [], "complete");
        for (const [found, result] of later) state = recordProgress(state, id, found, result);
        expect(state.completed).toContain(id);
      })
    );
  });

  it("does not mutate its input", () => {
    const state = emptyStory();
    recordProgress(state, "forgotten-room", ["clock"]);
    expect(state).toEqual(emptyStory());
  });
});
