import { chapters, followingChapter, type Chapter } from "../content/chapters";
import { chapterForImage } from "../content/plates";
import { clamp } from "../domain/geometry";
import { availability, hasChapterAnimation, interactionSettings, interactionTypes } from "../domain/interactions";
import { evidenceCode, isCorrect, sanitizeDigit, turnDigit } from "../domain/lock";
import { goalOf, lockClues, requirementsMet } from "../domain/goal";
import type { Clue, Experience } from "../domain/types";
import { $, icon, make, placeAt, reduced } from "../engine/dom";
import { GhostLens } from "../engine/ghostLens";
import { artImage } from "../engine/effects";
import { stageFactories } from "../engine/stages";
import type { Play, PlayMode, StageVisuals } from "../engine/types";
import { toSurface } from "../domain/geometry";
import { StoryStore } from "../storage/story";
import { PropStage } from "../engine/props";
import { inventoryItems } from "../domain/interactions";

export interface Runtime {
  screen: string;
  play: Play | null;
  stage: StageVisuals | null;
  landingLens: GhostLens;
  playerLens: GhostLens;
  story: StoryStore;
}

export interface Game {
  rt: Runtime;
  toast(message: string): void;
  showScreen(name: "landing" | "player" | "creator"): void;
  playExperience(experience: Experience, mode: PlayMode, chapter?: Chapter | null, recovered?: string[]): void;
  showHome(focus?: boolean): void;
}

const positionLabel = (index: number): string => String(index + 1).padStart(2, "0");

/** Landing, story chapters, the player, the lock and the chapter picker. */
export function createGame(): Game {
  const lock = $<HTMLDialogElement>("lock-dialog");
  const evidenceNote = $<HTMLDialogElement>("note-dialog");
  const chapterDialog = $<HTMLDialogElement>("chapter-dialog");
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let activeArt: Chapter | null = null;
  let gatewayVersion = 0;
  let gatewayActive = false;

  const rt = {
    screen: "landing",
    play: null,
    stage: null,
    story: new StoryStore()
  } as unknown as Runtime;

  const ctx = { screen: () => rt.screen, play: () => rt.play } as const;

  rt.landingLens = new GhostLens($("landing-lens"), {
    onCollect: () => {},
    onGeometry: box => rt.stage?.resize("landing", box)
  });
  let props: PropStage | null = null;
  rt.playerLens = new GhostLens($("player-lens"), {
    onCollect: id => recordClue(id),
    onGeometry: box => {
      props?.resize(box);
      rt.stage?.resize("player", box);
    },
    canInspect: id => canInspectClue(id),
    isVisible: clue => {
      const play = rt.play;
      if (!play) return true;
      if (play.mode === "story") return true;
      const full = play.experience.clues.find(item => item.id === clue.id);
      return full ? availability(full, play.experience.clues, play.found).visible : true;
    },
    sizeTarget: (button, id, box) => {
      const target = rt.stage?.sizes?.[id];
      if (!target) return;
      button.style.width = Math.max(49, target.w * box.width) + "px";
      button.style.height = Math.max(46, target.h * box.height) + "px";
    }
  });
  const stageContext = { landingLens: rt.landingLens, playerLens: rt.playerLens, ...ctx };
  const { landingLens, playerLens } = rt;
  props = new PropStage(playerLens);
  const propsVisible = (clue: Clue): boolean => {
    const play = rt.play;
    return !play || play.mode === "story" || availability(clue, play.experience.clues, play.found).visible;
  };
  const syncProps = (): void => {
    if (rt.play) props!.sync(propsVisible, rt.play.found);
  };

  function toast(message: string): void {
    const node = $("toast");
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.hidden = true;
    }, 4600);
  }

  function showScreen(name: "landing" | "player" | "creator"): void {
    if (name !== "landing") leaveGateway();
    rt.screen = name;
    for (const id of ["landing", "player", "creator"]) $(id).hidden = id !== name;
    $("open-experience").hidden = name !== "landing" || gatewayActive;
    $("restart").hidden = name !== "player";
    $("back-to-editor").hidden = name !== "player" || rt.play?.mode !== "preview";
    $("player").classList.remove("is-ending");
    $("cinematic-ending").hidden = true;
    playerLens.fit = "contain";
    playerLens.surface.inert = false;
    playerLens.surface.querySelectorAll(".interaction-effect").forEach(node => node.remove());
    if (lock.open) lock.close();
    if (evidenceNote.open) evidenceNote.close();
    if (chapterDialog.open) chapterDialog.close();
    rt.stage?.show(name, name === "player" && Boolean(rt.play?.artChapter));
    window.scrollTo(0, 0);
    if (name === "landing") landingLens.refresh();
  }

  function playExperience(experience: Experience, mode: PlayMode, chapter: Chapter | null = null, recovered: string[] = []): void {
    const artChapter = chapter || chapterForImage(experience.image);
    const play: Play = { experience, mode, chapter, artChapter, found: new Set(recovered), solved: false, combination: "" };
    rt.play = play;
    mountArt(artChapter);
    if (chapter) $("player").dataset.stage = String(chapter.chapterNumber);
    else $("player").removeAttribute("data-stage");
    const heading = $("player-title");
    heading.textContent = experience.title;
    $("player-description").textContent = chapter?.sampleGuide.objective || experience.opening;
    $("player-mode-label").textContent =
      mode === "preview" ? "Creator preview" : chapter ? "Chapter " + chapter.chapterNumber + " of " + chapters.length : "The mystery";
    $("player-feedback").textContent = recovered.length
      ? "Your evidence has been restored."
      : chapter?.sampleGuide.instruction || "Light up an object and select its mark to collect a clue.";
    playerLens.photo.alt = "Scene for " + experience.title;
    const loaded = playerLens.photo.getAttribute("src") === experience.image && playerLens.photo.naturalHeight;
    const ratio = loaded
      ? clamp(playerLens.photo.naturalWidth / playerLens.photo.naturalHeight, 0.95, 2.6)
      : artChapter?.roomRatio || 1.65;
    $("player-inner").style.setProperty("--player-ratio", String(ratio));
    showScreen("player");
    playerLens.load(experience.image, experience.clues as { id: string; title: string; x: number; y: number }[], Boolean(chapter));
    playerLens.found = new Set(play.found);
    props!.mount(experience.clues);
    if (playerLens.box) props!.resize(playerLens.box);
    playerLens.paint();
    for (const clue of experience.clues) {
      if (play.found.has(clue.id) && !props!.discover(clue, true)) rt.stage?.discover(clue, { restoring: true });
    }
    syncProps();
    syncEvidence();
    heading.focus({ preventScroll: true });
  }

  playerLens.photo.addEventListener("load", () => {
    const { naturalWidth, naturalHeight } = playerLens.photo;
    if (naturalWidth && naturalHeight) {
      $("player-inner").style.setProperty("--player-ratio", String(clamp(naturalWidth / naturalHeight, 0.95, 2.6)));
      playerLens.refresh();
    }
  });

  function syncEvidence(): void {
    const play = rt.play!;
    const { experience, found, solved, chapter } = play;
    $("clue-count").textContent = found.size + " / " + experience.clues.length + " found";
    $("stage-lock-code").hidden = !chapter;
    $("stage-lock-code").textContent = chapter ? "Code " + evidenceCode(experience.clues, found) : "";
    $("evidence-list").replaceChildren(
      ...experience.clues.map((clue, index) => {
        const item = make("li");
        const exists = found.has(clue.id);
        const card = make(exists ? "button" : "div", "evidence-card" + (exists ? " is-found" : ""));
        const mark = make("span", "", exists ? clue.digit : positionLabel(index));
        if (exists && !clue.digit) mark.append(icon("check"));
        card.append(mark);
        card.append(make("span", "evidence-full", exists ? clue.title : "Hidden"));
        if (exists) {
          (card as HTMLButtonElement).type = "button";
          card.setAttribute("aria-label", "Evidence " + (index + 1) + ": " + clue.title + (clue.digit ? ", digit " + clue.digit : ""));
          card.addEventListener("click", () => readClue(clue, index));
        }
        if (chapter) card.append(make("span", "evidence-short", exists ? chapter.sampleGuide.shortNames[clue.id] : "Hidden"));
        item.append(card);
        return item;
      })
    );
    const goal = goalOf(experience);
    const ready = requirementsMet(experience, found);
    const allFound = found.size === experience.clues.length;
    $<HTMLButtonElement>("open-lock").disabled = goal.mode === "lock" ? !ready : !solved;
    $("reward-heading").textContent = chapter?.sampleGuide.rewardHeading || "The letter inside";
    $("reward-status").textContent = chapter ? "Chapter complete" : "Mystery complete";
    $("continue-chapter").hidden = !chapter || !followingChapter(chapter);
    $("reward-create").hidden = Boolean(chapter);
    $("open-lock").replaceChildren(
      icon(solved ? "open" : goal.mode === "lock" ? "lock" : "letter"),
      make("span", "", solved || goal.mode !== "lock" ? "Read the letter" : "Open the lock")
    );
    $<HTMLButtonElement>("hint").disabled = allFound || solved;
    const items = inventoryItems(experience.clues, found);
    const inventory = $("inventory");
    inventory.hidden = !items.length;
    $("inventory-list").replaceChildren(...items.map(item => make("li", "inventory-item", item)));
  }

  function canInspectClue(id: string): boolean {
    const play = rt.play!;
    if (play.mode === "story") return rt.stage?.canInspect?.(id) !== false;
    const clue = play.experience.clues.find(item => item.id === id);
    if (!clue) return false;
    const state = availability(clue, play.experience.clues, play.found);
    if (!state.ready) $("player-feedback").textContent = state.reason || "This object is still hidden.";
    return state.ready;
  }

  function playInteraction(clue: Clue): void {
    const play = rt.play!;
    const settings = clue.interaction || interactionSettings();
    if (props!.discover(clue)) return;
    if (settings.animation === "chapter" && hasChapterAnimation(clue.id, play.artChapter?.id)) {
      rt.stage?.discover(clue);
      return;
    }
    if (!playerLens.box || reduced.matches || settings.animation === "none") return;
    const type = interactionTypes[settings.type];
    const motion = settings.animation === "auto" || settings.animation === "chapter" ? type.motion : settings.animation;
    const marker = make("div", "interaction-effect");
    marker.dataset.motion = motion;
    marker.setAttribute("aria-hidden", "true");
    const ornament = make("div", "interaction-ornament");
    ornament.append(icon(type.icon));
    marker.append(ornament);
    placeAt(marker, toSurface(playerLens.box, { x: clue.x ?? 0, y: clue.y ?? 0 }));
    playerLens.surface.append(marker);
    setTimeout(() => marker.remove(), 780);
  }

  function recordClue(id: string): void {
    const play = rt.play!;
    const index = play.experience.clues.findIndex(clue => clue.id === id);
    const clue = play.experience.clues[index];
    if (!clue) return;
    play.found.add(id);
    if (play.chapter) {
      rt.stage?.discover(clue);
      rt.story.save(play.chapter.id, play.found);
    } else {
      playInteraction(clue);
      syncProps();
      playerLens.paint();
    }
    const numbered = lockClues(play.experience.clues);
    const position = numbered.indexOf(clue);
    const goal = goalOf(play.experience);
    const ready = requirementsMet(play.experience, play.found);
    const message = clue.digit
      ? clue.title + " · Digit " + (position + 1) + " is " + clue.digit + "."
      : clue.title + " found.";
    const item = clue.interaction?.rewardItem.trim();
    const next = !ready ? "" : goal.mode === "lock" ? " The lock is ready." : " The mystery is solved.";
    if (ready && goal.mode !== "lock" && !play.solved) play.solved = true;
    syncEvidence();
    $("player-feedback").textContent = message + (item ? " Item collected: " + item + "." : "") + next;
    if (play.solved && goal.mode !== "lock") {
      // Let the object's animation play before the final letter appears.
      setTimeout(() => {
        if (rt.play === play && rt.screen === "player") showReward(play);
      }, reduced.matches ? 0 : 1100);
    } else if (!play.chapter && !clue.digit && clue.text.trim()) {
      // An object without a number delivers its message straight away.
      readClue(clue, index);
    }
  }

  function readClue(clue: Clue, index: number): void {
    $("note-position").textContent = "Evidence " + positionLabel(index);
    $("note-heading").textContent = clue.title;
    $("note-text").textContent = clue.text;
    const position = lockClues(rt.play!.experience.clues).indexOf(clue);
    $("note-digit").textContent = clue.digit ? "Lock position " + (position + 1) + " · Digit " + clue.digit : "";
    $("note-digit").hidden = !clue.digit;
    evidenceNote.showModal();
  }

  // The lock

  const dials = (): HTMLInputElement[] => Array.from($("lock-dials").querySelectorAll("input"));

  function setDial(input: HTMLInputElement, digit: string): void {
    input.value = digit;
    input.classList.remove("is-turned");
    void input.offsetWidth;
    input.classList.add("is-turned");
  }

  function turnDial(input: HTMLInputElement, direction: 1 | -1): void {
    setDial(input, turnDigit(input.value, direction));
    $("lock-feedback").textContent = "";
  }

  function buildDials(): void {
    const play = rt.play!;
    const count = lockClues(play.experience.clues).length;
    $("lock-dials").style.setProperty("--dial-count", String(count));
    $("lock-dials").replaceChildren(
      ...Array.from({ length: count }, (_, index) => {
        const dial = make("div", "dial");
        const label = "Dial " + (index + 1);
        const input = make("input");
        input.type = "text";
        input.inputMode = "numeric";
        input.autocomplete = "off";
        input.maxLength = 1;
        input.value = play.combination[index] || "0";
        input.setAttribute("aria-label", label);
        input.addEventListener("focus", () => input.select());
        input.addEventListener("input", () => {
          input.value = sanitizeDigit(input.value);
          $("lock-feedback").textContent = "";
          if (input.value && index + 1 < count) dials()[index + 1].focus();
        });
        input.addEventListener("paste", event => {
          const digits = event.clipboardData?.getData("text").replace(/[^0-9]/g, "") || "";
          if (!digits) return;
          event.preventDefault();
          const fields = dials();
          const first = digits.length === count ? 0 : index;
          const last = Math.min(count, first + digits.length);
          for (let position = first; position < last; position += 1) setDial(fields[position], digits[position - first]);
          fields[Math.min(last, count - 1)].focus();
          $("lock-feedback").textContent = "";
        });
        input.addEventListener("keydown", event => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          turnDial(input, event.key === "ArrowUp" ? 1 : -1);
        });

        const arrow = (direction: 1 | -1, symbol: string): HTMLButtonElement => {
          const button = make("button");
          button.type = "button";
          button.setAttribute("aria-label", label + (direction > 0 ? " up" : " down"));
          button.append(icon(symbol));
          button.addEventListener("click", () => turnDial(input, direction));
          return button;
        };
        dial.append(arrow(1, "up"), input, arrow(-1, "down"));
        return dial;
      })
    );
  }

  function showLock(): void {
    const play = rt.play;
    if (!play || $<HTMLButtonElement>("open-lock").disabled) return;
    $("lock-feedback").textContent = "";
    $("lock-entry").hidden = play.solved;
    $("reward-card").hidden = !play.solved;
    lock.setAttribute("aria-labelledby", play.solved ? "reward-heading" : "lock-heading");
    if (!play.solved) buildDials();
    lock.showModal();
    (play.solved ? $("reward-heading") : dials()[0]).focus({ preventScroll: true });
  }

  $("lock-form").addEventListener("submit", event => {
    event.preventDefault();
    const play = rt.play;
    if (!play || play.solved || !requirementsMet(play.experience, play.found)) return;
    const entered = dials().map(input => input.value || "0").join("");
    play.combination = entered;
    if (!isCorrect(entered, lockClues(play.experience.clues))) {
      $("lock-feedback").textContent = "The lock held. Check the order and try again.";
      const plate = $("lock-plate");
      plate.classList.remove("is-wrong");
      void plate.offsetWidth;
      plate.classList.add("is-wrong");
      return;
    }
    play.solved = true;
    if (play.chapter) {
      rt.story.save(play.chapter.id, play.found, "complete");
      rt.stage?.complete?.();
      if (!followingChapter(play.chapter)) {
        syncEvidence();
        startFinale();
        return;
      }
    } else if (play.experience.clues.some(clue => clue.id === "clock" && clue.interaction?.animation === "chapter")) {
      rt.stage?.complete?.();
    }
    showReward(play);
  });

  /** Shows the final letter in the lock dialog. */
  function showReward(play: Play): void {
    if (evidenceNote.open) evidenceNote.close();
    $("reward-text").textContent = play.experience.reward;
    $("reward-create").textContent = play.mode === "preview" ? "Back to editor" : "Create Mystery";
    $("lock-entry").hidden = true;
    $("reward-card").hidden = false;
    lock.setAttribute("aria-labelledby", "reward-heading");
    $("reward-heading").focus({ preventScroll: true });
    $("player-feedback").textContent = "Mystery complete. The letter is yours.";
    syncEvidence();
    if (!lock.open) lock.showModal();
    $("reward-heading").focus({ preventScroll: true });
  }

  $("close-lock").addEventListener("click", () => lock.close());
  $("close-note").addEventListener("click", () => evidenceNote.close());
  $("open-lock").addEventListener("click", showLock);
  for (const id of ["restart", "play-again"]) {
    $(id).addEventListener("click", () => {
      const play = rt.play!;
      if (play.chapter) rt.story.save(play.chapter.id, play.found, "restart");
      playExperience(play.experience, play.mode, play.chapter);
    });
  }
  $("hint").addEventListener("click", () => {
    const play = rt.play!;
    const clues = play.experience.clues;
    const clue = clues.find(item => !play.found.has(item.id) && (play.mode === "story" || availability(item, clues, play.found).ready));
    if (!clue) return;
    playerLens.guideTo(clue.id);
    $("player-feedback").textContent = "The light is on a clue. Select its mark or press Enter.";
  });

  // Chapter scenes and story flow

  function mountArt(chapter: Chapter | null): void {
    if (activeArt === chapter) return;
    rt.stage?.show("off");
    rt.stage?.dispose?.();
    for (const id of ["landing-effects", "player-effects"]) {
      const layer = $(id);
      layer.replaceChildren();
      layer.hidden = false;
      layer.removeAttribute("style");
    }
    document.body.classList.remove("archive-edition", "observatory-edition");
    if (chapter?.theme) document.body.classList.add(chapter.theme);
    activeArt = chapter;
    rt.stage = chapter ? stageFactories[chapter.id](chapter, stageContext) : null;
  }

  function leaveGateway(): void {
    gatewayVersion += 1;
    gatewayActive = false;
    document.body.classList.remove("chapter-gateway");
    $("landing").removeAttribute("aria-busy");
  }

  const resumeChapter = (): Chapter => chapters.find(chapter => !rt.story.current.completed.includes(chapter.id)) || chapters[0];

  function menuCopy(chapter: Chapter | null = null): void {
    const story = rt.story.current;
    const heading = $("landing-title");
    const variant = chapter && chapter !== chapters[0];
    const words = variant ? chapter!.entryTitle : ["Every secret", "deserves a story."];
    heading.replaceChildren(document.createTextNode(words[0]), make("br"), make("em", "", words[1]));
    $("hero-series-text").textContent = chapter ? "Chapter " + chapter.chapterNumber + " of " + chapters.length : "The Forgotten Room";
    $("hero-summary").textContent = variant
      ? chapter!.experience.opening
      : "Follow Mira’s story through three chapters, or turn a photo into a mystery of your own.";
    const status = $("story-status");
    status.hidden = Boolean(chapter) || (!story.completed.length && !Object.keys(story.evidence).length && rt.story.persistent);
    const complete = story.completed.length === chapters.length;
    status.textContent =
      (complete ? "Story completed" : "Resume at " + resumeChapter().experience.title) +
      (rt.story.persistent ? "" : " · Progress is available in this tab");
  }

  function showHome(focus = true): void {
    rt.story.refresh();
    leaveGateway();
    mountArt(chapters[0]);
    menuCopy();
    showScreen("landing");
    landingLens.load(chapters[0].cover, []);
    if (focus) $("landing-title").focus({ preventScroll: true });
  }

  async function startChapter(chapter: Chapter | null): Promise<void> {
    if (!chapter || gatewayActive) return;
    gatewayActive = true;
    const version = ++gatewayVersion;
    if (chapterDialog.open) chapterDialog.close();
    document.body.classList.add("chapter-gateway");
    $("landing").setAttribute("aria-busy", "true");
    mountArt(chapter);
    menuCopy(chapter);
    showScreen("landing");
    landingLens.load(chapter.cover, []);
    $("landing-title").focus({ preventScroll: true });
    try {
      await landingLens.photo.decode();
    } catch {
      if (version === gatewayVersion) {
        showHome();
        toast("Could not load this chapter.");
      }
      return;
    }
    if (version !== gatewayVersion) return;
    landingLens.refresh();
    rt.stage!.open(() => {
      if (version !== gatewayVersion) return;
      const story = rt.story.refresh();
      playExperience(chapter.experience, "story", chapter, story.evidence[chapter.id] || []);
    });
  }

  function showChapters(): void {
    const story = rt.story.refresh();
    $("chapter-status").textContent = story.completed.length + " / " + chapters.length + " chapters completed";
    $("chapter-list").replaceChildren(
      ...chapters.map(chapter => {
        const item = make("li");
        const button = make("button", "chapter-choice");
        button.type = "button";
        const text = make("span", "chapter-choice-copy");
        const status = story.completed.includes(chapter.id)
          ? "Completed · Replay"
          : story.evidence[chapter.id]?.length
            ? "In progress"
            : "Not started";
        text.append(
          make("span", "chapter-number", "Chapter " + chapter.chapterNumber),
          make("strong", "", chapter.experience.title),
          make("span", "chapter-choice-status", status)
        );
        button.append(artImage("chapter-thumbnail", chapter.cover), text, icon("arrow"));
        button.addEventListener("click", () => void startChapter(chapter));
        item.append(button);
        return item;
      })
    );
    chapterDialog.showModal();
  }

  function startFinale(): void {
    const play = rt.play!;
    if (lock.open) lock.close();
    $("player").classList.add("is-ending");
    $("ending-state").textContent = rt.story.current.completed.length === chapters.length ? "Story completed" : "Final chapter complete";
    $("ending-letter").textContent = play.experience.reward;
    $("cinematic-ending").hidden = false;
    $("restart").hidden = true;
    playerLens.fit = "cover";
    playerLens.surface.inert = true;
    playerLens.surface.classList.remove("is-tracking", "has-mouse");
    playerLens.active = false;
    playerLens.refresh();
    window.scrollTo(0, 0);
    $("ending-title").focus({ preventScroll: true });
  }

  $("enter-mystery").addEventListener("click", () => void startChapter(resumeChapter()));
  $("hero-lockbox").addEventListener("click", () => void startChapter(resumeChapter()));
  $("find-mark").addEventListener("click", () => rt.stage?.aim());
  $("select-chapter").addEventListener("click", showChapters);
  $("close-chapters").addEventListener("click", () => chapterDialog.close());
  $("continue-chapter").addEventListener("click", () => void startChapter(followingChapter(rt.play?.chapter ?? null)));
  $("replay-story").addEventListener("click", () => void startChapter(chapters[0]));
  for (const button of document.querySelectorAll("[data-home]")) button.addEventListener("click", () => showHome());
  window.addEventListener("storage", event => {
    if (event.key !== "lockbox.story.v1") return;
    rt.story.refresh();
    if (rt.screen === "landing" && !gatewayActive) menuCopy();
  });

  showHome(false);

  return { rt, toast, showScreen, playExperience, showHome };
}
