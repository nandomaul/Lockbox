// Acceptance (P1, combination-lock path): a creator uploads a photo, starts a blank mystery, places an animated
// box, adds a hidden key, connects the key to the box, writes a secret message, chooses the combination lock,
// previews, exports, imports again and completes the mystery.
import fs from "node:fs";
import path from "node:path";
import { check, download, start, text, wait } from "./harness.mjs";

const photo = path.resolve("e2e/fixtures/study.jpg");
const SECRET = "The real treasure is under the third stair.";
const LETTER = "Happy birthday, Sam. Dinner is at eight.";

async function frameBox(page) {
  return page.$eval("#editor-frame", node => {
    const frame = node.getBoundingClientRect();
    const world = node.querySelector("#editor-props").getBoundingClientRect();
    return { frame: { x: frame.x, y: frame.y }, world: { x: world.x, y: world.y, width: world.width, height: world.height } };
  });
}

async function propCenter(page, title) {
  return page.evaluate(name => {
    const button = [...document.querySelectorAll(".studio-clue")].find(node => node.querySelector(".studio-clue-title").textContent === name);
    const node = document.querySelector('.scene-prop[data-clue="' + button.dataset.clueId + '"]');
    const rect = node.getBoundingClientRect();
    return { id: button.dataset.clueId, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  }, title);
}

async function selectObject(page, title) {
  const id = await page.evaluate(name =>
    [...document.querySelectorAll(".studio-clue")].find(node => node.querySelector(".studio-clue-title").textContent === name)?.dataset.clueId, title);
  const selector = '.studio-clue[data-clue-id="' + id + '"]';
  await page.$eval(selector, node => node.scrollIntoView({ block: "center" }));
  await page.click(selector);
  return id;
}

async function setField(page, selector, value) {
  await page.$eval(selector, node => { node.value = ""; });
  await page.type(selector, value);
  await page.$eval(selector, node => node.dispatchEvent(new Event("change", { bubbles: true })));
}

async function choose(page, selector, value) {
  await page.select(selector, value);
}

/** Plays the open experience as a player would: sweep the light, collect, solve the lock. */
async function playMystery(page, label) {
  await page.waitForFunction(() => !document.getElementById("player").hidden);
  await wait(500);
  const marker = id => page.$eval('#player-lens .lens-marker[data-clue="' + id + '"]', node => {
    const rect = node.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, revealed: node.classList.contains("is-revealed") };
  });
  const ids = await page.$$eval("#player-lens .lens-marker", nodes => nodes.map(node => node.dataset.clue));
  const titles = await page.evaluate(() => [...document.querySelectorAll("#player-lens .lens-marker")].map(node => node.getAttribute("aria-label")));
  check(ids.length === 2, label + ": two objects in the scene (" + titles.join(", ") + ")");
  const litKey = await page.$$eval(".prop-stage-lit .scene-prop", nodes => nodes.map(node => node.dataset.asset).sort().join(","));
  const dimKey = await page.$$eval(".prop-stage-dim .scene-prop", nodes => nodes.map(node => node.dataset.asset).join(","));
  check(litKey === "brass-key,lockbox" && dimKey === "lockbox", label + ": the key exists only inside the Ghost Lens beam");

  const [boxId, keyId] = ids;
  const box = await marker(boxId);
  await page.mouse.move(box.x, box.y, { steps: 4 });
  await wait(150);
  await page.mouse.click(box.x, box.y);
  await wait(200);
  check((await text(page, "#player-feedback")).includes("Find Brass key"), label + ": the box refuses to open without the key");
  const key = await marker(keyId);
  await page.mouse.move(key.x, key.y, { steps: 6 });
  await wait(150);
  check((await marker(keyId)).revealed, label + ": the light reveals the hidden key");
  await page.mouse.click(key.x, key.y);
  await wait(900);
  check((await text(page, "#inventory-list")) === "Brass key", label + ": the key is in the inventory");
  check(await page.$eval('.prop-stage-lit .scene-prop[data-asset="brass-key"]', node => node.classList.contains("is-collected")), label + ": the key leaves the scene");
  await page.mouse.move(box.x, box.y, { steps: 6 });
  await wait(150);
  await page.mouse.click(box.x, box.y);
  await wait(1000);
  const lid = await page.$eval('.prop-stage-lit .scene-prop[data-asset="lockbox"] [data-role="base"]', node => node.getAttribute("src"));
  check(lid.endsWith("lockbox_12.webp"), label + ": the box plays its opening animation to the last frame");
  check((await text(page, "#clue-count")) === "2 / 2 found", label + ": both objects found");
  const cards = await page.$$("#evidence-list button");
  await cards[0].click();
  await wait(200);
  check((await text(page, "#note-text")) === SECRET, label + ": the box holds the secret message");
  await page.click("#close-note");
  await page.click("#open-lock");
  await wait(250);
  await page.focus("#lock-dials input");
  await page.keyboard.type("42");
  await page.click(".unlock-button");
  await wait(500);
  check((await text(page, "#reward-text")) === LETTER, label + ": the lock opens and shows the final letter");
}

export async function run() {
  const { page, errors, close, downloads } = await start();
  try {
    await page.evaluate(() => localStorage.clear());
    await page.click("[data-create]");
    await wait(400);
    check(await page.$eval("#creator-guide", node => !node.hidden), "first-time guide is shown");

    await (await page.$("#photo-input")).uploadFile(photo);
    await page.waitForFunction(() => document.getElementById("editor-photo").src.startsWith("data:image/"), { timeout: 8000 });
    await wait(400);
    check((await page.$$(".studio-clue")).length === 3, "the ready-made objects move onto the uploaded photo");
    await page.select("#scene-template", "blank");
    await page.click("#load-template");
    await wait(200);
    check((await page.$$(".studio-clue")).length === 0, "Start over with a blank mystery keeps the photo");
    check(await page.$eval("#editor-photo", node => node.src.startsWith("data:image/")), "the uploaded photo stays on the canvas");
    await page.click("#edit-details");
    await page.select("#goal-mode", "lock");
    const size = await page.$eval("#editor-photo", node => [node.naturalWidth, node.naturalHeight]);
    check(size[0] === 1920 && size[1] === 1280, "the photo is resized to 1920 px on the long edge (" + size.join("×") + ")");

    // Drag the lockbox from the library and drop it on the left of the photo.
    let layout = await frameBox(page);
    await page.evaluate(({ x, y }) => {
      const frame = document.getElementById("editor-frame");
      const data = new DataTransfer();
      data.setData("application/x-lockbox-asset", "lockbox");
      for (const type of ["dragenter", "dragover", "drop"]) {
        frame.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
      }
    }, { x: layout.world.x + layout.world.width * 0.3, y: layout.world.y + layout.world.height * 0.62 });
    await wait(300);
    check((await page.$$('#editor-props .scene-prop[data-asset="lockbox"]')).length === 1, "the lockbox is dropped onto the photo");

    // Tap the key in the library, then drag it to the right side of the photo.
    await page.click('.asset-tile[data-asset="brass-key"]');
    await wait(200);
    const key = await propCenter(page, "Brass key");
    const target = { x: layout.world.x + layout.world.width * 0.78, y: layout.world.y + layout.world.height * 0.8 };
    await page.mouse.move(key.x, key.y);
    await page.mouse.down();
    await page.mouse.move(target.x, target.y, { steps: 8 });
    await page.mouse.up();
    await wait(200);
    const moved = await propCenter(page, "Brass key");
    check(Math.abs(moved.x - target.x) < 3 && Math.abs(moved.y - target.y) < 3, "the key is dragged into place");
    check(await page.$eval("#prop-lens", node => node.checked), "the key is hidden in the dark by default");

    // Resize the key with its corner handle.
    const before = await page.$eval('.scene-prop.is-selected', node => node.getBoundingClientRect().width);
    const handle = await page.$eval(".scene-prop.is-selected .prop-handle-resize", node => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    await page.mouse.move(handle.x, handle.y);
    await page.mouse.down();
    await page.mouse.move(handle.x + 30, handle.y + 12, { steps: 5 });
    await page.mouse.up();
    await wait(150);
    const after = await page.$eval('.scene-prop.is-selected', node => node.getBoundingClientRect().width);
    check(after > before * 1.2, "the corner handle resizes the key (" + Math.round(before) + " → " + Math.round(after) + " px)");

    // Rotate with the keyboard, then undo and redo it.
    await page.focus("#editor-frame");
    for (let i = 0; i < 3; i += 1) await page.keyboard.press("]");
    check((await page.$eval("#prop-rotation", node => node.value)) === "15", "keyboard rotates the key by 15°");
    await page.click("#undo");
    await wait(100);
    check((await page.$eval("#prop-rotation", node => node.value)) === "10", "undo reverts the last rotation step");
    await page.click("#redo");
    await wait(100);
    check((await page.$eval("#prop-rotation", node => node.value)) === "15", "redo restores it");

    await setField(page, "#clue-digit", "2");

    // Connect the key to the box.
    await selectObject(page, "Lockbox chest");
    const unlockOptions = await page.$$eval("#interaction-required option", nodes => nodes.map(node => node.value));
    check(unlockOptions.includes("Brass key"), "the box can be unlocked with the item the key gives");
    await choose(page, "#interaction-required", "Brass key");
    await wait(100);
    check((await text(page, "#object-flow")).includes("Locked until the player carries “Brass key”"), "choosing the key locks the box automatically");
    check((await page.$$(".editor-link-item")).length === 1, "a link is drawn from the key to the box");
    await setField(page, "#clue-title", "The old chest");
    await setField(page, "#clue-text", SECRET);
    await setField(page, "#clue-digit", "4");

    // A circular condition is caught, then undone.
    await selectObject(page, "Brass key");
    const boxId = await page.evaluate(() => [...document.querySelectorAll(".studio-clue")].find(node => node.querySelector(".studio-clue-title").textContent === "The old chest").dataset.clueId);
    await choose(page, "#interaction-after", boxId);
    await wait(100);
    check((await text(page, "#draft-feedback")).startsWith("Circular condition"), "a circular condition is reported: " + (await text(page, "#draft-feedback")));
    check(await page.$eval("#preview-experience", node => node.disabled), "Preview is blocked while the mystery cannot be finished");
    await page.click("#undo");
    await wait(100);
    check((await page.$eval("#interaction-after", node => node.value)) === "", "undo removes the circular condition");

    // Title and final letter.
    await page.click("#edit-details");
    await setField(page, "#project-title", "Sam's Birthday Box");
    await setField(page, "#project-reward", LETTER);
    await wait(100);
    check(!(await page.$eval("#preview-experience", node => node.disabled)), "Preview is available once the mystery is complete");

    // Test the Ghost Lens inside the editor.
    await page.click("#test-light");
    const keySpot = await propCenter(page, "Brass key");
    await page.mouse.move(keySpot.x, keySpot.y, { steps: 3 });
    check(await page.$eval('#editor-props .scene-prop[data-asset="brass-key"]', node => node.classList.contains("is-lit")), "test light reveals the key in the editor");
    await page.click("#test-light");

    // Preview and finish.
    await page.click("#preview-experience");
    await playMystery(page, "preview");
    await page.click("#reward-create");
    await wait(300);
    check(await page.$eval("#creator", node => !node.hidden), "Back to editor returns to the studio");

    // Export, reload the app, import and finish again.
    const existing = fs.readdirSync(downloads);
    await page.click("#export-experience");
    const file = await download(downloads, existing);
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    check(path.basename(file) === "sam-s-birthday-box.lockbox", "exported " + path.basename(file) + " (" + Math.round(fs.statSync(file).size / 1024) + " KB)");
    check(saved.version === 2 && saved.clues.every(clue => clue.prop), "the file uses schema version 2 with placed objects");
    const guideDone = await page.$$eval("#guide-steps li.is-done", nodes => nodes.length);
    check(guideDone === 4, "all four guide steps are ticked");

    await page.reload({ waitUntil: "networkidle0" });
    await (await page.$("#experience-input")).uploadFile(file);
    await playMystery(page, "imported file");
    check(errors.length === 0, "no console errors or failed requests" + (errors.length ? ": " + errors.join(" | ") : ""));
  } finally {
    await close();
  }
}
