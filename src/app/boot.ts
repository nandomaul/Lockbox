import { warmPlates } from "../content/plates";
import { createCreator } from "./creator";
import { createGame } from "./game";

let started = false;

/** Wires the game and Creator Mode to the markup rendered by React. Runs once. */
export function boot(): void {
  if (started) return;
  started = true;
  const game = createGame();
  createCreator(game);
  void warmPlates();
}
