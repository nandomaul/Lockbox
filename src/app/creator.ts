import { chapters } from "../content/chapters";
import { LIBRARY, preloadAsset, thumbnailUrl } from "../content/library";
import { chapterForImage } from "../content/plates";
import { blankTemplate, chapterTemplate, newClueId, objectFromAsset, TEMPLATE_BLANK, templateOptions } from "../content/templates";
import { draftProblem, MAX_CLUES, MAX_LAYER, MAX_PROP_SCALE, MIN_PROP_SCALE } from "../domain/experience";
import { clamp, isPlaced, toImage, toSurface } from "../domain/geometry";
import { canRedo, canUndo, createHistory, record, redo, undo, type History } from "../domain/history";
import {
  dependencies, hasChapterAnimation, interactionSettings, interactionTypes, motionPresets, reachableOrder
} from "../domain/interactions";
import { libraryAsset } from "../domain/library";
import type { Box, Clue, Experience, Interaction, Point } from "../domain/types";
import { $, arrows, icon, imageBox, localPointer, make, placeAt } from "../engine/dom";
import { hasProp, placeProp, propElement, type PlacedProp } from "../engine/props";
import { loadDraft, saveDraft } from "../storage/drafts";
import { downloadExperience, preparePhoto, readExperienceFile, restoreDraft } from "./files";
import type { Game } from "./game";

interface Setup {
  draft: Experience;
  selected: string | null;
  changed: boolean;
  placing: boolean;
  point: Point | null;
  previewed: boolean;
  exported: boolean;
  testing: boolean;
  /** The creator picked a template or uploaded a photo (onboarding step 1). */
  sceneChosen: boolean;
}

type DragMode = "move" | "resize" | "rotate";

interface Drag {
  id: string;
  mode: DragMode;
  pointer: number;
  start: Point;
  center: Point;
  scale: number;
  rotation: number;
  moved: boolean;
}

const GUIDE_KEY = "lockbox.creator.guide";
const positionLabel = (index: number): string => String(index + 1).padStart(2, "0");
const quote = (text: string): string => "“" + (text.trim() || "Untitled object") + "”";

/** Undo snapshots share the (large, immutable) image string and copy everything else. */
const snapshot = (draft: Experience): Experience => ({ ...draft, clues: structuredClone(draft.clues) });
const sameDraft = (a: Experience, b: Experience): boolean =>
  a.image === b.image && a.title === b.title && a.opening === b.opening && a.reward === b.reward &&
  JSON.stringify(a.clues) === JSON.stringify(b.clues);

/** Creator Studio: photo, object library, placement, conditions, preview, undo, export and import. */
export function createCreator(game: Game): { show(): void } {
  const editorFrame = $("editor-frame");
  const editorPhoto = $<HTMLImageElement>("editor-photo");
  const propsWorld = $("editor-props");
  const links = $("editor-links") as unknown as SVGSVGElement;
  const initialDraft = chapterTemplate(chapters[0]);
  const setup: Setup = {
    draft: initialDraft, selected: initialDraft.clues[0].id, changed: false, placing: false, point: null,
    previewed: false, exported: false, testing: false, sceneChosen: false
  };
  let history: History<Experience> = createHistory(snapshot(initialDraft));
  let drag: Drag | null = null;

  const activeClue = (): Clue | undefined => setup.draft.clues.find(clue => clue.id === setup.selected);
  const box = (): Box | null => imageBox(editorPhoto, editorFrame, "contain");
  const feedback = (text: string): void => { $("canvas-feedback").textContent = text; };

  // History

  function commit(): void {
    history = record(history, snapshot(setup.draft), sameDraft);
    setup.changed = true;
    updateHistoryButtons();
  }

  function updateHistoryButtons(): void {
    $<HTMLButtonElement>("undo").disabled = !canUndo(history);
    $<HTMLButtonElement>("redo").disabled = !canRedo(history);
  }

  function travel(direction: "undo" | "redo"): void {
    commit();
    const next = direction === "undo" ? undo(history) : redo(history);
    if (next === history) return;
    history = next;
    stopPlacing();
    setup.draft = snapshot(history.present);
    if (!activeClue()) setup.selected = setup.draft.clues[0]?.id ?? null;
    renderCreator();
    updateHistoryButtons();
    feedback(direction === "undo" ? "Undone." : "Redone.");
  }

  /** Starts a fresh history, e.g. after loading a template or a saved draft. */
  function resetHistory(): void {
    history = createHistory(snapshot(setup.draft));
    updateHistoryButtons();
  }

  // Validation and the action bar

  function updateDraftActions(message?: string): void {
    const problem = draftProblem(setup.draft);
    $("draft-name").textContent = setup.draft.title.trim() || "Untitled mystery";
    $<HTMLButtonElement>("preview-experience").disabled = Boolean(problem);
    $<HTMLButtonElement>("export-experience").disabled = Boolean(problem);
    $<HTMLButtonElement>("add-clue").disabled = setup.draft.clues.length >= MAX_CLUES;
    for (const button of $("asset-library").querySelectorAll("button")) {
      (button as HTMLButtonElement).disabled = setup.draft.clues.length >= MAX_CLUES;
    }
    $<HTMLButtonElement>("place-clue").disabled = !activeClue() || Boolean(activeClue()?.prop);
    const status = $("draft-feedback");
    if (message !== undefined || problem || status.dataset.problem === "true") {
      status.dataset.problem = String(Boolean(problem));
      const text = message || problem;
      if (status.textContent !== text) status.textContent = text;
    }
    renderGuide();
  }

  // Onboarding

  function renderGuide(): void {
    const { draft } = setup;
    const steps: [string, boolean][] = [
      ["Upload your photo, or pick a template", draft.image.startsWith("data:") || setup.sceneChosen],
      ["Drag objects from the library onto the photo", draft.clues.some(clue => clue.prop || isPlaced(clue))],
      ["Connect them: a key that unlocks a box, an object that reveals another", draft.clues.some(clue => {
        const i = clue.interaction;
        return Boolean(i.after || i.requiredItem.trim() || i.trigger || i.initialState === "hidden");
      })],
      ["Write a secret message in an object and a final letter", Boolean(draft.title.trim() && draft.reward.trim())],
      ["Preview and solve it yourself", setup.previewed],
      ["Export the .lockbox file and share it", setup.exported]
    ];
    $("guide-steps").replaceChildren(...steps.map(([text, done], index) => {
      const item = make("li", done ? "is-done" : "");
      const mark = make("span", "guide-step-mark", done ? undefined : String(index + 1));
      if (done) mark.append(icon("check"));
      item.append(mark, make("span", "", text));
      item.setAttribute("aria-label", text + (done ? ", done" : ""));
      return item;
    }));
  }

  function setGuide(visible: boolean): void {
    $("creator-guide").hidden = !visible;
    $("toggle-guide").setAttribute("aria-pressed", String(visible));
    try {
      localStorage.setItem(GUIDE_KEY, visible ? "shown" : "hidden");
    } catch {
      // Guide preference is optional.
    }
  }

  // Rendering

  function updateEditorImages(): void {
    const src = setup.draft.image;
    if (editorPhoto.getAttribute("src") !== src) {
      editorPhoto.src = src;
      $<HTMLImageElement>("editor-thumbnail").src = src;
    }
  }

  function placeWorld(node: HTMLElement | SVGSVGElement, rect: Box): void {
    Object.assign(node.style, { left: rect.x + "px", top: rect.y + "px", width: rect.width + "px", height: rect.height + "px" });
  }

  function renderEditorProps(rect: Box): void {
    placeWorld(propsWorld, rect);
    propsWorld.replaceChildren(...setup.draft.clues.flatMap((clue, index) => {
      if (!hasProp(clue)) return [];
      const node = propElement(clue);
      node.classList.toggle("is-selected", clue.id === setup.selected);
      node.classList.toggle("is-lens-only", clue.prop.visibility === "lens");
      node.append(make("span", "prop-badge", positionLabel(index)));
      if (clue.id === setup.selected) {
        const resize = make("span", "prop-handle prop-handle-resize");
        resize.dataset.handle = "resize";
        const rotate = make("span", "prop-handle prop-handle-rotate");
        rotate.dataset.handle = "rotate";
        node.append(resize, rotate);
      }
      return [node];
    }));
    updateLensTest();
  }

  /** Dashed lines from each object to the objects that wait on it. */
  function renderLinks(rect: Box): void {
    placeWorld(links, rect);
    const ns = "http://www.w3.org/2000/svg";
    const clues = setup.draft.clues;
    const byId = new Map(clues.map(clue => [clue.id, clue]));
    const lines: SVGElement[] = [];
    for (const clue of clues) {
      if (!isPlaced(clue)) continue;
      for (const id of dependencies(clue, clues)) {
        const from = byId.get(id);
        if (!from || !isPlaced(from)) continue;
        const kind = from.interaction.trigger === clue.id ? "trigger" : clue.interaction.after === id ? "after" : "item";
        const line = document.createElementNS(ns, "line");
        for (const [key, value] of Object.entries({ x1: from.x, y1: from.y, x2: clue.x, y2: clue.y })) line.setAttribute(key, String(value));
        line.setAttribute("class", "editor-link editor-link-" + kind);
        line.setAttribute("vector-effect", "non-scaling-stroke");
        lines.push(line);
      }
    }
    links.replaceChildren(...lines);
  }

  function renderEditorPins(): void {
    const rect = box();
    if (!rect) return;
    renderEditorProps(rect);
    renderLinks(rect);
    $("editor-pins").replaceChildren(...setup.draft.clues.flatMap((clue, index) => {
      if (!isPlaced(clue) || clue.prop) return [];
      const pin = make("button", "editor-pin", positionLabel(index));
      pin.type = "button";
      pin.setAttribute("aria-label", "Select hotspot " + (index + 1));
      pin.setAttribute("aria-pressed", String(clue.id === setup.selected));
      pin.addEventListener("click", () => selectEditor(clue.id));
      placeAt(pin, toSurface(rect, clue));
      return [pin];
    }));
    drawPlacement();
  }

  function describeConditions(clue: Clue): string[] {
    const i = clue.interaction;
    const clues = setup.draft.clues;
    const parts: string[] = [];
    if (i.initialState === "hidden") {
      const by = clues.filter(item => item.interaction.trigger === clue.id).map(item => quote(item.title));
      parts.push(by.length ? "Hidden until " + by.join(" or ") + " is inspected." : "Hidden, and nothing reveals it yet.");
    }
    if (clue.prop?.visibility === "lens") parts.push("Only visible under the Ghost Lens.");
    if (i.after) parts.push("Opens after " + quote(clues.find(item => item.id === i.after)?.title ?? "") + ".");
    if (i.requiredItem.trim()) parts.push("Locked until the player carries “" + i.requiredItem.trim() + "”.");
    if (i.rewardItem.trim()) parts.push("Gives “" + i.rewardItem.trim() + "”.");
    if (i.trigger) parts.push("Reveals " + quote(clues.find(item => item.id === i.trigger)?.title ?? "") + ".");
    return parts;
  }

  function renderEditorList(): void {
    const reachable = new Set(reachableOrder(setup.draft.clues));
    $("studio-clues").replaceChildren(...setup.draft.clues.map((clue, index) => {
      const item = make("li");
      const button = make("button", "studio-clue");
      button.type = "button";
      button.dataset.clueId = clue.id;
      button.setAttribute("aria-pressed", String(clue.id === setup.selected));
      if (!reachable.has(clue.id)) button.dataset.blocked = "true";
      const text = make("span", "studio-clue-text");
      text.append(make("span", "studio-clue-title", clue.title.trim() || "Untitled clue"));
      const meta = describeConditions(clue).join(" ");
      if (meta || !reachable.has(clue.id)) {
        text.append(make("span", "studio-clue-meta", !reachable.has(clue.id) ? "Unreachable. " + meta : meta));
      }
      button.append(make("span", "", positionLabel(index)), text);
      button.addEventListener("click", () => selectEditor(clue.id, true));
      item.append(button);
      return item;
    }));
  }

  function selectOptions(select: HTMLSelectElement, items: [string, string][], value?: string): void {
    select.replaceChildren(...items.map(([key, title]) => {
      const option = make("option", "", title);
      option.value = key;
      return option;
    }));
    if (value !== undefined) select.value = value;
  }

  function renderInteractionInspector(clue: Clue): void {
    const settings = clue.interaction;
    const source = chapterForImage(setup.draft.image);
    const presets = (Object.entries(motionPresets) as [string, string][]).filter(([key]) =>
      (key !== "chapter" || hasChapterAnimation(clue.id, source?.id)) && (key !== "asset" || Boolean(clue.prop))
    );
    const animation = $<HTMLSelectElement>("interaction-animation");
    selectOptions(animation, presets, settings.animation);
    if (!animation.value) animation.value = "auto";
    const others = setup.draft.clues.filter(item => item.id !== clue.id);
    const named = others.map((item): [string, string] => [item.id, item.title || "Untitled object"]);
    selectOptions($<HTMLSelectElement>("interaction-after"), [["", "Anytime"], ...named], settings.after);
    selectOptions($<HTMLSelectElement>("interaction-trigger"), [["", "None"], ...named], settings.trigger);
    const items = Array.from(new Set(others.map(item => item.interaction.rewardItem.trim()).filter(Boolean)));
    const required = settings.requiredItem.trim();
    const itemOptions: [string, string][] = [["", items.length ? "Nothing" : "Nothing (no object gives an item yet)"], ...items.map((item): [string, string] => [item, item])];
    if (required && !items.some(item => item.toLowerCase() === required.toLowerCase())) {
      itemOptions.push([settings.requiredItem, required + " (no object gives this)"]);
    }
    selectOptions($<HTMLSelectElement>("interaction-required"), itemOptions);
    $<HTMLSelectElement>("interaction-required").value =
      itemOptions.find(([key]) => key.trim().toLowerCase() === required.toLowerCase())?.[0] ?? "";
    $<HTMLSelectElement>("interaction-type").value = settings.type;
    $<HTMLSelectElement>("interaction-state").value = settings.initialState;
    $<HTMLInputElement>("interaction-reward").value = settings.rewardItem;
  }

  function renderPropInspector(clue: Clue): void {
    const fieldset = $("prop-inspector");
    fieldset.hidden = !clue.prop;
    if (!clue.prop) return;
    const scale = Math.round(clue.prop.scale * 100);
    $<HTMLInputElement>("prop-scale").value = String(scale);
    $("prop-scale-value").textContent = scale + "%";
    $<HTMLInputElement>("prop-rotation").value = String(Math.round(clue.prop.rotation));
    $("prop-rotation-value").textContent = Math.round(clue.prop.rotation) + "°";
    $("prop-layer-value").textContent = String(clue.prop.layer + 1);
    $<HTMLSelectElement>("prop-visibility").value = clue.prop.visibility;
  }

  function renderInspector(): void {
    const clue = activeClue();
    $("edit-details").setAttribute("aria-pressed", String(!clue));
    $("clue-inspector").hidden = !clue;
    $("details-inspector").hidden = Boolean(clue);
    if (clue) {
      $<HTMLInputElement>("clue-title").value = clue.title;
      $<HTMLTextAreaElement>("clue-text").value = clue.text;
      $<HTMLInputElement>("clue-digit").value = clue.digit;
      $("digit-label").textContent = "Lock digit • position " + (setup.draft.clues.indexOf(clue) + 1);
      $("object-flow").textContent = describeConditions(clue).join(" ") || "Ready from the start.";
      renderPropInspector(clue);
      renderInteractionInspector(clue);
      return;
    }
    $<HTMLInputElement>("project-title").value = setup.draft.title;
    $<HTMLTextAreaElement>("project-description").value = setup.draft.opening;
    $<HTMLTextAreaElement>("project-reward").value = setup.draft.reward;
  }

  function renderCreator(): void {
    updateEditorImages();
    renderEditorList();
    renderEditorPins();
    renderInspector();
    updateDraftActions();
  }

  /** Cheap refresh after a property change that does not affect the inspector fields being edited. */
  function refreshScene(): void {
    renderEditorList();
    renderEditorPins();
    const clue = activeClue();
    if (clue) $("object-flow").textContent = describeConditions(clue).join(" ") || "Ready from the start.";
    updateDraftActions("");
  }

  function selectEditor(id: string | null, refocus = false): void {
    stopPlacing();
    setup.selected = id;
    renderCreator();
    if (refocus) ($("studio-clues").querySelector('[data-clue-id="' + id + '"]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function showCreator(): void {
    game.showScreen("creator");
    renderCreator();
    $("creator-title").focus({ preventScroll: true });
  }

  // Library

  function renderLibrary(): void {
    const groups = new Map<string, HTMLElement>();
    const root = $("asset-library");
    root.replaceChildren();
    for (const asset of LIBRARY) {
      let group = groups.get(asset.category);
      if (!group) {
        const section = make("div", "asset-group");
        section.setAttribute("role", "listitem");
        section.append(make("h3", "", asset.category));
        group = make("div", "asset-group-items");
        section.append(group);
        root.append(section);
        groups.set(asset.category, group);
      }
      const button = make("button", "asset-tile");
      button.type = "button";
      button.draggable = true;
      button.dataset.asset = asset.id;
      button.setAttribute("aria-label", "Add " + asset.name);
      button.title = asset.name;
      const image = make("img");
      image.src = thumbnailUrl(asset);
      image.alt = "";
      image.draggable = false;
      button.append(image, make("span", "", asset.name));
      button.addEventListener("click", () => addAsset(asset.id, null));
      button.addEventListener("dragstart", event => {
        event.dataTransfer?.setData("application/x-lockbox-asset", asset.id);
        event.dataTransfer?.setData("text/plain", asset.name);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "copy";
        preloadAsset(asset);
      });
      group.append(button);
    }
  }

  function addAsset(assetId: string, at: Point | null): void {
    if (setup.draft.clues.length >= MAX_CLUES) {
      feedback("A mystery can hold up to " + MAX_CLUES + " objects.");
      return;
    }
    const asset = libraryAsset(assetId);
    if (!asset) return;
    stopPlacing();
    const count = setup.draft.clues.filter(clue => clue.prop).length;
    const point = at ?? { x: clamp(0.5 + ((count % 3) - 1) * 0.12, 0.1, 0.9), y: clamp(0.5 + (Math.floor(count / 3) % 2) * 0.12, 0.1, 0.9) };
    const layer = Math.min(MAX_LAYER, Math.max(-1, ...setup.draft.clues.map(clue => clue.prop?.layer ?? -1)) + 1);
    const clue = objectFromAsset(assetId, point, layer);
    setup.draft.clues.push(clue);
    setup.selected = clue.id;
    commit();
    renderCreator();
    feedback(asset.name + " added." + (asset.lensOnly ? " It only shows under the Ghost Lens." : "") + " Drag it into place.");
  }

  // Placement of invisible hotspots (version 1 objects)

  function drawPlacement(): void {
    const cursor = $("placement-cursor");
    const rect = box();
    cursor.hidden = !setup.placing || !setup.point || !rect;
    if (!cursor.hidden) placeAt(cursor, toSurface(rect!, setup.point!));
  }

  function startPlacing(): void {
    const clue = activeClue();
    if (!clue || clue.prop) return;
    setup.placing = true;
    setup.point = isPlaced(clue) ? { x: clue.x, y: clue.y } : { x: 0.5, y: 0.5 };
    editorFrame.classList.add("is-placing");
    $("place-clue").querySelector("span")!.textContent = "Cancel placement";
    feedback("Click the photo to place the hotspot, or use arrows and Enter.");
    drawPlacement();
    editorFrame.focus({ preventScroll: true });
  }

  function stopPlacing(): void {
    if (!setup.placing) return;
    setup.placing = false;
    editorFrame.classList.remove("is-placing");
    $("placement-cursor").hidden = true;
    $("place-clue").querySelector("span")!.textContent = "Place hotspot";
  }

  function placeClue(point: Point | null): void {
    const clue = activeClue();
    if (!clue || !point) return;
    clue.x = Number(point.x.toFixed(5));
    clue.y = Number(point.y.toFixed(5));
    stopPlacing();
    commit();
    refreshScene();
    feedback("Hotspot placed. Move it any time or open Preview.");
  }

  // Direct manipulation of placed objects

  function propNode(id: string): HTMLElement | null {
    return propsWorld.querySelector('.scene-prop[data-clue="' + id + '"]');
  }

  function updateProp(clue: PlacedProp): void {
    const node = propNode(clue.id);
    if (node) placeProp(node, clue);
    renderPropInspector(clue);
  }

  editorFrame.addEventListener("pointerdown", event => {
    if (setup.placing || event.button > 0) return;
    const target = event.target as HTMLElement;
    const node = target.closest<HTMLElement>(".scene-prop");
    const rect = box();
    if (!node || !rect) return;
    const clue = setup.draft.clues.find(item => item.id === node.dataset.clue);
    if (!clue || !hasProp(clue)) return;
    event.preventDefault();
    if (setup.selected !== clue.id) selectEditor(clue.id);
    const mode = (target.closest<HTMLElement>("[data-handle]")?.dataset.handle as DragMode | undefined) ?? "move";
    const point = localPointer(event, editorFrame);
    drag = {
      id: clue.id, mode, pointer: event.pointerId, start: point, center: toSurface(rect, clue),
      scale: clue.prop.scale, rotation: clue.prop.rotation, moved: false
    };
    editorFrame.setPointerCapture(event.pointerId);
    editorFrame.focus({ preventScroll: true });
  });

  editorFrame.addEventListener("pointermove", event => {
    const rect = box();
    if (!rect) return;
    const point = localPointer(event, editorFrame);
    if (setup.testing) moveLensTest(point, rect);
    if (setup.placing) {
      const target = toImage(rect, point);
      if (target) {
        setup.point = target;
        drawPlacement();
      }
      return;
    }
    if (!drag || drag.pointer !== event.pointerId) return;
    const clue = setup.draft.clues.find(item => item.id === drag!.id);
    if (!clue || !hasProp(clue)) return;
    drag.moved = true;
    if (drag.mode === "move") {
      clue.x = Number(clamp((drag.center.x + point.x - drag.start.x - rect.x) / rect.width).toFixed(5));
      clue.y = Number(clamp((drag.center.y + point.y - drag.start.y - rect.y) / rect.height).toFixed(5));
    } else if (drag.mode === "resize") {
      const before = Math.hypot(drag.start.x - drag.center.x, drag.start.y - drag.center.y) || 1;
      const after = Math.hypot(point.x - drag.center.x, point.y - drag.center.y);
      clue.prop.scale = Number(clamp((drag.scale * after) / before, MIN_PROP_SCALE, MAX_PROP_SCALE).toFixed(4));
    } else {
      const angle = (from: Point): number => (Math.atan2(from.y - drag!.center.y, from.x - drag!.center.x) * 180) / Math.PI;
      let rotation = drag.rotation + angle(point) - angle(drag.start);
      rotation = ((((rotation + 180) % 360) + 360) % 360) - 180;
      clue.prop.rotation = event.shiftKey ? Math.round(rotation / 15) * 15 : Math.round(rotation);
    }
    updateProp(clue);
  });

  function endDrag(event: PointerEvent): void {
    if (!drag || drag.pointer !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) return;
    commit();
    refreshScene();
  }
  editorFrame.addEventListener("pointerup", endDrag);
  editorFrame.addEventListener("pointercancel", endDrag);

  editorFrame.addEventListener("click", event => {
    if (!setup.placing) return;
    const rect = box();
    if (rect) placeClue(toImage(rect, localPointer(event, editorFrame)));
  });

  editorFrame.addEventListener("dragover", event => {
    if (!event.dataTransfer?.types.includes("application/x-lockbox-asset")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    editorFrame.classList.add("is-drop-target");
  });
  editorFrame.addEventListener("dragleave", () => editorFrame.classList.remove("is-drop-target"));
  editorFrame.addEventListener("drop", event => {
    editorFrame.classList.remove("is-drop-target");
    const id = event.dataTransfer?.getData("application/x-lockbox-asset");
    const rect = box();
    if (!id || !rect) return;
    event.preventDefault();
    addAsset(id, toImage(rect, localPointer(event, editorFrame)) ?? null);
  });

  editorFrame.addEventListener("keydown", event => {
    if (event.target !== editorFrame) return;
    if (setup.placing) {
      if (event.key === "Escape") {
        stopPlacing();
        feedback("Placement cancelled.");
      }
      if (event.key === "Enter") {
        event.preventDefault();
        placeClue(setup.point);
      }
      const arrow = arrows[event.key];
      if (arrow && setup.point) {
        event.preventDefault();
        const step = event.shiftKey ? 0.01 : 0.03;
        setup.point = { x: clamp(setup.point.x + arrow[0] * step), y: clamp(setup.point.y + arrow[1] * step) };
        drawPlacement();
      }
      return;
    }
    const clue = activeClue();
    if (!clue || !hasProp(clue)) return;
    const arrow = arrows[event.key];
    let handled = true;
    if (arrow) {
      const step = event.shiftKey ? 0.002 : 0.01;
      clue.x = Number(clamp(clue.x + arrow[0] * step).toFixed(5));
      clue.y = Number(clamp(clue.y + arrow[1] * step).toFixed(5));
    } else if (event.key === "+" || event.key === "=") {
      clue.prop.scale = Number(clamp(clue.prop.scale + 0.01, MIN_PROP_SCALE, MAX_PROP_SCALE).toFixed(4));
    } else if (event.key === "-" || event.key === "_") {
      clue.prop.scale = Number(clamp(clue.prop.scale - 0.01, MIN_PROP_SCALE, MAX_PROP_SCALE).toFixed(4));
    } else if (event.key === "[" || event.key === "]") {
      clue.prop.rotation = clamp(clue.prop.rotation + (event.key === "]" ? 5 : -5), -180, 180);
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      shiftLayer(event.key === "PageUp" ? 1 : -1);
      event.preventDefault();
      return;
    } else if (event.key === "Delete" || event.key === "Backspace") {
      removeSelected();
      event.preventDefault();
      return;
    } else {
      handled = false;
    }
    if (!handled) return;
    event.preventDefault();
    updateProp(clue);
    commit();
    renderLinks(box()!);
  });

  // Ghost Lens test inside the editor

  function lensRadius(): number {
    const shorter = Math.min(editorFrame.clientWidth, editorFrame.clientHeight);
    return clamp(shorter * 0.24, 44, 155);
  }

  function moveLensTest(point: Point, rect: Box): void {
    editorFrame.style.setProperty("--light-x", point.x + "px");
    editorFrame.style.setProperty("--light-y", point.y + "px");
    const radius = lensRadius();
    for (const clue of setup.draft.clues) {
      if (!hasProp(clue) || clue.prop.visibility !== "lens") continue;
      const centre = toSurface(rect, clue);
      propNode(clue.id)?.classList.toggle("is-lit", Math.hypot(centre.x - point.x, centre.y - point.y) <= radius * 0.71);
    }
  }

  function updateLensTest(): void {
    editorFrame.classList.toggle("is-testing", setup.testing);
    editorFrame.style.setProperty("--radius", lensRadius() + "px");
  }

  $("test-light").addEventListener("click", () => {
    setup.testing = !setup.testing;
    $("test-light").setAttribute("aria-pressed", String(setup.testing));
    updateLensTest();
    feedback(setup.testing
      ? "Test light is on. Move over the photo to see what the player sees. Objects set to “Only under the Ghost Lens” appear only in the beam."
      : "Test light is off.");
  });

  // Object list actions

  function shiftLayer(direction: 1 | -1): void {
    const clue = activeClue();
    if (!clue?.prop) return;
    clue.prop.layer = clamp(clue.prop.layer + direction, 0, MAX_LAYER);
    commit();
    refreshScene();
    renderPropInspector(clue);
  }

  function removeSelected(): void {
    const index = setup.draft.clues.findIndex(clue => clue.id === setup.selected);
    if (index < 0) return;
    const [removed] = setup.draft.clues.splice(index, 1);
    for (const clue of setup.draft.clues) {
      if (clue.interaction.after === removed.id) clue.interaction.after = "";
      if (clue.interaction.trigger === removed.id) clue.interaction.trigger = "";
    }
    commit();
    selectEditor(setup.draft.clues[Math.max(0, index - 1)]?.id || null);
    feedback(quote(removed.title) + " removed. Undo brings it back.");
  }

  $("place-clue").addEventListener("click", () => (setup.placing ? stopPlacing() : startPlacing()));
  $("add-clue").addEventListener("click", () => {
    const clues = setup.draft.clues;
    if (clues.length >= MAX_CLUES) return;
    const id = newClueId();
    clues.push({ id, x: null, y: null, title: "New object", text: "", digit: "0", interaction: interactionSettings() });
    commit();
    selectEditor(id);
    startPlacing();
  });
  $("edit-details").addEventListener("click", () => selectEditor(null));
  $("remove-clue").addEventListener("click", () => {
    removeSelected();
    $("add-clue").focus({ preventScroll: true });
  });
  $("prop-forward").addEventListener("click", () => shiftLayer(1));
  $("prop-back").addEventListener("click", () => shiftLayer(-1));
  $("undo").addEventListener("click", () => travel("undo"));
  $("redo").addEventListener("click", () => travel("redo"));
  $("toggle-guide").addEventListener("click", () => setGuide($("creator-guide").hidden));
  $("close-guide").addEventListener("click", () => setGuide(false));

  document.addEventListener("keydown", event => {
    if (game.rt.screen !== "creator" || !(event.ctrlKey || event.metaKey)) return;
    const target = event.target as HTMLElement;
    if (target.matches("input[type=text], input:not([type]), textarea")) return;
    const key = event.key.toLowerCase();
    if (key === "z" || key === "y") {
      event.preventDefault();
      travel(key === "y" || event.shiftKey ? "redo" : "undo");
    }
  });

  // Inspector fields

  function bindEditorField(id: string, property: "title" | "text" | "digit" | "opening" | "reward", isClue: boolean): void {
    const field = $<HTMLInputElement | HTMLTextAreaElement>(id);
    field.addEventListener("input", () => {
      const record = (isClue ? activeClue() : setup.draft) as unknown as Record<string, string> | undefined;
      if (!record) return;
      if (property === "digit") field.value = field.value.replace(/[^0-9]/g, "").slice(-1);
      record[property] = field.value;
      setup.changed = true;
      if (property === "title" && isClue) {
        const title = $("studio-clues").querySelector('[data-clue-id="' + record.id + '"] .studio-clue-title');
        if (title) title.textContent = record.title.trim() || "Untitled clue";
      }
      updateDraftActions("");
    });
    field.addEventListener("change", () => {
      commit();
      if (property === "title") renderEditorList();
    });
  }

  bindEditorField("clue-title", "title", true);
  bindEditorField("clue-text", "text", true);
  bindEditorField("clue-digit", "digit", true);
  bindEditorField("project-title", "title", false);
  bindEditorField("project-description", "opening", false);
  bindEditorField("project-reward", "reward", false);

  const scaleField = $<HTMLInputElement>("prop-scale");
  scaleField.addEventListener("input", () => {
    const clue = activeClue();
    if (!clue || !hasProp(clue)) return;
    clue.prop.scale = clamp(Number(scaleField.value) / 100, MIN_PROP_SCALE, MAX_PROP_SCALE);
    updateProp(clue);
  });
  const rotationField = $<HTMLInputElement>("prop-rotation");
  rotationField.addEventListener("input", () => {
    const clue = activeClue();
    if (!clue || !hasProp(clue)) return;
    clue.prop.rotation = clamp(Number(rotationField.value), -180, 180);
    updateProp(clue);
  });
  for (const field of [scaleField, rotationField]) field.addEventListener("change", () => { commit(); refreshScene(); });
  $<HTMLSelectElement>("prop-visibility").addEventListener("change", event => {
    const clue = activeClue();
    if (!clue?.prop) return;
    clue.prop.visibility = (event.currentTarget as HTMLSelectElement).value === "lens" ? "lens" : "always";
    commit();
    refreshScene();
  });

  selectOptions(
    $<HTMLSelectElement>("interaction-type"),
    Object.entries(interactionTypes).map(([key, value]): [string, string] => [key, value.label])
  );
  const interactionFields: Record<keyof Interaction, string> = {
    type: "interaction-type", animation: "interaction-animation", initialState: "interaction-state",
    after: "interaction-after", requiredItem: "interaction-required", rewardItem: "interaction-reward", trigger: "interaction-trigger"
  };
  for (const [property, id] of Object.entries(interactionFields) as [keyof Interaction, string][]) {
    const field = $<HTMLInputElement | HTMLSelectElement>(id);
    field.addEventListener("input", () => {
      const clue = activeClue();
      if (!clue) return;
      (clue.interaction as unknown as Record<string, string>)[property] = field.value;
      setup.changed = true;
      if (property === "rewardItem") {
        updateDraftActions("");
        return;
      }
      applyConditionDefaults(clue, property);
      commit();
      refreshScene();
      renderInteractionInspector(clue);
    });
    if (property === "rewardItem") field.addEventListener("change", () => { commit(); refreshScene(); });
  }

  /** Keeps the initial state consistent with the condition the creator just chose. */
  function applyConditionDefaults(clue: Clue, property: keyof Interaction): void {
    const i = clue.interaction;
    if ((property === "requiredItem" || property === "after") && i.initialState === "ready" && (i.requiredItem.trim() || i.after)) {
      i.initialState = "locked";
      feedback(quote(clue.title) + " is now locked until its condition is met.");
    }
    if ((property === "requiredItem" || property === "after") && i.initialState === "locked" && !i.requiredItem.trim() && !i.after) {
      i.initialState = "ready";
    }
    if (property === "trigger" && i.trigger) {
      const target = setup.draft.clues.find(item => item.id === i.trigger);
      if (target && target.interaction.initialState === "ready") {
        target.interaction.initialState = "hidden";
        feedback(quote(target.title) + " now stays hidden until " + quote(clue.title) + " is inspected.");
      }
    }
  }

  // Templates

  selectOptions($<HTMLSelectElement>("scene-template"), templateOptions());
  $("load-template").addEventListener("click", () => {
    const value = $<HTMLSelectElement>("scene-template").value;
    stopPlacing();
    commit();
    if (value === TEMPLATE_BLANK) {
      setup.draft = blankTemplate(setup.draft.image);
      setup.selected = null;
      feedback("Blank mystery ready. Drag objects from the library onto the photo.");
    } else {
      const chapter = chapters.find(item => item.id === value);
      if (!chapter) return;
      setup.draft = chapterTemplate(chapter);
      setup.selected = setup.draft.clues[0].id;
      feedback("Chapter template loaded. Edit anything; Preview plays its original animations.");
    }
    setup.sceneChosen = true;
    commit();
    renderCreator();
  });

  for (const button of document.querySelectorAll("[data-create]")) button.addEventListener("click", showCreator);
  $("back-to-editor").addEventListener("click", showCreator);
  $("preview-experience").addEventListener("click", () => {
    if (draftProblem(setup.draft)) return;
    stopPlacing();
    commit();
    setup.previewed = true;
    game.playExperience(snapshot(setup.draft), "preview");
  });

  // Photo upload, import, export and draft storage

  $("choose-photo").addEventListener("click", () => $("photo-input").click());
  $("photo-input").addEventListener("change", async event => {
    const input = event.currentTarget as HTMLInputElement;
    const [file] = Array.from(input.files ?? []);
    input.value = "";
    if (!file) return;
    try {
      const src = await preparePhoto(file);
      stopPlacing();
      commit();
      const sample = Boolean(chapterForImage(setup.draft.image)) && !setup.draft.clues.some(clue => clue.prop);
      if (sample) {
        // A chapter's hotspots describe the chapter photo, not this one: start from a blank mystery.
        setup.draft = blankTemplate(src);
        setup.selected = null;
      } else {
        setup.draft.image = src;
        for (const clue of setup.draft.clues) {
          if (clue.prop) continue;
          clue.x = null;
          clue.y = null;
          if (clue.interaction.animation === "chapter") clue.interaction.animation = "auto";
        }
      }
      setup.sceneChosen = true;
      commit();
      renderCreator();
      feedback(sample
        ? "Your photo is ready. Drag objects from the library onto it."
        : "New photo loaded. Objects kept their places; place any hotspots again.");
    } catch (error) {
      game.toast(error instanceof Error ? error.message : "Could not load the photo.");
    }
  });

  $("open-experience").addEventListener("click", () => $("experience-input").click());
  $("experience-input").addEventListener("change", async event => {
    const input = event.currentTarget as HTMLInputElement;
    const [file] = Array.from(input.files ?? []);
    input.value = "";
    if (!file) return;
    try {
      game.playExperience(await readExperienceFile(file), "imported");
    } catch (error) {
      game.toast(error instanceof Error ? error.message : "Could not open this LOCKBOX file.");
    }
  });

  $("export-experience").addEventListener("click", async () => {
    if (draftProblem(setup.draft)) return;
    try {
      await downloadExperience(setup.draft);
      setup.exported = true;
      updateDraftActions("Mystery exported. Open the file from the LOCKBOX home screen to play.");
    } catch (error) {
      updateDraftActions(error instanceof Error ? error.message : "Could not export this mystery.");
    }
  });

  $("save-draft").addEventListener("click", async () => {
    const button = $<HTMLButtonElement>("save-draft");
    button.disabled = true;
    try {
      await saveDraft(snapshot(setup.draft));
      updateDraftActions("Draft saved in this browser.");
    } catch {
      updateDraftActions("Draft storage is unavailable here. Export your mystery to keep a copy.");
    } finally {
      button.disabled = false;
    }
  });

  editorPhoto.addEventListener("load", () => {
    const ratio = clamp(editorPhoto.naturalWidth / editorPhoto.naturalHeight, 0.9, 2.6);
    editorFrame.style.setProperty("--editor-ratio", String(ratio));
    renderEditorPins();
  });
  new ResizeObserver(renderEditorPins).observe(editorFrame);

  renderLibrary();
  let guideVisible = true;
  try {
    guideVisible = localStorage.getItem(GUIDE_KEY) !== "hidden";
  } catch {
    // Show the guide when storage is unavailable.
  }
  $("creator-guide").hidden = !guideVisible;
  $("toggle-guide").setAttribute("aria-pressed", String(guideVisible));
  updateHistoryButtons();

  loadDraft()
    .then(async stored => {
      const draft = await restoreDraft(stored);
      if (!draft || setup.changed) return;
      setup.draft = draft;
      setup.selected = draft.clues[0]?.id || null;
      resetHistory();
      if (game.rt.screen === "creator") renderCreator();
    })
    .catch(() => {});

  return { show: showCreator };
}
