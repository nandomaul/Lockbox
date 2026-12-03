import { chapters, type Chapter } from "../content/chapters";
import { chapterForImage } from "../content/plates";
import { clamp, isPlaced, toImage, toSurface } from "../domain/geometry";
import { draftProblem, MAX_CLUES } from "../domain/experience";
import { hasChapterAnimation, interactionSettings, interactionTypes, motionPresets, sampleTypes } from "../domain/interactions";
import type { Clue, Experience, Interaction, Point } from "../domain/types";
import { $, arrows, imageBox, localPointer, make, placeAt } from "../engine/dom";
import { loadDraft, saveDraft } from "../storage/drafts";
import { downloadExperience, preparePhoto, readExperienceFile, restoreDraft } from "./files";
import type { Game } from "./game";

interface Setup {
  draft: Experience;
  selected: string | null;
  changed: boolean;
  placing: boolean;
  point: Point | null;
}

const positionLabel = (index: number): string => String(index + 1).padStart(2, "0");

/** A chapter sample as an editable draft, with its original animations selected. */
export function chapterTemplate(chapter: Chapter): Experience {
  const experience = structuredClone(chapter.experience);
  for (const clue of experience.clues) {
    const after = chapter.id === "last-hour" && clue.id !== "clock" ? "clock" : "";
    clue.interaction = interactionSettings({
      type: sampleTypes[chapter.id][clue.id],
      animation: "chapter",
      initialState: after ? "locked" : "ready",
      after
    });
  }
  return experience;
}

/** Creator Mode: photo, hotspots, interactions, preview, export and import. */
export function createCreator(game: Game): { show(): void } {
  const editorFrame = $("editor-frame");
  const editorPhoto = $<HTMLImageElement>("editor-photo");
  const initialDraft = chapterTemplate(chapters[0]);
  const setup: Setup = { draft: initialDraft, selected: initialDraft.clues[0].id, changed: false, placing: false, point: null };
  let sequence = 0;

  const activeClue = (): Clue | undefined => setup.draft.clues.find(clue => clue.id === setup.selected);

  function updateDraftActions(message?: string): void {
    const problem = draftProblem(setup.draft);
    $("draft-name").textContent = setup.draft.title.trim() || "Untitled mystery";
    $<HTMLButtonElement>("preview-experience").disabled = Boolean(problem);
    $<HTMLButtonElement>("export-experience").disabled = Boolean(problem);
    $<HTMLButtonElement>("add-clue").disabled = setup.draft.clues.length >= MAX_CLUES;
    $<HTMLButtonElement>("place-clue").disabled = !activeClue();
    const feedback = $("draft-feedback");
    if (message !== undefined || problem || feedback.dataset.problem === "true") {
      feedback.dataset.problem = String(Boolean(problem));
      const status = message || problem;
      if (feedback.textContent !== status) feedback.textContent = status;
    }
  }

  function updateEditorImages(): void {
    const src = setup.draft.image;
    if (editorPhoto.getAttribute("src") !== src) {
      editorPhoto.src = src;
      $<HTMLImageElement>("editor-thumbnail").src = src;
    }
  }

  function renderEditorPins(): void {
    const box = imageBox(editorPhoto, editorFrame, "contain");
    if (!box) return;
    $("editor-pins").replaceChildren(
      ...setup.draft.clues.flatMap((clue, index) => {
        if (!isPlaced(clue)) return [];
        const pin = make("button", "editor-pin", positionLabel(index));
        pin.type = "button";
        pin.setAttribute("aria-label", "Select clue " + (index + 1));
        pin.setAttribute("aria-pressed", String(clue.id === setup.selected));
        pin.addEventListener("click", () => selectEditor(clue.id));
        placeAt(pin, toSurface(box, clue));
        return [pin];
      })
    );
    drawPlacement();
  }

  function renderEditorList(): void {
    $("studio-clues").replaceChildren(
      ...setup.draft.clues.map((clue, index) => {
        const item = make("li");
        const button = make("button", "studio-clue");
        button.type = "button";
        button.dataset.clueId = clue.id;
        button.setAttribute("aria-pressed", String(clue.id === setup.selected));
        button.append(make("span", "", positionLabel(index)), make("span", "", clue.title.trim() || "Untitled clue"));
        button.addEventListener("click", () => selectEditor(clue.id, true));
        item.append(button);
        return item;
      })
    );
  }

  function selectOptions(select: HTMLSelectElement, items: [string, string][], value?: string): void {
    select.replaceChildren(
      ...items.map(([key, title]) => {
        const option = make("option", "", title);
        option.value = key;
        return option;
      })
    );
    if (value !== undefined) select.value = value;
  }

  function renderInteractionInspector(clue: Clue): void {
    const settings = clue.interaction;
    const source = chapterForImage(setup.draft.image);
    const presets = Object.entries(motionPresets).filter(([key]) => key !== "chapter" || hasChapterAnimation(clue.id, source?.id)) as [string, string][];
    selectOptions($<HTMLSelectElement>("interaction-animation"), presets, settings.animation);
    if (!$<HTMLSelectElement>("interaction-animation").value) $<HTMLSelectElement>("interaction-animation").value = "auto";
    const others = setup.draft.clues.filter(item => item.id !== clue.id).map((item): [string, string] => [item.id, item.title || "Untitled object"]);
    selectOptions($<HTMLSelectElement>("interaction-after"), [["", "Anytime"], ...others], settings.after);
    selectOptions($<HTMLSelectElement>("interaction-trigger"), [["", "None"], ...others], settings.trigger);
    $<HTMLSelectElement>("interaction-type").value = settings.type;
    $<HTMLSelectElement>("interaction-state").value = settings.initialState;
    $<HTMLInputElement>("interaction-required").value = settings.requiredItem;
    $<HTMLInputElement>("interaction-reward").value = settings.rewardItem;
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

  function drawPlacement(): void {
    const cursor = $("placement-cursor");
    const box = imageBox(editorPhoto, editorFrame, "contain");
    cursor.hidden = !setup.placing || !setup.point || !box;
    if (!cursor.hidden) placeAt(cursor, toSurface(box!, setup.point!));
  }

  function startPlacing(): void {
    const clue = activeClue();
    if (!clue) return;
    setup.placing = true;
    setup.point = isPlaced(clue) ? { x: clue.x, y: clue.y } : { x: 0.5, y: 0.5 };
    editorFrame.classList.add("is-placing");
    $("place-clue").querySelector("span")!.textContent = "Cancel placement";
    $("canvas-feedback").textContent = "Click the photo to place the hotspot, or use arrows and Enter.";
    drawPlacement();
    editorFrame.focus({ preventScroll: true });
  }

  function stopPlacing(): void {
    setup.placing = false;
    editorFrame.classList.remove("is-placing");
    $("placement-cursor").hidden = true;
    $("place-clue").querySelector("span")!.textContent = "Place hotspot";
    $("canvas-feedback").textContent = "Select a clue to edit or move its hotspot.";
  }

  function placeClue(point: Point | null): void {
    const clue = activeClue();
    if (!clue || !point) return;
    clue.x = Number(point.x.toFixed(5));
    clue.y = Number(point.y.toFixed(5));
    setup.changed = true;
    stopPlacing();
    renderEditorPins();
    updateDraftActions("");
    $("canvas-feedback").textContent = "Hotspot placed. Move it any time or open Preview.";
  }

  editorFrame.addEventListener("pointermove", event => {
    if (!setup.placing) return;
    const box = imageBox(editorPhoto, editorFrame, "contain");
    if (!box) return;
    const point = toImage(box, localPointer(event, editorFrame));
    if (point) {
      setup.point = point;
      drawPlacement();
    }
  });

  editorFrame.addEventListener("click", event => {
    if (!setup.placing) return;
    const box = imageBox(editorPhoto, editorFrame, "contain");
    if (box) placeClue(toImage(box, localPointer(event, editorFrame)));
  });

  editorFrame.addEventListener("keydown", event => {
    if (!setup.placing || event.target !== editorFrame) return;
    if (event.key === "Escape") stopPlacing();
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
  });

  editorPhoto.addEventListener("load", () => {
    const ratio = clamp(editorPhoto.naturalWidth / editorPhoto.naturalHeight, 0.9, 2.6);
    editorFrame.style.setProperty("--editor-ratio", String(ratio));
    renderEditorPins();
  });
  new ResizeObserver(renderEditorPins).observe(editorFrame);

  $("place-clue").addEventListener("click", () => (setup.placing ? stopPlacing() : startPlacing()));
  $("add-clue").addEventListener("click", () => {
    const clues = setup.draft.clues;
    if (clues.length >= MAX_CLUES) return;
    const id = "clue-" + Date.now().toString(36) + "-" + ++sequence;
    clues.push({ id, x: null, y: null, title: "New object", text: "", digit: "0", interaction: interactionSettings() });
    setup.changed = true;
    selectEditor(id);
    startPlacing();
  });
  $("edit-details").addEventListener("click", () => selectEditor(null));
  $("remove-clue").addEventListener("click", () => {
    const index = setup.draft.clues.findIndex(clue => clue.id === setup.selected);
    if (index < 0) return;
    const [removed] = setup.draft.clues.splice(index, 1);
    for (const clue of setup.draft.clues) {
      if (clue.interaction.after === removed.id) clue.interaction.after = "";
      if (clue.interaction.trigger === removed.id) clue.interaction.trigger = "";
    }
    setup.changed = true;
    selectEditor(setup.draft.clues[Math.max(0, index - 1)]?.id || null);
    $("add-clue").focus({ preventScroll: true });
  });

  function bindEditorField(id: string, property: "title" | "text" | "digit" | "opening" | "reward", isClue: boolean): void {
    const field = $<HTMLInputElement | HTMLTextAreaElement>(id);
    field.addEventListener("input", () => {
      const record = (isClue ? activeClue() : setup.draft) as unknown as Record<string, string> | undefined;
      if (!record) return;
      if (property === "digit") field.value = field.value.replace(/[^0-9]/g, "").slice(-1);
      record[property] = field.value;
      setup.changed = true;
      if (property === "title" && isClue) {
        const button = $("studio-clues").querySelector('[data-clue-id="' + record.id + '"]');
        if (button?.lastElementChild) button.lastElementChild.textContent = record.title.trim() || "Untitled clue";
      }
      updateDraftActions("");
    });
  }

  bindEditorField("clue-title", "title", true);
  bindEditorField("clue-text", "text", true);
  bindEditorField("clue-digit", "digit", true);
  bindEditorField("project-title", "title", false);
  bindEditorField("project-description", "opening", false);
  bindEditorField("project-reward", "reward", false);

  selectOptions(
    $<HTMLSelectElement>("interaction-type"),
    Object.entries(interactionTypes).map(([key, value]): [string, string] => [key, value.label])
  );
  const interactionFields: Record<keyof Interaction, string> = {
    type: "interaction-type", animation: "interaction-animation", initialState: "interaction-state",
    after: "interaction-after", requiredItem: "interaction-required", rewardItem: "interaction-reward", trigger: "interaction-trigger"
  };
  for (const [property, id] of Object.entries(interactionFields)) {
    $(id).addEventListener("input", event => {
      const clue = activeClue();
      if (!clue) return;
      (clue.interaction as unknown as Record<string, string>)[property] = (event.currentTarget as HTMLInputElement).value;
      setup.changed = true;
      updateDraftActions("");
    });
  }
  selectOptions($<HTMLSelectElement>("scene-template"), chapters.map((chapter): [string, string] => [chapter.id, chapter.experience.title]));
  $("load-template").addEventListener("click", () => {
    const chapter = chapters.find(item => item.id === $<HTMLSelectElement>("scene-template").value);
    if (!chapter) return;
    stopPlacing();
    setup.draft = chapterTemplate(chapter);
    setup.selected = setup.draft.clues[0].id;
    setup.changed = true;
    renderCreator();
    $("canvas-feedback").textContent = "Chapter sample loaded. Preview applies its original animations.";
  });

  for (const button of document.querySelectorAll("[data-create]")) button.addEventListener("click", showCreator);
  $("back-to-editor").addEventListener("click", showCreator);
  $("preview-experience").addEventListener("click", () => {
    if (draftProblem(setup.draft)) return;
    stopPlacing();
    game.playExperience(structuredClone(setup.draft), "preview");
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
      setup.draft.image = src;
      setup.changed = true;
      for (const clue of setup.draft.clues) {
        clue.x = null;
        clue.y = null;
        if (clue.interaction.animation === "chapter") clue.interaction.animation = "auto";
      }
      renderCreator();
      $("canvas-feedback").textContent = "New photo loaded. Place your clues on this scene.";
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
      updateDraftActions("Mystery exported. Open the file from the LOCKBOX home screen to play.");
    } catch (error) {
      updateDraftActions(error instanceof Error ? error.message : "Could not export this mystery.");
    }
  });

  $("save-draft").addEventListener("click", async () => {
    const button = $<HTMLButtonElement>("save-draft");
    button.disabled = true;
    try {
      await saveDraft(structuredClone(setup.draft));
      updateDraftActions("Draft saved in this browser.");
    } catch {
      updateDraftActions("Draft storage is unavailable here. Export your mystery to keep a copy.");
    } finally {
      button.disabled = false;
    }
  });

  loadDraft()
    .then(async stored => {
      const draft = await restoreDraft(stored);
      if (!draft || setup.changed) return;
      setup.draft = draft;
      setup.selected = draft.clues[0]?.id || null;
      if (game.rt.screen === "creator") renderCreator();
    })
    .catch(() => {});

  return { show: showCreator };
}
