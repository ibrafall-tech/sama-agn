// Where each control sits (390×844 coordinates), and the printed sheet as an image with its tick boxes. LOCAL only.
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const [OUT, PROFIL] = process.argv.slice(2);
const URL = "http://localhost:3101/";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => execFileSync("docker", ["exec", "samaagn-db-1", "psql", "-q", "-t", "-U", "midi", "-d", "midi", "-c", q]).toString().trim();
const AUJ = "(now() at time zone 'Africa/Dakar')::date";
const nav = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, userDataDir: PROFIL });
const rect = (p, sel) => p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });

async function page(stockage, dpr = 2) {
  const p = await nav.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  await p.setRequestInterception(true);
  p.on("request", async (req) => {
    if (req.method() === "GET" && req.url().startsWith(`${URL}api/commandes`)) {
      const j = await (await fetch(`${URL}api/commandes`)).json();
      j.date = "2026-12-14";
      return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify(j) });
    }
    req.continue();
  });
  await p.evaluateOnNewDocument((s) => {
    Object.defineProperty(navigator, "standalone", { value: true });
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    // The sheet says it was printed at 11:52.
    const Vraie = Date;
    const decal = Vraie.parse("2026-12-14T11:52:00Z") - Vraie.now();
    class Horloge extends Vraie {
      constructor(...a) {
        if (a.length === 0) super(Vraie.now() + decal);
        else super(...a);
      }
      static now() {
        return Vraie.now() + decal;
      }
    }
    window.Date = Horloge;
  }, stockage);
  await p.goto(URL, { waitUntil: "load" });
  await pause(2500);
  return p;
}

const m = {};
let p = await page({});
m.nom = await rect(p, "input[name=nom]");
m.commande = await rect(p, "#commande");
m.envoyer = await rect(p, "button[type=submit]");
await p.tap("#commande");
await p.keyboard.type("thiep pou");
await pause(500);
m.suggestion1 = await rect(p, ".suggestion");
await p.close();

const abdou = sql(`select id from commandes where nom = 'Abdou Sow' and date = ${AUJ}`);
const jeton = sql(`select jeton from commandes where id = ${abdou}`);
p = await page({ "sama-agn:nom": "Abdou Sow", "sama-agn:miennes": JSON.stringify({ [abdou]: jeton }) });
m.maCommande = await rect(p, ".ma-commande");
m.cloche = await rect(p, ".cloche").catch(() => null);
await p.tap(".ma-commande");
await pause(600);
m.enregistrer = await rect(p, "button[type=submit]");
m.commandeEdition = await rect(p, "#commande");
await p.close();

p = await page({ "sama-agn:nom": "Khady Mbaye" });
m.voir = await rect(p, ".journal-tete");
await p.tap(".journal-tete");
await pause(800);
m.imprimer = await p.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find((x) => x.textContent.includes("Imprimer"));
  const r = b.getBoundingClientRect();
  return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
});
m.aCommander = await p.evaluate(() => {
  const h = [...document.querySelectorAll("h2,h3,p,span")].find((x) => x.textContent.trim().startsWith("À commander"));
  const r = h.getBoundingClientRect();
  return { y: r.y + scrollY };
});
m.parPersonne = await p.evaluate(() => {
  const h = [...document.querySelectorAll("h2,h3,p")].find((x) => x.textContent.trim() === "Par personne");
  const r = h.getBoundingClientRect();
  return { y: r.y + scrollY };
});
m.hauteurPage = await p.evaluate(() => document.documentElement.scrollHeight);
await p.close();

// The printed sheet, laid out exactly as for printing, as a big image, with every tick box.
p = await page({ "sama-agn:nom": "Khady Mbaye" }, 3);
await p.emulateMediaType("print");
await p.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
await pause(800);
const fiche = await p.$(".fiche");
await fiche.screenshot({ path: `${OUT}/fiche.png` });
m.fiche = await p.evaluate(() => {
  const f = document.querySelector(".fiche").getBoundingClientRect();
  const rel = (e) => { const r = e.getBoundingClientRect(); return { x: (r.x - f.x) / f.width, y: (r.y - f.y) / f.height, w: r.width / f.width, h: r.height / f.height }; };
  return {
    ratio: f.height / f.width,
    cases: [...document.querySelectorAll(".fiche .case")].map(rel),
    blocs: [...document.querySelectorAll(".fiche .fiche-bloc")].map(rel),
    tete: rel(document.querySelector(".fiche-tete")),
  };
});
await p.close();
await nav.close();
writeFileSync(`${OUT}/mesures.json`, JSON.stringify(m, null, 1));
console.log(JSON.stringify({ ...m, fiche: { ratio: m.fiche.ratio, cases: m.fiche.cases.length } }, null, 0));
