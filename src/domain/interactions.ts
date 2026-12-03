import type { Clue, InitialState, Interaction, InteractionKind, MotionPreset } from "./types";

export const interactionTypes: Record<InteractionKind, { label: string; motion: MotionPreset; icon: string }> = {
  reveal: { label: "Reveal", motion: "glow", icon: "lens" },
  open: { label: "Open", motion: "hinge", icon: "folder" },
  flip: { label: "Flip", motion: "turn", icon: "photo" },
  read: { label: "Read", motion: "page", icon: "letter" },
  rotate: { label: "Rotate", motion: "spin", icon: "restart" },
  unlock: { label: "Unlock", motion: "release", icon: "open" },
  collect: { label: "Collect", motion: "lift", icon: "plus" },
  trigger: { label: "Trigger", motion: "pulse", icon: "sigil" }
};

export const motionPresets: Record<MotionPreset, string> = {
  auto: "Match interaction type",
  chapter: "Chapter animation",
  glow: "Reveal glow",
  hinge: "Hinged opening",
  turn: "Flip",
  page: "Page lift",
  spin: "Rotation",
  release: "Release",
  lift: "Collect lift",
  pulse: "Pulse",
  none: "None"
};

const initialStates: readonly InitialState[] = ["ready", "hidden", "locked"];

/** Interaction used by each chapter sample object, keyed by chapter then object id. */
export const sampleTypes: Record<string, Record<string, InteractionKind>> = {
  "forgotten-room": { clock: "rotate", book: "read", frame: "reveal" },
  "lost-archive": { drawer: "open", lens: "reveal", plan: "reveal" },
  "last-hour": { clock: "rotate", scope: "reveal", chart: "reveal" }
};

export const hasChapterAnimation = (clueId: string, chapterId: string | undefined): boolean =>
  Boolean(chapterId && sampleTypes[chapterId] && Object.hasOwn(sampleTypes[chapterId], clueId));

/** Normalises untrusted interaction settings into a complete, bounded record. */
export function interactionSettings(value?: unknown): Interaction {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const pick = <T extends string>(choices: Record<T, unknown>, key: unknown, fallback: T): T =>
    typeof key === "string" && Object.hasOwn(choices, key) ? (key as T) : fallback;
  const text = (key: string, limit: number): string =>
    typeof source[key] === "string" ? (source[key] as string).slice(0, limit) : "";
  return {
    type: pick(interactionTypes, source.type, "reveal"),
    animation: pick(motionPresets, source.animation, "auto"),
    initialState: initialStates.includes(source.initialState as InitialState)
      ? (source.initialState as InitialState)
      : "ready",
    after: text("after", 64),
    requiredItem: text("requiredItem", 40),
    rewardItem: text("rewardItem", 40),
    trigger: text("trigger", 64)
  };
}

export interface Availability {
  visible: boolean;
  ready: boolean;
  reason?: string;
}

/** Whether an object is visible and inspectable given what the player has found. */
export function availability(clue: Clue, clues: readonly Clue[], found: ReadonlySet<string>): Availability {
  const settings = clue.interaction || interactionSettings();
  const discovered = clues.filter(item => found.has(item.id));
  const itemName = (name: string | undefined): string => (name || "").trim().toLowerCase();
  if (settings.initialState === "hidden" && !discovered.some(item => item.interaction?.trigger === clue.id)) {
    return { visible: false, ready: false };
  }
  if (settings.after && !found.has(settings.after)) {
    const needed = clues.find(item => item.id === settings.after);
    return { visible: true, ready: false, reason: "Inspect " + (needed?.title || "the required object") + " first." };
  }
  if (
    settings.requiredItem.trim() &&
    !discovered.some(item => itemName(item.interaction?.rewardItem) === itemName(settings.requiredItem))
  ) {
    return { visible: true, ready: false, reason: "Find " + settings.requiredItem.trim() + " to inspect this object." };
  }
  return { visible: true, ready: true };
}

/** Returns a creator-facing message when the object graph cannot be completed, else "". */
export function interactionProblem(clues: readonly Clue[]): string {
  const ids = new Set(clues.map(clue => clue.id));
  for (const clue of clues) {
    const config = clue.interaction;
    if (!config) continue;
    if ([config.after, config.trigger].some(id => id && (id === clue.id || !ids.has(id)))) {
      return "Choose an existing object for the conditions on “" + clue.title + "”.";
    }
    if (config.initialState === "locked" && !config.after && !config.requiredItem.trim()) {
      return "Set a requirement for the locked object “" + clue.title + "”.";
    }
  }
  const reachable = new Set<string>();
  for (let pass = 0; pass < clues.length; pass += 1) {
    const count = reachable.size;
    for (const clue of clues) {
      if (!reachable.has(clue.id) && availability(clue, clues, reachable).ready) reachable.add(clue.id);
    }
    if (count === reachable.size) break;
  }
  const blocked = clues.find(clue => !reachable.has(clue.id));
  return blocked ? "“" + blocked.title + "” cannot be reached. Check its requirements and triggers." : "";
}
