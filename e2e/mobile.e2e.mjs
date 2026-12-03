// Phone layout (390×844, touch, reduced motion): story still plays and the studio works by touch.
import path from "node:path";
import { check, start, text, wait } from "./harness.mjs";

const selectedCenter = page => page.$eval("#editor-props .scene-prop.is-selected", node => {
  const r = node.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});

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
    await wait(500);
    check((await overflow()) <= 0, "studio has no horizontal scroll");
    check(await page.$eval("#canvas-keys", node => getComputedStyle(node).display === "none"), "keyboard instructions are hidden on touch");
    check(await page.$eval(".canvas-touch-keys", node => getComputedStyle(node).display !== "none"), "touch instructions are shown instead");
    const order = await page.evaluate(() => {
      const top = id => document.getElementById(id).getBoundingClientRect().top;
      return top("editor-frame") < document.querySelector(".studio-sidebar").getBoundingClientRect().top;
    });
    check(order, "the canvas comes before the object list");
    const closed = await page.$eval("#studio-inspector", node => node.getBoundingClientRect().top);
    check(closed > 844 - 60, "settings wait in a collapsed bottom sheet");

    await (await page.$("#photo-input")).uploadFile(path.resolve("e2e/fixtures/study.jpg"));
    await page.waitForFunction(() => document.getElementById("editor-photo").src.startsWith("data:image/"), { timeout: 8000 });
    const count = (await page.$$("#editor-props .scene-prop")).length;
    await page.tap('.asset-tile[data-asset="lockbox"]');
    await wait(400);
    check((await page.$$("#editor-props .scene-prop")).length === count + 1, "tapping a tile adds the object");
    check((await page.$eval("#studio-inspector", node => node.getBoundingClientRect().top)) > 844 - 60, "the sheet stays down so the new object can be dragged");
    await page.tap("#sheet-toggle");
    await wait(400);
    const open = await page.$eval("#studio-inspector", node => node.getBoundingClientRect().top);
    check(open < 844 * 0.6 && open > 844 * 0.45, "the sheet opens to about half the screen (top at " + Math.round(open) + " px)");
    const frameTop = await page.$eval("#editor-frame", node => node.getBoundingClientRect().bottom);
    check(frameTop <= open + 1, "the scene stays visible above the sheet");

    await page.tap("#sheet-toggle");
    await wait(300);
    const start0 = await selectedCenter(page);
    const world = await page.$eval("#editor-props", node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    const goal = { x: world.x + world.width * 0.3, y: world.y + world.height * 0.4 };
    await page.touchscreen.touchStart(start0.x, start0.y);
    for (let i = 1; i <= 6; i += 1) await page.touchscreen.touchMove(start0.x + ((goal.x - start0.x) * i) / 6, start0.y + ((goal.y - start0.y) * i) / 6);
    await page.touchscreen.touchEnd();
    await wait(250);
    const end = await selectedCenter(page);
    check(Math.abs(end.x - goal.x) < 4 && Math.abs(end.y - goal.y) < 4, "a finger drag moves the object");
    check(!(await page.$eval("#undo", node => node.disabled)), "the move can be undone");
    await page.tap("#undo");
    await wait(200);
    const undone = await selectedCenter(page);
    check(Math.abs(undone.x - start0.x) < 4 && Math.abs(undone.y - start0.y) < 4, "undo puts it back");

    await page.tap("#sheet-toggle");
    await wait(300);
    await page.tap("#test-animation");
    await wait(200);
    const frame = await page.$eval("#editor-props .scene-prop.is-selected [data-role=\"base\"]", node => node.getAttribute("src"));
    check(frame.endsWith("lockbox_12.webp"), "Play animation works by touch (reduced motion jumps to the open lid)");
    check(errors.length === 0, "no console errors or failed requests" + (errors.length ? ": " + errors.join(" | ") : ""));
  } finally {
    await close();
  }
}
