import type { Chapter } from "../../content/chapters";
import { toSurface } from "../../domain/geometry";
import type { Box, Clue } from "../../domain/types";
import { $, make, photoSize, reduced } from "../dom";
import { NightWindow, sprinkle, weatherLoop, type Polygon } from "../effects";
import type { StageContext, StageVisuals, Surface } from "../types";

const stageTargets = {
  drawer: { w: 0.13, h: 0.19 },
  lens: { w: 0.25, h: 0.14 },
  plan: { w: 0.26, h: 0.34 }
};
const entryBounds = { left: 0.61, top: 0.135, right: 0.929, bottom: 0.944 };
const handle = { x: 0.765, y: 0.532 };
const transom: Polygon[] = [
  [[1249, 88], [1291, 72], [1291, 162], [1248, 171]],
  [[1302, 70], [1344, 56], [1344, 156], [1302, 163]],
  [[1355, 53], [1399, 41], [1399, 151], [1355, 158]],
  [[1410, 38], [1455, 28], [1455, 143], [1410, 151]],
  [[1465, 26], [1510, 19], [1510, 137], [1465, 144]],
  [[1520, 18], [1568, 13], [1568, 130], [1520, 136]],
  [[1579, 13], [1648, 9], [1648, 120], [1579, 128]]
];

function archiveClueArtwork(clue: Clue): HTMLElement {
  const prop = make("div", "archive-prop archive-prop--" + clue.id + " transient");
  prop.dataset.reveal = clue.id;
  if (clue.id === "plan") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 1672 941");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M1455 504V450h33v-48h33v-31h43v-27h24");
    path.setAttribute("pathLength", "1");
    const ring = document.createElementNS(ns, "circle");
    ring.setAttribute("cx", "1588");
    ring.setAttribute("cy", "344");
    ring.setAttribute("r", "9");
    svg.append(path, ring);
    prop.append(svg);
  }
  prop.append(make("span", "archive-digit", clue.digit));
  return prop;
}

/** Chapter 2: the catalog drawer, the magnifier and the floor plan. */
export function lostArchive(chapter: Chapter, ctx: StageContext): StageVisuals {
  const { landingLens, playerLens } = ctx;
  const entry = $("landing-effects");
  const entryButton = $<HTMLButtonElement>("hero-lockbox");
  entry.append(make("div", "scene-lamp archive-entry-lamp"));
  const room = new NightWindow(playerLens, chapter.room, transom, 0.69, { x: 50, y: 38, w: 29, h: 25 }, 45);
  const propSpace = make("div", "prop-plane-space archive-props");
  room.world.append(propSpace);
  const refreshWeather = weatherLoop(room);
  let arrival: ReturnType<typeof setTimeout> | undefined;

  function resize(which: Surface, box: Box): void {
    if (which === "player") {
      room.measure(box);
      propSpace.style.transform = "scale(" + box.width / photoSize.width + "," + box.height / photoSize.height + ")";
      return;
    }
    const { surface } = landingLens;
    entry.style.left = box.x + "px";
    entry.style.top = box.y + "px";
    entry.style.width = box.width + "px";
    entry.style.height = box.height + "px";
    const { left, top, right, bottom } = entryBounds;
    const x = Math.max(0, box.x + box.width * left);
    const y = Math.max(0, box.y + box.height * top);
    entryButton.style.left = x + "px";
    entryButton.style.top = y + "px";
    entryButton.style.width = Math.max(1, Math.min(surface.clientWidth, box.x + box.width * right) - x) + "px";
    entryButton.style.height = Math.max(1, Math.min(surface.clientHeight, box.y + box.height * bottom) - y) + "px";
  }

  function show(_name: string, roomActive = false): void {
    clearTimeout(arrival);
    arrival = undefined;
    landingLens.surface.classList.remove("archive-arrival");
    entryButton.disabled = false;
    $<HTMLButtonElement>("enter-mystery").disabled = false;
    room.show(roomActive);
    room.world.querySelectorAll(".transient").forEach(node => node.remove());
    refreshWeather();
  }

  function aim(): void {
    landingLens.refresh();
    if (!landingLens.box) return;
    landingLens.pointAt(toSurface(landingLens.box, handle), false);
    entryButton.focus({ preventScroll: true });
  }

  function open(enter: () => void): void {
    if (ctx.screen() !== "landing" || arrival !== undefined) return;
    entryButton.disabled = true;
    $<HTMLButtonElement>("enter-mystery").disabled = true;
    landingLens.surface.classList.add("archive-arrival");
    arrival = setTimeout(enter, reduced.matches ? 40 : 570);
  }

  function discover(clue: Clue, { restoring = false } = {}): void {
    if (!(clue.id in stageTargets)) return;
    const prop = archiveClueArtwork(clue);
    if (restoring) prop.classList.add("instant-motion");
    propSpace.append(prop);
    if (!restoring) sprinkle(room.world, { x: clue.x ?? 0, y: clue.y ?? 0 }, 1375);
  }

  return { sizes: stageTargets, resize, show, aim, open, discover, dispose: refreshWeather.dispose };
}
