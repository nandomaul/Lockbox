import { $, make, photoSize, reduced } from "./dom";
import type { GhostLens } from "./ghostLens";
import type { Box, Point } from "../domain/types";

export type Polygon = [number, number][];

const RATE = 24;
const MS_PER_FRAME = 1000 / RATE;

export function panePath(panes: Polygon[], offsetX = 0, offsetY = 0): string {
  return panes.map(pane => "M" + pane.map(([x, y]) => x - offsetX + "," + (y - offsetY)).join("L") + "Z").join(" ");
}

/** CSS mask that clears only the glass polygons so frames and mullions stay in the photo. */
export function windowMask(panes: Polygon[]): string {
  const extent = "M0,0H" + photoSize.width + "V" + photoSize.height + "H0Z ";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + photoSize.width + '" height="' + photoSize.height +
    '" viewBox="0 0 ' + photoSize.width + " " + photoSize.height + '"><path fill="white" fill-rule="evenodd" d="' +
    extent + panePath(panes) + '"/></svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

interface RainFrame {
  thin: Path2D;
  bright: Path2D;
}

/** One precomputed loop of rain. Frame 24 would equal frame 0, so playback wraps cleanly. */
function rainPaths(width: number, height: number, count: number): RainFrame[] {
  const drops = Array.from({ length: count }, (_, i) => ({
    x: ((i * 61.13 + 18.7) % (width + 108)) - 26,
    offset: (i * 0.6180339887 + 0.09) % 1,
    length: 10 + ((i * 7.71) % 23)
  }));
  return Array.from({ length: RATE }, (_, frame) => {
    const thin = new Path2D();
    const bright = new Path2D();
    drops.forEach((drop, i) => {
      const cycles = i % 8 === 0 ? 2 : 1;
      const phase = ((frame / RATE) * cycles + drop.offset) % 1;
      const y = phase * (height + 110) - 55;
      const x = drop.x - y * 0.155;
      const line = i % 4 === 0 ? bright : thin;
      line.moveTo(x, y);
      line.lineTo(x - drop.length * 0.155, y + drop.length);
    });
    return { thin, bright };
  });
}

export interface Glow {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rainy window glass and a flickering lamp layered over a plate. */
export class NightWindow {
  world: HTMLElement;
  canvas: HTMLCanvasElement;
  on = false;
  private lamp: HTMLDivElement;
  private ctx: CanvasRenderingContext2D;
  private clip: Path2D;
  private frames: RainFrame[];
  private raw: HTMLImageElement;
  private x: number;
  private y: number;

  constructor(
    private lens: GhostLens,
    art: string,
    private panes: Polygon[],
    private dim: number,
    glow: Glow,
    count: number
  ) {
    this.world = $(lens.fit === "cover" ? "landing-effects" : "player-effects");
    this.canvas = make("canvas", "scene-exterior");
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.hidden = true;
    lens.surface.prepend(this.canvas);
    this.lamp = make("div", "scene-lamp");
    this.lamp.style.left = glow.x + "%";
    this.lamp.style.top = glow.y + "%";
    this.lamp.style.width = glow.w + "%";
    this.lamp.style.height = glow.h + "%";
    this.world.append(this.lamp);

    const points = panes.flat();
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    this.x = Math.min(...xs) - 1;
    this.y = Math.min(...ys) - 1;
    this.canvas.width = Math.max(...xs) - this.x + 1;
    this.canvas.height = Math.max(...ys) - this.y + 1;
    this.ctx = this.canvas.getContext("2d")!;
    this.clip = new Path2D(panePath(panes, this.x, this.y));
    this.frames = rainPaths(this.canvas.width, this.canvas.height, count);
    this.cutout();
    this.raw = new Image();
    this.raw.src = art;
    this.raw.addEventListener("load", () => this.draw(0));
  }

  measure(box: Box): void {
    const { x, y, width, height } = box;
    const scene = this.lens.surface;
    for (const [key, value] of [["left", x], ["top", y], ["width", width], ["height", height]] as const) {
      scene.style.setProperty("--scene-" + key, value + "px");
      this.world.style[key] = value + "px";
    }
    const scaleX = width / photoSize.width;
    const scaleY = height / photoSize.height;
    this.canvas.style.left = x + this.x * scaleX + "px";
    this.canvas.style.top = y + this.y * scaleY + "px";
    this.canvas.style.width = this.canvas.width * scaleX + "px";
    this.canvas.style.height = this.canvas.height * scaleY + "px";
  }

  cutout(shape?: Polygon): void {
    const holes = shape ? [...this.panes, shape] : this.panes;
    this.lens.surface.style.setProperty("--window-mask", windowMask(holes));
  }

  show(on: boolean): void {
    this.on = on;
    this.canvas.hidden = !on;
    this.lamp.hidden = !on;
    this.lens.surface.classList.toggle("weather-active", on);
    if (on) this.draw(0);
  }

  draw(frame: number): void {
    if (!this.on || !this.raw.naturalWidth) return;
    const { ctx, x, y, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.clip(this.clip);
    ctx.filter = "brightness(" + this.dim + ") saturate(.84)";
    ctx.drawImage(this.raw, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    ctx.filter = "none";
    if (!reduced.matches) {
      const rain = this.frames[frame];
      ctx.lineCap = "round";
      ctx.lineWidth = 1.03;
      ctx.strokeStyle = "rgba(181,211,228,.35)";
      ctx.stroke(rain.thin);
      ctx.lineWidth = 1.32;
      ctx.strokeStyle = "rgba(210,227,231,.56)";
      ctx.stroke(rain.bright);
      const light = 0.027 + 0.019 * Math.sin((frame * 2 * Math.PI) / RATE);
      ctx.fillStyle = "rgba(141,180,225," + light + ")";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
    canvas.dataset.frame = String(frame);
  }
}

export interface WeatherLoop {
  (): void;
  dispose(): void;
}

/** Drives rain for whichever scene is active. Pauses for reduced motion and hidden tabs. */
export function weatherLoop(...scenes: NightWindow[]): WeatherLoop {
  let timer: ReturnType<typeof setInterval> | undefined;
  const refresh = (() => {
    clearInterval(timer);
    const scene = scenes.find(item => item.on);
    if (!scene) return;
    scene.draw(0);
    if (reduced.matches || document.hidden) return;
    const start = performance.now();
    let previous = 0;
    timer = setInterval(() => {
      const frame = Math.floor((performance.now() - start) / MS_PER_FRAME) % RATE;
      if (frame === previous) return;
      previous = frame;
      scene.draw(frame);
    }, MS_PER_FRAME);
  }) as WeatherLoop;
  reduced.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  refresh.dispose = () => {
    clearInterval(timer);
    reduced.removeEventListener("change", refresh);
    document.removeEventListener("visibilitychange", refresh);
    scenes.forEach(scene => scene.canvas.remove());
  };
  return refresh;
}

/** Positions a node over a plate rectangle given in native scene pixels. */
export function placePlate(node: HTMLElement, rect: [number, number, number, number]): void {
  const [x, y, width, height] = rect;
  node.style.left = (100 * x) / photoSize.width + "%";
  node.style.top = (100 * y) / photoSize.height + "%";
  node.style.width = (100 * width) / photoSize.width + "%";
  node.style.height = (100 * height) / photoSize.height + "%";
}

export function artImage(className: string, src: string): HTMLImageElement {
  const image = make("img", className);
  image.src = src;
  image.alt = "";
  image.draggable = false;
  return image;
}

/** Short burst of glints where a clue was found. Skipped in reduced-motion mode. */
export function sprinkle(world: HTMLElement, point: Point, duration: number): void {
  if (reduced.matches) return;
  const glint = make("div", "discover-glint transient");
  const left = point.x * 100 + "%";
  const top = point.y * 100 + "%";
  glint.style.left = left;
  glint.style.top = top;
  world.append(glint);
  const particles: HTMLElement[] = [glint];
  const scale = Math.min(1, world.clientWidth / 760);
  for (let i = 0; i < 15; i += 1) {
    const fleck = make("span", "spell-spark transient");
    const angle = i * 2.3999632;
    const length = (26 + ((i * 23.6) % 77)) * scale;
    fleck.style.left = left;
    fleck.style.top = top;
    fleck.style.setProperty("--fall-x", Math.cos(angle) * length + "px");
    fleck.style.setProperty("--fall-y", Math.sin(angle) * length * 0.73 - 17 * scale + "px");
    fleck.style.setProperty("--size", 2.2 + ((i * 1.52) % 3.7) + "px");
    fleck.style.setProperty("--life", 565 + ((i * 113) % 300) + "ms");
    fleck.style.setProperty("--wait", ((i * 28) % 160) + "ms");
    world.append(fleck);
    particles.push(fleck);
  }
  setTimeout(() => particles.forEach(node => node.remove()), duration);
}
