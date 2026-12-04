// Runs every end-to-end suite in order: node e2e/run.mjs [suite...]
const all = ["story", "template", "creator-studio", "mobile"];
const selected = process.argv.slice(2).length ? process.argv.slice(2) : all;
let failed = 0;
for (const name of selected) {
  console.log("\n" + name);
  try {
    const suite = await import("./" + name + ".e2e.mjs");
    await suite.run();
  } catch (error) {
    failed += 1;
    console.error("  FAIL " + (error instanceof Error ? error.message : error));
  }
}
console.log(failed ? "\n" + failed + " suite(s) failed" : "\nall suites passed");
process.exit(failed ? 1 : 0);
