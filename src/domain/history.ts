/** Bounded undo/redo stack of immutable snapshots. Pure: every operation returns a new history. */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

export const HISTORY_LIMIT = 60;

export const createHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

/** Records a new present. Identical snapshots (per `same`) are ignored. Clears the redo stack. */
export function record<T>(
  history: History<T>,
  next: T,
  same: (a: T, b: T) => boolean = Object.is,
  limit = HISTORY_LIMIT
): History<T> {
  if (same(history.present, next)) return history;
  const past = [...history.past, history.present];
  return { past: past.slice(Math.max(0, past.length - limit)), present: next, future: [] };
}

export function undo<T>(history: History<T>): History<T> {
  if (!history.past.length) return history;
  const past = history.past.slice(0, -1);
  return { past, present: history.past[history.past.length - 1], future: [history.present, ...history.future] };
}

export function redo<T>(history: History<T>): History<T> {
  if (!history.future.length) return history;
  const [present, ...future] = history.future;
  return { past: [...history.past, history.present], present, future };
}

export const canUndo = (history: History<unknown>): boolean => history.past.length > 0;
export const canRedo = (history: History<unknown>): boolean => history.future.length > 0;
