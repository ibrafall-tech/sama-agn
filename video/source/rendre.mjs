// Renders the video page frame by frame. Modes: "apercu <t1,t2,...> <dossier>" or "video <fps> <sortie.mp4> [debut] [fin]".
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
// Working folder: scene.html, assets/ and ecrans/ (from capturer.mjs, mesurer.mjs, fiche.mjs).
const V = (process.env.VIDEO_DIR || new URL(".", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")).replace(/\/$/, "");
const FFMPEG = process.env.FFMPEG || "ffmpeg"; // e.g. the binary of the imageio-ffmpeg Python package
const [mode, a1, a2, a3, a4] = process.argv.slice(2);
const donnees = {
  manifeste: JSON.parse(readFileSync(`${V}/ecrans/manifeste.json`, "utf8")),
  mesures: JSON.parse(readFileSync(`${V}/ecrans/mesures.json`, "utf8")),
  fiche: JSON.parse(readFileSync(`${V}/ecrans/fiche.json`, "utf8")),
};
const nav = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--allow-file-access-from-files", "--disable-web-security"] });
const page = await nav.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
page.on("console", (m) => console.log("page:", m.text()));
page.on("pageerror", (e) => console.log("ERREUR page:", e.message));
await page.goto(`file:///${V}/scene.html`, { waitUntil: "load" });
await page.evaluate((d) => { window.DONNEES = d; }, donnees);
const info = await page.evaluate(() => window.init());
await page.evaluate(() => document.fonts.ready);
console.log("init", JSON.stringify(info));
writeFileSync(`${V}/sons.json`, JSON.stringify(await page.evaluate(() => window.SONS)));
const cdp = await page.createCDPSession();
const capture = async (format) => (await cdp.send("Page.captureScreenshot", { format, quality: format === "jpeg" ? 93 : undefined, optimizeForSpeed: true })).data;

if (mode === "apercu") {
  for (const t of a1.split(",").map(Number)) {
    await page.evaluate((t) => window.render(t), t);
    writeFileSync(`${a2}/t${String(t.toFixed(2)).padStart(6, "0")}.png`, Buffer.from(await capture("png"), "base64"));
  }
} else {
  const fps = Number(a1), debut = Number(a3 || 0), fin = Number(a4 || info.duree);
  const ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a2], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((fin - debut) * fps);
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.render(t), debut + i / fps);
    const buf = Buffer.from(await capture("jpeg"), "base64");
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (i % 300 === 0) console.log(`image ${i}/${n} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  console.log("fini en", ((Date.now() - t0) / 1000).toFixed(0), "s");
}
await nav.close();
