// Minimal browser harness for end-to-end checks against the production build in dist/.
// CHROME_PATH must point to a Chrome or Chromium binary. CHROME_ARGS adds extra flags (space separated).
// E2E_BASE serves the build under a sub-path, e.g. "/Lockbox/" to mirror GitHub Pages.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const root = path.resolve("dist");
const base = process.env.E2E_BASE || "/";
const types = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json"
};

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export function check(condition, message) {
  if (!condition) throw new Error("Check failed: " + message);
  console.log("  ok  " + message);
}

export async function start({ width = 1440, height = 900, mobile = false, reducedMotion = false } = {}) {
  if (!process.env.CHROME_PATH) throw new Error("Set CHROME_PATH to a Chrome or Chromium binary.");
  const server = http.createServer((request, response) => {
    const url = decodeURIComponent(request.url.split("?")[0]);
    if (!url.startsWith(base)) { response.writeHead(404); response.end(); return; }
    let file = path.join(root, url.slice(base.length));
    if (!file.startsWith(root)) { response.writeHead(403); response.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  const extra = (process.env.CHROME_ARGS || "").split(" ").filter(Boolean);
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", ...extra]
  });
  const page = await browser.newPage();
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  if (reducedMotion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const errors = [];
  page.on("console", message => { if (["error", "warning"].includes(message.type())) errors.push(message.type() + ": " + message.text()); });
  page.on("pageerror", error => errors.push("pageerror: " + error.message));
  page.on("requestfailed", request => errors.push("requestfailed: " + request.url()));
  page.on("response", response => { if (response.status() >= 400) errors.push("http " + response.status() + ": " + response.url()); });
  await page.goto(origin + base, { waitUntil: "networkidle0" });
  const downloads = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "lockbox-dl-"));
  const cdp = await page.createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  const close = async () => { await browser.close(); server.close(); };
  return { page, errors, close, downloads, origin: origin + base };
}

export const text = (page, selector) => page.$eval(selector, node => node.textContent.trim());

/** Waits for a newly downloaded file and returns its path. */
export async function download(dir, before = []) {
  for (let i = 0; i < 50; i += 1) {
    const files = fs.readdirSync(dir).filter(name => !before.includes(name) && !name.endsWith(".crdownload"));
    if (files.length) return path.join(dir, files[0]);
    await wait(100);
  }
  throw new Error("No download appeared");
}
