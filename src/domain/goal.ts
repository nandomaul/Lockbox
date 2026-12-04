import { reachableOrder } from "./interactions";
import type { Clue, Experience, Goal } from "./types";

export const LOCK_GOAL: Goal = { mode: "lock" };

export const goalOf = (experience: Pick<Experience, "goal">): Goal => experience.goal ?? LOCK_GOAL;

/** Objects that hold a number, in lock order. */
export const lockClues = <T extends Pick<Clue, "digit">>(clues: readonly T[]): T[] => clues.filter(clue => clue.digit !== "");

/** Ids the player must find before the mystery can finish. */
export function requiredIds(experience: Pick<Experience, "goal" | "clues">): string[] {
  const goal = goalOf(experience);
  if (goal.mode === "unlock") return [goal.target];
  if (goal.mode === "discover") {
    const known = new Set(experience.clues.map(clue => clue.id));
    const listed = goal.required.filter(id => known.has(id));
    return listed.length ? listed : experience.clues.map(clue => clue.id);
  }
  return lockClues(experience.clues).map(clue => clue.id);
}

/** True once every required object has been found. In lock mode the lock still has to be opened. */
export const requirementsMet = (experience: Pick<Experience, "goal" | "clues">, found: ReadonlySet<string>): boolean =>
  requiredIds(experience).every(id => found.has(id));

export const goalLabel = (goal: Goal): string =>
  goal.mode === "lock" ? "Open the combination lock" : goal.mode === "discover" ? "Find the objects" : "Open the final object";

/** Creator-facing reason the goal cannot be reached, or "". Object reachability is checked separately. */
export function goalProblem(experience: Pick<Experience, "goal" | "clues">): string {
  const goal = goalOf(experience);
  const { clues } = experience;
  const ids = new Set(clues.map(clue => clue.id));
  if (goal.mode === "lock") {
    return lockClues(clues).length ? "" : "Give at least one object a number for the lock, or choose another way to win.";
  }
  if (goal.mode === "unlock") {
    if (!ids.has(goal.target)) return "Choose the final object the player has to open.";
  } else if (goal.required.some(id => !ids.has(id))) {
    return "One of the objects needed to finish no longer exists.";
  }
  const reachable = new Set(reachableOrder(clues));
  const blocked = requiredIds(experience).find(id => !reachable.has(id));
  if (blocked) {
    const title = clues.find(clue => clue.id === blocked)?.title.trim() || "Untitled object";
    return "The player can never reach “" + title + "”, so the mystery cannot be finished.";
  }
  return "";
}

/** Parses an untrusted goal; returns null when it is not valid. */
export function parseGoal(value: unknown, ids: ReadonlySet<string>): Goal | null {
  const goal = value as Record<string, unknown> | null;
  if (!goal || typeof goal !== "object") return null;
  if (goal.mode === "lock") return { mode: "lock" };
  if (goal.mode === "unlock" && typeof goal.target === "string" && ids.has(goal.target)) return { mode: "unlock", target: goal.target };
  if (goal.mode === "discover" && (goal.required === undefined || Array.isArray(goal.required))) {
    const required = (goal.required ?? []) as unknown[];
    if (required.length > 64 || !required.every(id => typeof id === "string" && ids.has(id))) return null;
    return { mode: "discover", required: Array.from(new Set(required as string[])) };
  }
  return null;
}
