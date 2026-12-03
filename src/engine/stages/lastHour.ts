import type { Chapter } from "../../content/chapters";
import { toSurface } from "../../domain/geometry";
import type { Box, Clue } from "../../domain/types";
import { $, make, photoSize, reduced } from "../dom";
import { panePath, sprinkle, windowMask, type Polygon } from "../effects";
import type { StageContext, StageVisuals, Surface } from "../types";

const stageTargets = {
  clock: { w: 0.228, h: 0.43 },
  scope: { w: 0.206, h: 0.365 },
  chart: { w: 0.207, h: 0.29 }
};
const door = { x: 0.758, y: 0.542 };
const doorway = { left: 0.527, top: 0.06, right: 0.868, bottom: 0.969 };
const clockDisk = { x: 306, y: 440, radius: 139 };
const skyPanes: Polygon[] = [
  [[656, 1], [754, 1], [739, 43], [657, 5]],
  [[651, 17], [733, 54], [702, 164], [618, 143]],
  [[615, 157], [698, 179], [666, 300], [590, 279]],
  [[770, 1], [1073, 1], [1092, 42], [1175, 284], [1167, 299], [1034, 315], [1024, 312], [1028, 291],
    [1025, 278], [1014, 268], [1004, 263], [990, 264], [980, 271], [974, 280], [960, 290], [949, 296],
    [936, 313], [923, 322], [850, 324], [752, 319], [681, 304], [722, 151]],
  [[1091, 1], [1113, 1], [1098, 12]],
  [[1102, 25], [1131, 1], [1175, 1], [1213, 102], [1148, 137]],
  [[1153, 150], [1216, 116], [1245, 247], [1192, 270]],
  [[1194, 280], [1247, 259], [1249, 268], [1193, 286]]
];
const constellation: Polygon = [[1279, 497], [1324, 466], [1368, 487], [1394, 435], [1433, 455], [1456, 411]];
const artNS = "http://www.w3.org/2000/svg";

function stageArt(tag: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(artNS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node as SVGElement;
}

/** Chapter 3: the observatory clock, the telescope and the star chart, then daybreak. */
export function lastHour(chapter: Chapter, ctx: StageContext): StageVisuals {
  const { landingLens, playerLens } = ctx;

  function clockEffect(digit: string): HTMLElement {
    const frame = make("div", "observatory-clock observatory-clue transient");
    frame.style.setProperty("--dial-x", clockDisk.x + "px");
    frame.style.setProperty("--dial-y", clockDisk.y + "px");
    frame.style.setProperty("--dial-radius", clockDisk.radius + "px");
    const disk = make("img", "observatory-clock-face");
    disk.alt = "";
    disk.draggable = false;
    disk.src = chapter.room;
    frame.append(disk, make("span", "observatory-number", digit));
    frame.dataset.reveal = "clock";
    return frame;
  }

  function telescopeEffect(digit: string): HTMLElement {
    const lens = make("div", "observatory-eyepiece observatory-clue transient");
    lens.dataset.reveal = "scope";
    lens.append(make("span", "", digit));
    return lens;
  }

  function chartEffect(digit: string): HTMLElement {
    const chart = make("div", "observatory-chart observatory-clue transient");
    chart.dataset.reveal = "chart";
    const overlay = stageArt("svg", { viewBox: "0 0 1672 941", "aria-hidden": "true" });
    overlay.append(stageArt("path", { d: "M" + constellation.map(point => point.join(",")).join("L"), pathLength: "1" }));
    constellation.forEach(([x, y]) => overlay.append(stageArt("circle", { cx: x, cy: y, r: 3.75 })));
    chart.append(overlay, make("span", "observatory-number", digit));
    return chart;
  }

  const landingWorld = $("landing-effects");
  const roomWorld = $("player-effects");
  const entrance = $<HTMLButtonElement>("hero-lockbox");
  const roomArt = make("div", "prop-plane-space observatory-props");
  const sky = make("div", "observatory-sky");
  sky.style.clipPath = 'path("' + panePath(skyPanes) + '")';
  const clockCutout: Polygon = Array.from({ length: 64 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / 64;
    return [
      Math.round(clockDisk.x + clockDisk.radius * Math.cos(angle)),
      Math.round(clockDisk.y + clockDisk.radius * Math.sin(angle))
    ] as [number, number];
  });
  playerLens.surface.style.setProperty("--window-mask", windowMask([clockCutout]));
  roomArt.append(sky);
  roomWorld.append(make("div", "scene-lamp observatory-room-lamp"), roomArt);
  landingWorld.append(make("div", "scene-lamp observatory-entry-lamp"));
  let entryTimer: ReturnType<typeof setTimeout> | undefined;

  function size(world: HTMLElement, box: Box): void {
    world.style.left = box.x + "px";
    world.style.top = box.y + "px";
    world.style.width = box.width + "px";
    world.style.height = box.height + "px";
  }

  function resize(which: Surface, box: Box): void {
    if (which === "player") {
      size(roomWorld, box);
      for (const [name, value] of [["left", box.x], ["top", box.y], ["width", box.width], ["height", box.height]] as const) {
        playerLens.surface.style.setProperty("--scene-" + name, value + "px");
      }
      roomArt.style.transform = "scale(" + box.width / photoSize.width + "," + box.height / photoSize.height + ")";
      return;
    }
    size(landingWorld, box);
    const { surface } = landingLens;
    const { left, top, right, bottom } = doorway;
    const x = Math.max(0, box.x + box.width * left);
    const y = Math.max(0, box.y + box.height * top);
    entrance.style.left = x + "px";
    entrance.style.top = y + "px";
    entrance.style.width = Math.max(0, Math.min(surface.clientWidth, box.x + box.width * right) - x) + "px";
    entrance.style.height = Math.max(0, Math.min(surface.clientHeight, box.y + box.height * bottom) - y) + "px";
  }

  function show(_name: string, roomActive = false): void {
    clearTimeout(entryTimer);
    entryTimer = undefined;
    landingLens.surface.classList.remove("observatory-arrival");
    playerLens.surface.classList.remove("hour-recovered", "daybreak", "clock-mask-active");
    entrance.disabled = false;
    $<HTMLButtonElement>("enter-mystery").disabled = false;
    roomWorld.hidden = !roomActive;
    roomWorld.querySelectorAll(".transient").forEach(node => node.remove());
  }

  function aim(): void {
    landingLens.refresh();
    if (!landingLens.box) return;
    landingLens.pointAt(toSurface(landingLens.box, door), false);
    entrance.focus({ preventScroll: true });
  }

  function open(enter: () => void): void {
    if (ctx.screen() !== "landing" || entryTimer !== undefined) return;
    entrance.disabled = true;
    $<HTMLButtonElement>("enter-mystery").disabled = true;
    landingLens.surface.classList.add("observatory-arrival");
    entryTimer = setTimeout(enter, reduced.matches ? 30 : 680);
  }

  /** The clock has to be recovered before the other two objects respond. */
  function canInspect(id: string): boolean {
    const play = ctx.play();
    if (id === "clock" || play?.found.has("clock")) return true;
    $("player-feedback").textContent = "Start with the stopped clock. The light is on it now.";
    playerLens.guideTo("clock");
    return false;
  }

  function discover(clue: Clue, { restoring = false } = {}): void {
    const { id } = clue;
    const effect = ({ clock: clockEffect, scope: telescopeEffect, chart: chartEffect } as Record<string, (digit: string) => HTMLElement>)[id];
    if (!effect) return;
    const prop = effect(clue.digit);
    if (restoring) prop.classList.add("instant-motion");
    roomArt.append(prop);
    if (!restoring) sprinkle(roomWorld, { x: clue.x ?? 0, y: clue.y ?? 0 }, 1375);
    if (id === "clock") playerLens.surface.classList.add("hour-recovered", "clock-mask-active");
    const play = ctx.play();
    if (!play || play.mode !== "story") return;
    if (play.found.size === play.experience.clues.length) {
      $("player-description").textContent = "All three digits are recorded. Open the lock to read Mira’s final entry.";
    } else if (id === "clock") {
      $("player-description").textContent = "The last hour is visible. Inspect the telescope and the star chart.";
    }
  }

  function complete(): void {
    playerLens.surface.classList.add("daybreak");
    if (ctx.play()?.mode === "story") $("player-description").textContent = "Morning has returned. Mira’s final entry is yours.";
  }

  return { sizes: stageTargets, resize, show, open, aim, canInspect, discover, complete };
}
