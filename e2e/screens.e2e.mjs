// Not a test: saves screenshots of the Creator Studio and the player to E2E_SHOTS (default docs/screenshots).
import fs from "node:fs";
import path from "node:path";
import { start, wait } from "./harness.mjs";

export async function run() {
  const dir = path.resolve(process.env.E2E_SHOTS || "docs/screenshots");
  fs.mkdirSync(dir, { recursive: true });
  const { page, close } = await start();
  try {
    await page.evaluate(() => localStorage.clear());
    await page.click("[data-create]");
    await (await page.$("#photo-input")).uploadFile(path.resolve("public/assets/chapter-02/lost_archive_room.webp"));
    await page.waitForFunction(() => document.getElementById("editor-photo").src.startsWith("data:image/"));
    await wait(300);
    for (const id of ["lockbox", "brass-key", "letter"]) {
      await page.click('.asset-tile[data-asset="' + id + '"]');
      await wait(150);
    }
    await page.evaluate(() => {
      const ids = [...document.querySelectorAll(".studio-clue")].map(node => node.dataset.clueId);
      return ids;
    });
    await page.click(".studio-clue");
    await page.select("#interaction-required", "Brass key");
    await wait(400);
    await page.screenshot({ path: path.join(dir, "creator-studio.png") });
    await page.click("#test-light");
    const box = await page.$eval("#editor-props", node => { const r = node.getBoundingClientRect(); return { x: r.x + r.width * 0.62, y: r.y + r.height * 0.62 }; });
    await page.mouse.move(box.x, box.y, { steps: 3 });
    await wait(200);
    await page.screenshot({ path: path.join(dir, "creator-test-light.png") });
    await page.click("#test-light");
    await page.click("#edit-details");
    await page.type("#project-title", "The Archivist's Box");
    await page.type("#project-reward", "You found it.");
    await wait(200);
    await page.click("#preview-experience");
    await wait(800);
    const lens = await page.$eval("#player-lens", node => { const r = node.getBoundingClientRect(); return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.55 }; });
    await page.mouse.move(lens.x, lens.y, { steps: 3 });
    await wait(300);
    await page.screenshot({ path: path.join(dir, "player-props.png") });
  } finally {
    await close();
  }
  const phone = await start({ width: 390, height: 844, mobile: true });
  try {
    await phone.page.tap("[data-create]");
    await (await phone.page.$("#photo-input")).uploadFile(path.resolve("public/assets/chapter-02/lost_archive_room.webp"));
    await phone.page.waitForFunction(() => document.getElementById("editor-photo").src.startsWith("data:image/"));
    await phone.page.tap('.asset-tile[data-asset="lockbox"]');
    await wait(300);
    await phone.page.$eval("#editor-frame", node => node.scrollIntoView({ block: "center" }));
    await wait(200);
    await phone.page.screenshot({ path: path.join(dir, "creator-studio-phone.png") });
    console.log("  saved screenshots to " + dir);
  } finally {
    await phone.close();
  }
}
