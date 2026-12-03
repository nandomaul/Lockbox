import type { Chapter } from "../../content/chapters";
import { blendQuad, planeMatrix, smoothstep, type Quad } from "../../domain/projective";
import { toSurface } from "../../domain/geometry";
import type { Box } from "../../domain/types";
import { $, make, photoSize, reduced } from "../dom";
import { artImage, NightWindow, placePlate, sprinkle, weatherLoop, type Polygon } from "../effects";
import type { StageContext, StageVisuals, Surface } from "../types";

const stageTargets = {
  clock: { w: 0.146, h: 0.258, plate: [318, 146, 197, 206] as [number, number, number, number] },
  book: { w: 0.205, h: 0.164 },
  frame: { w: 0.174, h: 0.241, plate: [1121, 478, 254, 193] as [number, number, number, number] }
};
const coverBox = { x: 0.685, y: 0.598, bounds: [712, 376, 1580, 750] };

const coverPanes: Polygon[] = [
  [[876, 1], [904, 1], [903, 39], [876, 47]],
  [[917, 1], [952, 1], [952, 25], [918, 37]],
  [[978, 1], [999, 1], [999, 12], [978, 21]],
  [[1007, 1], [1022, 1], [1022, 9], [1007, 13]],
  [[875, 58], [903, 51], [903, 158], [875, 162]],
  [[917, 48], [952, 36], [953, 150], [918, 155]],
  [[977, 34], [999, 29], [999, 145], [977, 147]],
  [[1007, 27], [1022, 22], [1022, 145], [1007, 145]],
  [[875, 177], [901, 172], [901, 274], [875, 273]],
  [[916, 171], [953, 166], [953, 274], [916, 274]],
  [[977, 161], [999, 159], [999, 274], [978, 274]],
  [[1007, 157], [1022, 156], [1022, 274], [1007, 274]]
];
const roomPanes: Polygon[] = [
  [[1575, 1], [1609, 1], [1609, 64], [1574, 75]],
  [[1623, 1], [1671, 1], [1671, 36], [1622, 51]],
  [[1549, 105], [1570, 99], [1569, 207], [1548, 211]],
  [[1578, 97], [1608, 86], [1608, 200], [1577, 206]],
  [[1621, 82], [1671, 68], [1671, 197], [1621, 204]],
  [[1547, 224], [1569, 220], [1569, 339], [1546, 341]],
  [[1577, 218], [1608, 212], [1608, 336], [1576, 339]],
  [[1620, 211], [1671, 205], [1671, 336], [1620, 337]]
];

function projectPlane(node: HTMLElement, corners: Quad): void {
  const matrix = planeMatrix(corners);
  if (matrix) node.style.transform = "matrix3d(" + matrix.join(",") + ")";
}

interface Art {
  closed: Quad;
  edge: Quad;
  open: Quad;
  back: string;
  lining: string;
}

/** A photographed plane that swings open around a hinge edge. */
function makeHinge(className: string, art: Art) {
  const scene = make("div", "prop-plane-space " + className);
  const base = artImage("projected-plane hinge-base", art.lining);
  const lid = artImage("projected-plane hinge-open-face", art.back);
  scene.append(base, lid);
  scene.hidden = true;
  projectPlane(base, art.closed);
  let frame = 0;

  function pose(progress: number): void {
    lid.hidden = progress < 0.004;
    if (!lid.hidden) projectPlane(lid, blendQuad(art.edge, art.open, progress));
  }

  function open(duration: number, instant = false): void {
    cancelAnimationFrame(frame);
    scene.hidden = false;
    pose(instant || reduced.matches ? 1 : 0);
    if (instant || reduced.matches) return;
    const start = performance.now();
    const advance = (now: number): void => {
      const elapsed = Math.min(1, (now - start) / duration);
      pose(smoothstep(elapsed));
      if (elapsed < 1) frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
  }

  function close(): void {
    cancelAnimationFrame(frame);
    scene.hidden = true;
  }

  return { scene, open, close };
}

/** Vector clock face drawn over the photographed clock while its hands run backward. */
function clockArtwork(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 160 160");
  svg.setAttribute("preserveAspectRatio", "none");
  const node = (tag: string, attrs: Record<string, string | number>, text?: string): void => {
    const element = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
    if (text) element.textContent = text;
    svg.append(element);
  };
  node("circle", { cx: 80, cy: 80, r: 79, class: "clock-face-fill" });
  node("circle", { cx: 80, cy: 80, r: 74.4, class: "clock-rim-light" });
  for (let i = 0; i < 60; i += 1) {
    const a = (Math.PI * i) / 30;
    const large = i % 5 === 0;
    const radius = large ? 67 : 69.7;
    node("line", {
      x1: 80 + radius * Math.sin(a), y1: 80 - radius * Math.cos(a),
      x2: 80 + 72.5 * Math.sin(a), y2: 80 - 72.5 * Math.cos(a),
      stroke: large ? "#604e31" : "#7b684667", "stroke-width": large ? 1.1 : 0.55
    });
    if (large) {
      node("text", {
        x: 80 + 58.5 * Math.sin(a), y: 81 - 58.5 * Math.cos(a), "text-anchor": "middle",
        "dominant-baseline": "central", "font-family": "Georgia, serif", "font-size": 14.7, fill: "#493c29"
      }, i === 0 ? "12" : String(i / 5));
    }
  }
  node("path", { d: "M80 39 Q75 58 76 74 L77 88 80 93 83 88 84 74 Q85 58 80 39Z", class: "clock-hour" });
  node("path", { d: "M80 21 L76 56 77 87 80 94 83 87 84 56Z", class: "clock-minute" });
  node("circle", { cx: 80, cy: 80, r: 4.4, fill: "#806239", stroke: "#4f3d22", "stroke-width": 1 });
  return svg;
}

/** Chapter 1: the entrance chest, the notebook, the stopped clock and the framed photograph. */
export function forgottenRoom(chapter: Chapter, ctx: StageContext): StageVisuals {
  const { landingLens, playerLens } = ctx;
  const boxArt = chapter.boxArt!;
  const bookArt = chapter.bookArt!;
  const entry = new NightWindow(landingLens, chapter.cover, coverPanes, 0.77, { x: 89, y: 23.9, w: 38, h: 24 }, 52);
  const room = new NightWindow(playerLens, chapter.room, roomPanes, 0.67, { x: 15.6, y: 46.5, w: 28, h: 23 }, 52);
  const chest = makeHinge("hero-chest", boxArt);
  const notebook = makeHinge("room-notebook", bookArt);
  notebook.scene.dataset.reveal = "book";
  entry.world.append(chest.scene, make("div", "hero-box-glow"));
  room.world.append(notebook.scene);
  const boxButton = $<HTMLButtonElement>("hero-lockbox");
  const refreshMotion = weatherLoop(entry, room);
  let reveal: ReturnType<typeof setTimeout> | undefined;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let entering: ReturnType<typeof setTimeout> | undefined;

  function resize(which: Surface, box: Box): void {
    const scene = which === "landing" ? entry : room;
    scene.measure(box);
    const artwork = which === "landing" ? chest.scene : notebook.scene;
    artwork.style.transform = "scale(" + box.width / photoSize.width + "," + box.height / photoSize.height + ")";
    if (which !== "landing") return;
    const [x1, y1, x2, y2] = coverBox.bounds;
    const x = Math.max(0, box.x + (box.width * x1) / photoSize.width);
    const y = Math.max(0, box.y + (box.height * y1) / photoSize.height);
    const right = Math.min(landingLens.surface.clientWidth, box.x + (box.width * x2) / photoSize.width);
    const bottom = Math.min(landingLens.surface.clientHeight, box.y + (box.height * y2) / photoSize.height);
    boxButton.style.left = x + "px";
    boxButton.style.top = y + "px";
    boxButton.style.width = Math.max(0, right - x) + "px";
    boxButton.style.height = Math.max(0, bottom - y) + "px";
  }

  function show(name: string, roomActive = false): void {
    clearTimeout(opening);
    clearTimeout(entering);
    clearTimeout(reveal);
    opening = undefined;
    entry.world.classList.remove("is-opening");
    chest.close();
    notebook.close();
    entry.cutout();
    room.cutout();
    landingLens.surface.classList.remove("stage-entering");
    boxButton.disabled = false;
    $<HTMLButtonElement>("enter-mystery").disabled = false;
    entry.show(name === "landing");
    room.show(roomActive);
    for (const world of [entry.world, room.world]) world.querySelectorAll(".transient").forEach(node => node.remove());
    refreshMotion();
  }

  function aim(): void {
    landingLens.refresh();
    if (!landingLens.box) return;
    landingLens.pointAt(toSurface(landingLens.box, coverBox), false);
    boxButton.focus({ preventScroll: true });
  }

  function open(enter: () => void): void {
    if (opening !== undefined || ctx.screen() !== "landing") return;
    boxButton.disabled = true;
    $<HTMLButtonElement>("enter-mystery").disabled = true;
    entry.world.classList.add("is-opening");
    reveal = setTimeout(() => {
      entry.cutout(boxArt.closed);
      chest.open(670);
      sprinkle(entry.world, { x: 0.685, y: 0.503 }, 1200);
    }, reduced.matches ? 0 : 95);
    if (!reduced.matches) entering = setTimeout(() => landingLens.surface.classList.add("stage-entering"), 1220);
    opening = setTimeout(enter, reduced.matches ? 40 : 1430);
  }

  function discover(clue: { id: string; x: number | null; y: number | null }, { restoring = false } = {}): void {
    const { id } = clue;
    const target = stageTargets[id as keyof typeof stageTargets];
    if (!target) return;
    if (id === "book") {
      room.cutout(bookArt.closed);
      notebook.open(590, restoring);
    } else if (id === "frame" && "plate" in target) {
      const prop = make("div", "discover-prop discover-prop--photo transient");
      prop.dataset.reveal = id;
      placePlate(prop, target.plate);
      prop.append(artImage("revealed-photo", chapter.colorPrint!));
      if (restoring) prop.classList.add("instant-motion");
      room.world.append(prop);
    } else if (!reduced.matches && !restoring && "plate" in target) {
      const prop = make("div", "discover-prop discover-prop--clock transient");
      prop.dataset.reveal = id;
      placePlate(prop, target.plate);
      prop.append(clockArtwork());
      room.world.append(prop);
      setTimeout(() => prop.remove(), 1700);
    }
    if (!restoring) sprinkle(room.world, { x: clue.x ?? 0, y: clue.y ?? 0 }, 1375);
  }

  return { sizes: stageTargets, resize, show, open, aim, discover, dispose: refreshMotion.dispose };
}
