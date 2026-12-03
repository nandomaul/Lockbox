// Regression: the three original chapters play end to end with their approved combinations.
import { check, start, text, wait } from "./harness.mjs";

const chapters = [
  { title: "The Forgotten Room", code: "731", reward: "Mira’s first letter" },
  { title: "The Lost Archive", code: "482", reward: "Mira’s last letter" },
  { title: "The Last Hour", code: "619", reward: null }
];

export async function run() {
  const { page, errors, close } = await start();
  try {
    await page.click("#enter-mystery");
    for (const [index, chapter] of chapters.entries()) {
      await page.waitForFunction(() => !document.getElementById("player").hidden, { timeout: 5000 });
      await wait(400);
      check((await text(page, "#player-title")) === chapter.title, "chapter " + (index + 1) + " opens: " + chapter.title);
      const ids = await page.$$eval("#player-lens .lens-marker", nodes => nodes.map(node => node.dataset.clue));
      if (index === 2) {
        await page.click('#player-lens .lens-marker[data-clue="scope"]');
        check((await text(page, "#clue-count")).startsWith("0"), "the telescope waits for the clock");
      }
      for (const id of ids) {
        await page.click('#player-lens .lens-marker[data-clue="' + id + '"]');
        await wait(index === 2 && id === "clock" ? 1000 : 250);
      }
      check((await text(page, "#stage-lock-code")) === "Code " + chapter.code, "evidence shows code " + chapter.code);
      await page.click("#open-lock");
      await wait(250);
      await page.keyboard.type("000");
      await page.click(".unlock-button");
      await wait(200);
      check((await text(page, "#lock-feedback")).includes("lock held"), "a wrong code keeps the lock closed");
      await page.focus("#lock-dials input");
      await page.keyboard.type(chapter.code);
      await page.click(".unlock-button");
      await wait(900);
      if (chapter.reward) {
        check((await text(page, "#reward-heading")) === chapter.reward, "reward opens: " + chapter.reward);
        await page.click("#continue-chapter");
        await wait(1600);
      }
    }
    await wait(1200);
    check(await page.$eval("#cinematic-ending", node => !node.hidden), "daybreak finale is shown");
    const story = JSON.parse(await page.evaluate(() => localStorage.getItem("lockbox.story.v1")));
    check(story.completed.length === 3, "progress records all three chapters");
    check(errors.length === 0, "no console errors or failed requests" + (errors.length ? ": " + errors.join(" | ") : ""));
  } finally {
    await close();
  }
}
