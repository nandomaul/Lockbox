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
  asset: "Object animation",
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

/** Items the player is carrying: reward items of found objects, in clue order, without duplicates. */
export function inventoryItems(clues: readonly Clue[], found: ReadonlySet<string>): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const clue of clues) {
    const item = clue.interaction?.rewardItem.trim();
    if (!item || !found.has(clue.id) || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    items.push(item);
  }
  return items;
}

const itemKey = (name: string | undefined): string => (name || "").trim().toLowerCase();

/** Objects whose condition this object waits on, by any route that could satisfy it. */
export function dependencies(clue: Clue, clues: readonly Clue[]): string[] {
  const config = clue.interaction;
  const deps = new Set<string>();
  if (config.after) deps.add(config.after);
  const needed = itemKey(config.requiredItem);
  if (needed) {
    for (const item of clues) if (item.id !== clue.id && itemKey(item.interaction.rewardItem) === needed) deps.add(item.id);
  }
  if (config.initialState === "hidden") {
    for (const item of clues) if (item.id !== clue.id && item.interaction.trigger === clue.id) deps.add(item.id);
  }
  return [...deps];
}

/** Ids a player can eventually inspect, starting from nothing, in the order they unlock. */
export function reachableOrder(clues: readonly Clue[]): string[] {
  const reachable = new Set<string>();
  const order: string[] = [];
  for (let pass = 0; pass < clues.length; pass += 1) {
    const count = reachable.size;
    for (const clue of clues) {
      if (!reachable.has(clue.id) && availability(clue, clues, reachable).ready) {
        reachable.add(clue.id);
        order.push(clue.id);
      }
    }
    if (count === reachable.size) break;
  }
  return order;
}

/** A dependency loop among `ids`, as a list of ids that starts and ends on the same object. */
function findCycle(ids: ReadonlySet<string>, clues: readonly Clue[]): string[] | null {
  const byId = new Map(clues.map(clue => [clue.id, clue]));
  const state = new Map<string, "open" | "done">();
  const path: string[] = [];
  const visit = (id: string): string[] | null => {
    state.set(id, "open");
    path.push(id);
    for (const next of dependencies(byId.get(id)!, clues)) {
      if (!ids.has(next)) continue;
      if (state.get(next) === "open") return [...path.slice(path.indexOf(next)), next];
      if (!state.has(next)) {
        const found = visit(next);
        if (found) return found;
      }
    }
    path.pop();
    state.set(id, "done");
    return null;
  };
  for (const id of ids) {
    if (!state.has(id)) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}

/** Returns a creator-facing message when the object graph cannot be completed, else "". */
export function interactionProblem(clues: readonly Clue[]): string {
  const ids = new Set(clues.map(clue => clue.id));
  const name = (clue: Clue | undefined): string => "“" + (clue?.title.trim() || "Untitled object") + "”";
  for (const clue of clues) {
    const config = clue.interaction;
    if (!config) continue;
    if ([config.after, config.trigger].some(id => id && (id === clue.id || !ids.has(id)))) {
      return "Choose an existing object for the conditions on " + name(clue) + ".";
    }
    if (config.initialState === "locked" && !config.after && !config.requiredItem.trim()) {
      return "Set a requirement for the locked object " + name(clue) + ".";
    }
  }
  for (const clue of clues) {
    const needed = clue.interaction.requiredItem.trim();
    if (needed && !clues.some(item => item.id !== clue.id && itemKey(item.interaction.rewardItem) === itemKey(needed))) {
      return "No object gives “" + needed + "”, so " + name(clue) + " can never be opened.";
    }
    if (clue.interaction.initialState === "hidden" && !clues.some(item => item.id !== clue.id && item.interaction.trigger === clue.id)) {
      return "Nothing reveals the hidden object " + name(clue) + ". Pick it under “Reveal another object” on a different object.";
    }
  }
  const reachable = new Set(reachableOrder(clues));
  const blocked = clues.filter(clue => !reachable.has(clue.id));
  if (!blocked.length) return "";
  const cycle = findCycle(new Set(blocked.map(clue => clue.id)), clues);
  if (cycle) {
    const byId = new Map(clues.map(clue => [clue.id, clue]));
    return "Circular condition: " + cycle.map(id => name(byId.get(id))).join(" → ") + ". One of them has to be available first.";
  }
  return name(blocked[0]) + " cannot be reached. Check its requirements and triggers.";
}
