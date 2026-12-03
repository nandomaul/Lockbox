import { clamp, isLit, toSurface } from "../domain/geometry";
import type { Box, Fit, Point } from "../domain/types";
import { arrows, icon, imageBox, localPointer, make, placeAt } from "./dom";

export interface LensClue {
  id: string;
  title: string;
  x: number;
  y: number;
}

export interface LensHooks {
  onCollect(id: string): void;
  onGeometry?(box: Box): void;
  /** Return false to refuse an inspection. */
  canInspect?(id: string): boolean | undefined;
  /** Return false to keep an object hidden from the light. */
  isVisible?(clue: LensClue): boolean | undefined;
  sizeTarget?(button: HTMLButtonElement, id: string, box: Box): void;
}

interface LensItem {
  clue: LensClue;
  button: HTMLButtonElement;
}

/**
 * Ghost Lens: a dimmed photo with a lit copy revealed through a moving radial mask.
 * The mask follows CSS variables (--light-x/y, --radius); clue buttons live over the image.
 */
export class GhostLens {
  surface: HTMLElement;
  fit: Fit;
  photo: HTMLImageElement;
  lit: HTMLImageElement;
  markers: HTMLElement;
  box: Box | null = null;
  radius = 0;
  active = false;
  found = new Set<string>();
  center: Point = { x: 0.56, y: 0.51 };
  private direct = false;
  private items: LensItem[] = [];
  private frame = 0;
  private touch: number | undefined;
  private lastPointerType = "";
  private touchClickTarget: Element | null = null;

  constructor(surface: HTMLElement, private hooks: LensHooks) {
    this.surface = surface;
    this.photo = surface.querySelector(".photo-dim") as HTMLImageElement;
    this.lit = surface.querySelector(".photo-lit") as HTMLImageElement;
    this.markers = surface.querySelector(".lens-markers") as HTMLElement;
    this.fit = (surface.dataset.fit as Fit) || "contain";

    this.photo.addEventListener("load", () => this.refresh());
    new ResizeObserver(() => this.refresh()).observe(surface);

    surface.addEventListener("pointerdown", event => {
      this.lastPointerType = event.pointerType;
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      const target = event.target as Element;
      this.touchClickTarget = target.closest(".lens-marker");
      if (target.closest("button")) {
        if (this.direct || !this.touchClickTarget) this.pointAt(localPointer(event, surface), false);
        return;
      }
      this.touch = event.pointerId;
      surface.setPointerCapture(event.pointerId);
      this.pointAt(localPointer(event, surface), false);
    });
    surface.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" && this.touch !== event.pointerId) return;
      this.pointAt(localPointer(event, surface), event.pointerType === "mouse");
    });
    surface.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") this.pointAt(localPointer(event, surface), true);
    });
    surface.addEventListener("pointerleave", event => {
      if (event.pointerType !== "mouse") return;
      surface.classList.remove("has-mouse", "is-tracking");
      if (!surface.contains(document.activeElement)) {
        this.active = false;
        this.queuePaint();
      }
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
      surface.addEventListener(name, event => {
        if (this.touch === (event as PointerEvent).pointerId) this.touch = undefined;
      });
    }
    surface.addEventListener("keydown", event => this.onKey(event));
  }

  /** Loads a scene. With `direct`, objects are tappable without the light (story chapters). */
  load(source: string, clues: readonly LensClue[], direct = false): void {
    this.found = new Set();
    this.direct = direct;
    this.active = false;
    this.center = { x: 0.56, y: 0.51 };
    this.surface.classList.remove("has-mouse", "is-tracking", "on-discovery");
    this.items = clues.map(clue => {
      const button = make("button", direct ? "lens-marker stage-object-target" : "lens-marker");
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("aria-label", direct ? "Inspect " + clue.title.toLowerCase() : "Collect revealed clue");
      button.dataset.clue = clue.id;
      button.append(icon("sigil"));
      button.addEventListener("click", event => {
        const touchClick = this.lastPointerType === "touch" || this.lastPointerType === "pen";
        // A tap that aimed the beam only becomes an inspect action on the next tap.
        if (!this.direct && event.detail && touchClick && this.touchClickTarget !== button) return;
        this.collect(clue.id);
      });
      return { clue, button };
    });
    this.markers.replaceChildren(...this.items.map(item => item.button));
    if (this.photo.getAttribute("src") !== source) {
      this.photo.src = source;
      this.lit.src = source;
    }
    this.refresh();
  }

  refresh(): void {
    this.box = imageBox(this.photo, this.surface, this.fit);
    if (!this.box) return;
    const shorter = Math.min(this.surface.clientWidth, this.surface.clientHeight);
    this.radius = this.fit === "cover" ? clamp(shorter * 0.235, 60, 208) : clamp(shorter * 0.24, 44, 155);
    this.surface.style.setProperty("--radius", this.radius + "px");
    for (const { clue, button } of this.items) {
      placeAt(button, toSurface(this.box, clue));
      if (this.direct) this.hooks.sizeTarget?.(button, clue.id, this.box);
    }
    this.hooks.onGeometry?.(this.box);
    this.queuePaint();
  }

  pointAt(point: Point, mouse: boolean): void {
    const width = this.surface.clientWidth;
    const height = this.surface.clientHeight;
    if (!width || !height) return;
    this.center = { x: clamp(point.x / width), y: clamp(point.y / height) };
    this.active = true;
    this.surface.classList.add("is-tracking");
    this.surface.classList.toggle("has-mouse", mouse);
    this.queuePaint();
  }

  queuePaint(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  /** Objects currently inside the lit disc. */
  revealed(): LensItem[] {
    if (!this.active || !this.box) return [];
    const centre = { x: this.center.x * this.surface.clientWidth, y: this.center.y * this.surface.clientHeight };
    return this.items.filter(({ clue }) => {
      if (this.found.has(clue.id) || this.hooks.isVisible?.(clue) === false) return false;
      return isLit(centre, toSurface(this.box!, clue), this.radius);
    });
  }

  paint(): void {
    this.surface.style.setProperty("--light-x", 100 * this.center.x + "%");
    this.surface.style.setProperty("--light-y", 100 * this.center.y + "%");
    const revealed = new Set(this.revealed().map(item => item.clue.id));
    for (const { clue, button } of this.items) {
      const visible = revealed.has(clue.id);
      button.classList.toggle("is-revealed", visible);
      button.classList.toggle("is-collected", this.found.has(clue.id));
      button.tabIndex = (visible || this.direct) && !this.found.has(clue.id) ? 0 : -1;
    }
  }

  collect(id: string): void {
    if (this.found.has(id) || (!this.direct && !this.revealed().some(({ clue }) => clue.id === id))) return;
    if (this.hooks.canInspect?.(id) === false) return;
    this.found.add(id);
    this.surface.classList.remove("on-discovery");
    void this.surface.offsetWidth;
    this.surface.classList.add("on-discovery");
    this.paint();
    if (this.surface.contains(document.activeElement)) this.surface.focus({ preventScroll: true });
    this.hooks.onCollect(id);
  }

  /** Moves the light onto an object (used by Hint). */
  guideTo(id: string): void {
    this.refresh();
    const target = this.items.find(item => item.clue.id === id);
    if (!target || !this.box) return;
    this.pointAt(toSurface(this.box, target.clue), false);
    this.paint();
    this.surface.focus({ preventScroll: true });
  }

  private onKey(event: KeyboardEvent): void {
    if (event.target !== this.surface) return;
    const arrow = arrows[event.key];
    if (arrow) {
      event.preventDefault();
      const step = event.shiftKey ? 7 : Math.max(11, Math.round((this.radius || 50) / 5));
      this.pointAt(
        {
          x: this.center.x * this.surface.clientWidth + arrow[0] * step,
          y: this.center.y * this.surface.clientHeight + arrow[1] * step
        },
        false
      );
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const next = this.revealed()[0];
      if (next) this.collect(next.clue.id);
    }
  }
}

