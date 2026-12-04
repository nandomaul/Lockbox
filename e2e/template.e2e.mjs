// First-time journey: open the studio, keep the ready-made mystery, write a secret, play it, export it,
// import it and finish it. Also imports a legacy version 1 file and solves its lock.
import fs from "node:fs";
import path from "node:path";
import { check, download, start, text, wait } from "./harness.mjs";

const SECRET = "Your present is behind the third book on the top shelf.";
const LETTER = "Happy birthday, Ana. I hope the hunt was worth it.";

async function marker(page, id) {
  return page.$eval('#player-lens .lens-marker[data-clue="' + id + '"]', node => {
    const rect = node.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, revealed: node.classList.contains("is-revealed") };
  });
}

async function shine(page, id) {
  const point = await marker(page, id);
  await page.mouse.move(point.x, point.y, { steps: 5 });
  await wait(150);
  return { ...point, revealed: (await marker(page, id)).revealed };
}

/** Plays "A Gift in the Archive": notebook → hidden key → locked chest → letter. */
async function playGift(page, label) {
  await page.waitForFunction(() => !document.getElementById("player").hidden);
  await wait(600);
  check(!(await shine(page, "gift-key")).revealed, label + ": the key stays hidden before the notebook is read");
  const chest = await shine(page, "gift-chest");
  await page.mouse.click(chest.x, chest.y);
  await wait(200);
  check((await text(page, "#player-feedback")).includes("Find Brass key"), label + ": the chest refuses to open without the key");
  const book = await shine(page, "gift-notebook");
  await page.mouse.click(book.x, book.y);
  await wait(400);
  check(await page.$eval("#note-dialog", node => node.open), label + ": the notebook shows its message right away");
  check(await page.$eval("#note-digit", node => node.hidden), label + ": objects without a number show no digit");
  await page.click("#close-note");
  const key = await shine(page, "gift-key");
  check(key.revealed, label + ": the light finds the key after the notebook");
  await page.mouse.click(key.x, key.y);
  await wait(900);
  check((await text(page, "#inventory-list")) === "Brass key", label + ": the key goes to the inventory");
  const open = await shine(page, "gift-chest");
  await page.mouse.click(open.x, open.y);
  await page.waitForFunction(() => document.getElementById("lock-dialog").open, { timeout: 4000 });
  check(await page.$eval("#lock-entry", node => node.hidden), label + ": no combination lock is needed");
  check((await text(page, "#reward-text")) === LETTER, label + ": opening the chest solves the mystery and shows the letter");
  await page.click("#close-lock");
  const cards = await page.$$("#evidence-list button");
  await cards[2].click();
  await wait(200);
  check((await text(page, "#note-text")) === SECRET, label + ": the chest holds the new secret");
  await page.click("#close-note");
}

export async function run() {
  const { page, errors, close, downloads } = await start();
  try {
    await page.evaluate(() => localStorage.clear());
    await page.click("[data-create]");
    await wait(500);
    check((await page.$$(".studio-clue")).length === 3, "the studio opens with a ready-made mystery");
    check(!(await page.$eval("#preview-experience", node => node.disabled)), "it can be played immediately");
    check((await page.$$("#guide-steps li.is-done")).length === 1, "step 1 of the guide is already done");

    await page.click('[data-guide="secret"]');
    await wait(200);
    check((await page.$eval("#clue-title", node => node.value)) === "The locked chest", "“Edit the secret” selects the final object");
    check(await page.evaluate(() => document.activeElement?.id === "clue-text"), "and puts the cursor in its message");
    await page.keyboard.type(SECRET);
    await page.$eval("#clue-text", node => node.dispatchEvent(new Event("change", { bubbles: true })));
    await page.click("#edit-details");
    check((await page.$eval("#goal-mode", node => node.value)) === "unlock", "the template is won by opening the final object");
    await page.$eval("#project-reward", node => { node.value = ""; });
    await page.type("#project-reward", LETTER);
    await page.$eval("#project-reward", node => node.dispatchEvent(new Event("change", { bubbles: true })));

    // The selected object's animation can be tested on the canvas.
    await page.click('.studio-clue[data-clue-id="gift-chest"]');
    await page.click("#test-animation");
    await wait(900);
    const frame = await page.$eval('#editor-props .scene-prop[data-clue="gift-chest"] [data-role="base"]', node => node.getAttribute("src"));
    check(frame.endsWith("lockbox_12.webp"), "“Play animation” opens the chest on the canvas");
    await wait(1000);
    const reset = await page.$eval('#editor-props .scene-prop[data-clue="gift-chest"] [data-role="base"]', node => node.getAttribute("src"));
    check(reset.endsWith("lockbox_01.webp"), "and puts it back afterwards");

    await page.click('[data-guide="preview"]');
    await playGift(page, "preview");
    await page.click("#back-to-editor");
    await wait(300);

    const before = fs.readdirSync(downloads);
    await page.click("#export-experience");
    const file = await download(downloads, before);
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    check(saved.version === 3 && saved.goal.mode === "unlock" && saved.goal.target === "gift-chest", "the export is version 3 with the unlock goal");
    check(saved.clues.every(clue => clue.digit === ""), "no object needs a number");
    check(saved.image.startsWith("data:image/webp"), "the archive photo is embedded");
    check((await page.$$("#guide-steps li.is-done")).length === 4, "all four steps are ticked");

    await page.reload({ waitUntil: "networkidle0" });
    await (await page.$("#experience-input")).uploadFile(file);
    await playGift(page, "imported file");

    // A version 1 file, as exported by P0 or the HTML prototype, still plays with its lock.
    const photo = "data:image/jpeg;base64," + fs.readFileSync(path.resolve("e2e/fixtures/study.jpg")).toString("base64");
    const legacy = {
      version: 1, title: "Old Format", opening: "Two numbers.", reward: "It still works.", image: photo,
      clues: [
        { id: "a", x: 0.3, y: 0.5, title: "Left", text: "", digit: "5" },
        { id: "b", x: 0.7, y: 0.5, title: "Right", text: "", digit: "9" }
      ]
    };
    const legacyFile = path.join(downloads, "old-format.lockbox");
    fs.writeFileSync(legacyFile, JSON.stringify(legacy));
    await page.click(".brand");
    await wait(200);
    await (await page.$("#experience-input")).uploadFile(legacyFile);
    await page.waitForFunction(() => !document.getElementById("player").hidden);
    await wait(400);
    for (const id of ["a", "b"]) {
      const point = await shine(page, id);
      await page.mouse.click(point.x, point.y);
      await wait(200);
    }
    await page.click("#open-lock");
    await wait(250);
    await page.focus("#lock-dials input");
    await page.keyboard.type("59");
    await page.click(".unlock-button");
    await wait(400);
    check((await text(page, "#reward-text")) === "It still works.", "a version 1 file imports and its lock opens with 59");
    check(errors.length === 0, "no console errors or failed requests" + (errors.length ? ": " + errors.join(" | ") : ""));
  } finally {
    await close();
  }
}
