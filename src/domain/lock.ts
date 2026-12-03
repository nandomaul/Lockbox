import type { Clue } from "./types";

/** The combination is each clue's digit, in clue order. */
export const combinationFor = (clues: readonly Pick<Clue, "digit">[]): string => clues.map(clue => clue.digit).join("");

/** Keeps only the last typed digit, as the dial inputs do. */
export const sanitizeDigit = (input: string): string => input.replace(/[^0-9]/g, "").slice(-1);

export const turnDigit = (current: string, direction: 1 | -1): string => String((Number(current || "0") + direction + 10) % 10);

/** Evidence code shown in chapters: found digits in order, unknown positions as a bullet. */
export const evidenceCode = (clues: readonly Pick<Clue, "id" | "digit">[], found: ReadonlySet<string>): string =>
  clues.map(clue => (found.has(clue.id) ? clue.digit : "•")).join("");

export const isCorrect = (entered: string, clues: readonly Pick<Clue, "digit">[]): boolean =>
  entered === combinationFor(clues);
