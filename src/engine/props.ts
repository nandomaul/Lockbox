import { assetUrl } from "../content/chapters";
import { preloadAsset } from "../content/library";
import { libraryAsset, type LibraryAsset } from "../domain/library";
import type { Box, Clue, MotionPreset, Prop } from "../domain/types";
import { make, reduced } from "./dom";
import type { GhostLens } from "./ghostLens";

export type PlacedProp = Clue & { prop: Prop; x: number; y: number };

export const hasProp = (clue: Clue): clue is PlacedProp =>
  Boolean(clue.prop && libraryAsset(clue.prop.asset)) && clue.x !== null && clue.y !== null;

/** Builds the DOM for a library object. Position and size come from `placeProp`. */
export function propElement(clue: PlacedProp): HTMLElement {
  const asset = libraryAsset(clue.prop.asset)!;
  preloadAsset(asset);
  const node = make("div", "scene-prop");
  node.dataset.asset = asset.id;
  node.dataset.clue = clue.id;
  node.dataset.motion = asset.motion;
  const art = make("div", "scene-prop-art");
  art.style.aspectRatio = String(asset.aspect);
  if (asset.ground) {
    const shadow = make("span", "scene-prop-shadow");
    shadow.style.left = ((1 - asset.ground.width) / 2) * 100 + "%";
    shadow.style.width = asset.ground.width * 100 + "%";
    shadow.style.top = asset.ground.y * 100 + "%";
    art.append(shadow);
  }
  for (const layer of asset.layers) {
    const image = make("img", "scene-prop-layer");
    image.src = assetUrl(layer.path);
    image.alt = "";
    image.draggable = false;
    image.dataset.role = layer.role;
    if (layer.rect) {
      const [left, top, width, height] = layer.rect;
      Object.assign(image.style, { left: left * 100 + "%", top: top * 100 + "%", width: width * 100 + "%", height: height * 100 + "%" });
    }
    art.append(image);
  }
  node.append(art);
  placeProp(node, clue);
  return node;
}

/** Applies centre, width, rotation and stacking order. Units are fractions of the photo. */
export function placeProp(node: HTMLElement, clue: PlacedProp): void {
  node.style.left = clue.x * 100 + "%";
  node.style.top = clue.y * 100 + "%";
  node.style.width = clue.prop.scale * 100 + "%";
  node.style.zIndex = String(clue.prop.layer + 1);
  node.style.setProperty("--prop-rotation", clue.prop.rotation + "deg");
  node.style.setProperty("--prop-brightness", String(clue.prop.brightness ?? 1));
  node.classList.toggle("has-shadow", Boolean(clue.prop.shadow));
}

/** Jumps to the inspected pose (used when restoring progress and in reduced-motion mode). */
export function settleProp(node: HTMLElement, asset: LibraryAsset): void {
  node.classList.add("is-revealed", "is-settled");
  if (asset.frames) {
    const base = node.querySelector<HTMLImageElement>('[data-role="base"]');
    if (base) base.src = assetUrl(asset.frames.paths[asset.frames.paths.length - 1]);
  }
}

/** Plays the inspection animation. `motion` is the creator's choice; "asset" uses the object's own artwork. */
export function playProp(node: HTMLElement, asset: LibraryAsset, motion: MotionPreset): void {
  if (reduced.matches || motion === "none") {
    settleProp(node, asset);
    return;
  }
  const own = motion === "asset" || motion === "auto" || motion === "chapter";
  if (own && asset.frames) {
    const base = node.querySelector<HTMLImageElement>('[data-role="base"]');
    const { paths, times } = asset.frames;
    paths.forEach((path, index) => setTimeout(() => { if (base) base.src = assetUrl(path); }, times[index]));
    setTimeout(() => node.classList.add("is-revealed"), times[times.length - 1]);
    return;
  }
  if (!own) {
    const art = node.querySelector<HTMLElement>(".scene-prop-art")!;
    art.dataset.play = motion;
    art.addEventListener("animationend", () => delete art.dataset.play, { once: true });
  }
  node.classList.add("is-revealed");
  if (!own && asset.frames) settleProp(node, asset);
}

interface StageItem {
  clue: PlacedProp;
  asset: LibraryAsset;
  nodes: HTMLElement[];
}

/**
 * Placed objects inside a Ghost Lens scene. Each object is drawn twice: once dimmed under the
 * lit photo and once inside the beam, so objects light up exactly like the photograph does.
 * Objects marked "lens" exist only in the beam.
 */
export class PropStage {
  private dim: HTMLElement;
  private lit: HTMLElement;
  private worlds: HTMLElement[];
  private items = new Map<string, StageItem>();

  constructor(lens: GhostLens) {
    this.dim = make("div", "prop-stage prop-stage-dim");
    this.lit = make("div", "prop-stage prop-stage-lit");
    for (const layer of [this.dim, this.lit]) {
      layer.setAttribute("aria-hidden", "true");
      layer.append(make("div", "prop-world"));
    }
    lens.photo.after(this.dim);
    lens.lit.after(this.lit);
    this.worlds = [this.dim.firstElementChild as HTMLElement, this.lit.firstElementChild as HTMLElement];
  }

  get size(): number {
    return this.items.size;
  }

  mount(clues: readonly Clue[]): void {
    this.items.clear();
    for (const world of this.worlds) world.replaceChildren();
    for (const clue of clues) {
      if (!hasProp(clue)) continue;
      const asset = libraryAsset(clue.prop.asset)!;
      const nodes: HTMLElement[] = [];
      this.worlds.forEach((world, index) => {
        if (index === 0 && clue.prop.visibility === "lens") return;
        const node = propElement(clue);
        world.append(node);
        nodes.push(node);
      });
      this.items.set(clue.id, { clue, asset, nodes });
    }
  }

  resize(box: Box): void {
    for (const world of this.worlds) {
      Object.assign(world.style, { left: box.x + "px", top: box.y + "px", width: box.width + "px", height: box.height + "px" });
    }
  }

  /** Shows or hides objects; collected items leave the scene. */
  sync(isVisible: (clue: Clue) => boolean, found: ReadonlySet<string>): void {
    for (const { clue, nodes } of this.items.values()) {
      const collected = clue.interaction.type === "collect" && found.has(clue.id);
      for (const node of nodes) {
        node.hidden = !isVisible(clue) && !found.has(clue.id);
        node.classList.toggle("is-collected", collected);
      }
    }
  }

  discover(clue: Clue, restoring = false): boolean {
    const item = this.items.get(clue.id);
    if (!item) return false;
    for (const node of item.nodes) {
      if (restoring) settleProp(node, item.asset);
      else playProp(node, item.asset, clue.interaction.animation);
    }
    return true;
  }
}
