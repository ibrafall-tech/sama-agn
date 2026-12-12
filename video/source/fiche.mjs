import puppeteer from "puppeteer-core";
const [SORTIE] = process.argv.slice(2);
const URL = "http://localhost:3101/";
const nav = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const p = await nav.newPage();
await p.setViewport({ width: 390, height: 800 });
await p.setRequestInterception(true);
p.on("request", async (req) => {
  if (req.method() === "GET" && req.url().startsWith(`${URL}api/commandes`)) {
    const j = await (await fetch(`${URL}api/commandes`)).json();
    j.date = "2026-12-14";
    return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify(j) });
  }
  req.continue();
});
await p.evaluateOnNewDocument(() => {
  const Vraie = Date;
  const decal = Vraie.parse("2026-12-14T11:52:00Z") - Vraie.now();
  class Horloge extends Vraie {
    constructor(...a) { if (a.length === 0) super(Vraie.now() + decal); else super(...a); }
    static now() { return Vraie.now() + decal; }
  }
  window.Date = Horloge;
});
await p.goto(URL, { waitUntil: "load" });
await new Promise((r) => setTimeout(r, 2500));
await p.pdf({ path: SORTIE, preferCSSPageSize: true });
await nav.close();
