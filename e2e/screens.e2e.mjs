// Not a test: saves screenshots of the Creator Studio and the player to E2E_SHOTS (default docs/screenshots).
import fs from "node:fs";
import path from "node:path";
import { start, wait } from "./harness.mjs";

export async function run() {
  const dir = path.resolve(process.env.E2E_SHOTS || "docs/screenshots");
  fs.mkdirSync(dir, { recursive: true });
  const shot = (page, name) => page.screenshot({ path: path.join(dir, name + ".png") });

  const desk = await start();
  try {
    const { page } = desk;
    await page.evaluate(() => localStorage.clear());
    await page.click("[data-create]");
    await wait(900);
    await shot(page, "creator-studio");
    await page.click("#test-light");
    const key = await page.$eval('#editor-props .scene-prop[data-asset="brass-key"]', node => {
      const r = node.getBoundingClientRect();
      return { x: r.x + r.width / 2 + 40, y: r.y + r.height / 2 + 20 };
    });
    await page.mouse.move(key.x, key.y, { steps: 3 });
    await wait(250);
    await shot(page, "creator-test-light");
    await page.click("#test-light");
    await page.click("#preview-experience");
    await wait(900);
    const chest = await page.$eval('#player-lens .lens-marker[data-clue="gift-chest"]', node => {
      const r = node.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await page.mouse.move(chest.x - 60, chest.y + 10, { steps: 3 });
    await wait(300);
    await shot(page, "player-props");
  } finally {
    await desk.close();
  }

  const phone = await start({ width: 390, height: 844, mobile: true });
  try {
    const { page } = phone;
    await page.evaluate(() => localStorage.clear());
    await page.tap("[data-create]");
    await wait(900);
    await shot(page, "creator-studio-phone");
    await page.tap('.studio-clue[data-clue-id="gift-notebook"]');
    await wait(400);
    await shot(page, "creator-studio-phone-sheet");
  } finally {
    await phone.close();
  }
  console.log("  saved screenshots to " + dir);
}
