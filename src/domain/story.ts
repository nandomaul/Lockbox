export const STORY_KEY = "lockbox.story.v1";

export interface StoryState {
  version: 1;
  completed: string[];
  evidence: Record<string, string[]>;
}

export interface ChapterShape {
  id: string;
  clueIds: readonly string[];
}

export const emptyStory = (): StoryState => ({ version: 1, completed: [], evidence: {} });

/** Reads stored progress defensively. Anything unrecognised becomes an empty story. */
export function parseStory(raw: string | null, chapters: readonly ChapterShape[]): StoryState {
  let data: any;
  try {
    data = JSON.parse(raw || "null");
  } catch {
    return emptyStory();
  }
  if (data?.version !== 1) return emptyStory();
  const state = emptyStory();
  state.completed = chapters
    .map(chapter => chapter.id)
    .filter(id => Array.isArray(data.completed) && data.completed.includes(id));
  for (const chapter of chapters) {
    const saved = data.evidence?.[chapter.id];
    if (!Array.isArray(saved) || state.completed.includes(chapter.id)) continue;
    const known = chapter.clueIds.filter(id => saved.includes(id));
    // The Observatory only saves after the clock has been recovered.
    if (chapter.id === "last-hour" && !known.includes("clock")) continue;
    if (known.length) state.evidence[chapter.id] = [...known];
  }
  return state;
}

export type Outcome = "discover" | "complete" | "restart";

/** Pure progress update. Returns a new state and never mutates its input. */
export function recordProgress(
  state: StoryState,
  chapterId: string,
  found: Iterable<string>,
  outcome: Outcome = "discover"
): StoryState {
  const next: StoryState = { version: 1, completed: [...state.completed], evidence: { ...state.evidence } };
  if (outcome === "complete") {
    if (!next.completed.includes(chapterId)) next.completed.push(chapterId);
    delete next.evidence[chapterId];
  } else if (!next.completed.includes(chapterId)) {
    if (outcome === "restart") delete next.evidence[chapterId];
    else next.evidence[chapterId] = Array.from(new Set([...(next.evidence[chapterId] || []), ...found]));
  }
  return next;
}
