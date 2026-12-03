// Phone layout (390×844, touch, reduced motion): story still plays and the studio works by touch.
import path from "node:path";
import { check, start, text, wait } from "./harness.mjs";

export async function run() {
  const { page, errors, close } = await start({ width: 390, height: 844, mobile: true, reducedMotion: true });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  try {
    await page.evaluate(() => localStorage.clear());
    check((await overflow()) <= 0, "landing has no horizontal scroll");
    await page.tap("#enter-mystery");
    await page.waitForFunction(() => !document.getElementById("player").hidden);
    await wait(300);
    for (const id of ["clock", "book", "frame"]) {
      await page.tap('#player-lens .lens-marker[data-clue="' + id + '"]');
      await wait(150);
    }
    check((await text(page, "#clue-count")) === "3 / 3 found", "chapter 1 objects respond to taps");
    check((await overflow()) <= 0, "player has no horizontal scroll");

    await page.tap(".brand");
    await wait(200);
    await page.tap("[data-create]");
    await wait(300);
    await (await page.$("#photo-input")).uploadFile(path.resolve("e2e/fixtures/study.jpg"));
    await page.waitForFunction(() => document.getElementById("editor-photo").src.startsWith("data:image/"), { timeout: 8000 });
    await page.tap('.asset-tile[data-asset="lockbox"]');
    await wait(200);
    check((await page.$$("#editor-props .scene-prop")).length === 1, "tapping a library tile adds the object");
    check((await overflow()) <= 0, "studio has no horizontal scroll");

    await page.$eval("#editor-frame", node => node.scrollIntoView({ block: "center" }));
    await wait(150);
    const start = await page.$eval("#editor-props .scene-prop", node => { const r = node.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const world = await page.$eval("#editor-props", node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    const goal = { x: world.x + world.width * 0.3, y: world.y + world.height * 0.4 };
    await page.touchscreen.touchStart(start.x, start.y);
    for (let i = 1; i <= 6; i += 1) await page.touchscreen.touchMove(start.x + ((goal.x - start.x) * i) / 6, start.y + ((goal.y - start.y) * i) / 6);
    await page.touchscreen.touchEnd();
    await wait(200);
    const end = await page.$eval("#editor-props .scene-prop", node => { const r = node.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    check(Math.abs(end.x - goal.x) < 4 && Math.abs(end.y - goal.y) < 4, "a finger drag moves the object");
    check(!(await page.$eval("#undo", node => node.disabled)), "the move can be undone");
    check(errors.length === 0, "no console errors or failed requests" + (errors.length ? ": " + errors.join(" | ") : ""));
  } finally {
    await close();
  }
}
