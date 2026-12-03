import type { StageFactory } from "../types";
import { forgottenRoom } from "./forgottenRoom";
import { lastHour } from "./lastHour";
import { lostArchive } from "./lostArchive";

/** One scene factory per chapter id. Add a chapter by registering its factory here. */
export const stageFactories: Record<string, StageFactory> = {
  "forgotten-room": forgottenRoom,
  "lost-archive": lostArchive,
  "last-hour": lastHour
};
