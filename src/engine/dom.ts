import { fitImage, parseObjectPosition } from "../domain/geometry";
import type { Box, Fit, Point } from "../domain/types";

export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error("Missing element #" + id);
  return node as T;
}

export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  content?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

export function icon(name: string): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#icon-" + name);
  svg.append(use);
  return svg;
}

export function placeAt(node: HTMLElement, point: Point): void {
  node.style.left = point.x + "px";
  node.style.top = point.y + "px";
}

export function localPointer(event: { clientX: number; clientY: number }, surface: HTMLElement): Point {
  const rect = surface.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

/** Rendered image rectangle inside `surface`, including object-fit and object-position. */
export function imageBox(image: HTMLImageElement, surface: HTMLElement, fit: Fit): Box | null {
  return fitImage(
    { width: image.naturalWidth, height: image.naturalHeight },
    { width: surface.clientWidth, height: surface.clientHeight },
    fit,
    parseObjectPosition(getComputedStyle(image).objectPosition)
  );
}

export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** Native scene size shared by every approved plate. */
export const photoSize = { width: 1672, height: 941 };

export const arrows: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0]
};
