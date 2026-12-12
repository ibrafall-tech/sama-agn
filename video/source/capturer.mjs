// Real app screens for the video, keystroke by keystroke. LOCAL server (3101) and LOCAL database only.
// The day shown is moved to a Monday (only in the answer the page receives), so the story fits a working day.
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2];
const PROFIL = process.argv[3];
const URL = "http://localhost:3101/";
const JOUR_AFFICHE = "2026-12-14"; // lundi 14 décembre
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => execFileSync("docker", ["exec", "samaagn-db-1", "psql", "-q", "-t", "-U", "midi", "-d", "midi", "-c", q]).toString().trim();
const AUJ = "(now() at time zone 'Africa/Dakar')::date";

const nav = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, userDataDir: PROFIL });
await nav.defaultBrowserContext().overridePermissions("http://localhost:3101", ["notifications"]);

const manifeste = {};
async function telephone(stockage, { installee = false } = {}) {
  const p = await nav.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.setRequestInterception(true);
  p.on("request", async (req) => {
    if (req.method() === "GET" && req.url().startsWith(`${URL}api/commandes`)) {
      const r = await fetch(`${URL}api/commandes`);
      const j = await r.json();
      j.date = JOUR_AFFICHE;
      return req.respond({ status: 200, contentType: "application/json", headers: { "cache-control": "no-store" }, body: JSON.stringify(j) });
    }
    req.continue();
  });
  await p.evaluateOnNewDocument(
    (s, inst) => {
      if (inst) Object.defineProperty(navigator, "standalone", { value: true });
      if (sessionStorage.getItem("pret")) return;
      sessionStorage.setItem("pret", "1");
      localStorage.clear();
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    },
    stockage,
    installee,
  );
  await p.goto(URL, { waitUntil: "load" });
  await pause(2500);
  return p;
}

/** A numbered sequence of screens: seq.prendre() after each step. */
function sequence(p, nom) {
  mkdirSync(`${OUT}/${nom}`, { recursive: true });
  let n = 0;
  const etapes = [];
  return {
    async prendre(note = "", opts = {}) {
      const f = `${String(n++).padStart(3, "0")}.png`;
      await p.screenshot({ path: `${OUT}/${nom}/${f}`, ...opts });
      etapes.push({ f, note, t: Date.now() });
    },
    fin() {
      manifeste[nom] = etapes;
    },
  };
}
async function taper(p, seq, texte, note) {
  for (const ch of texte) {
    if (ch === "\n") await p.keyboard.press("Enter");
    else await p.keyboard.type(ch);
    await pause(140);
    await seq.prendre(note);
  }
}
/** Slow every animation down 10×, to film it smoothly. */
async function ralenti(p, taux) {
  const c = await p.createCDPSession();
  await c.send("Animation.enable");
  await c.send("Animation.setPlaybackRate", { playbackRate: taux });
  return c;
}
async function filmer(p, seq, duree, note) {
  const fin = Date.now() + duree;
  while (Date.now() < fin) await seq.prendre(note);
}

// ── A. First visit: name, order with suggestions, send ─────────────────────────
let p = await telephone({});
let s = sequence(p, "a-commande");
await s.prendre("accueil");
await p.tap("input[name=nom]");
await pause(200);
await s.prendre("focus nom");
await taper(p, s, "Abdou Sow", "nom");
await p.tap("#commande");
await pause(300);
await s.prendre("focus commande");
await taper(p, s, "thiep", "thiep");
await pause(400);
await s.prendre("suggestions thiep");
await taper(p, s, " pou", "thiep pou");
await pause(400);
await s.prendre("suggestions thiep pou");
await p.tap(".suggestion");
await pause(400);
await s.prendre("choisi Thiéboudienne poulet");
await taper(p, s, "\nyasa gui", "yasa gui");
await pause(400);
await s.prendre("suggestion Yassa poulet");
await p.tap(".suggestion");
await pause(400);
await s.prendre("choisi Yassa poulet");
await taper(p, s, "\n2 biss", "2 biss");
await pause(400);
await s.prendre("suggestion Bissap");
await p.tap(".suggestion");
await pause(400);
await s.prendre("choisi 2 Bissap");
await p.tap("#commande"); // keyboard focus elsewhere: close the list
await p.evaluate(() => document.activeElement.blur());
await pause(500);
await s.prendre("pret");
s.fin();

// Send, filmed slowed down 10×.
s = sequence(p, "b-envoi");
const cdp = await ralenti(p, 0.1);
await s.prendre("avant");
await p.tap("button[type=submit]");
await filmer(p, s, 9000, "baax na");
await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
await pause(800);
await s.prendre("fin");
s.fin();
await p.close();
sql(`update commandes set created_at = (${AUJ} + time '11:46') at time zone 'UTC' where nom = 'Abdou Sow' and date = ${AUJ}`);
const abdou = sql(`select id from commandes where nom = 'Abdou Sow' and date = ${AUJ}`);
const jetonAbdou = sql(`select jeton from commandes where id = ${abdou}`);

// ── B. Coming back: « Ta commande », modify ─────────────────────────────────────
p = await telephone({ "sama-agn:nom": "Abdou Sow", "sama-agn:miennes": JSON.stringify({ [abdou]: jetonAbdou }) }, { installee: true });
s = sequence(p, "c-modifier");
await s.prendre("ta commande");
await p.tap(".ma-commande");
await pause(500);
await s.prendre("modifier");
// Changed mind: a jus de bouye instead of the 2 bissap. Caret at the end, remove the line, pick the new drink.
await p.evaluate(() => {
  const t = document.querySelector("#commande");
  t.focus();
  t.setSelectionRange(t.value.length, t.value.length);
});
for (let i = 0; i < "2 Bissap".length; i++) {
  await p.keyboard.press("Backspace");
  await pause(110);
  await s.prendre("efface");
}
await taper(p, s, "bouy", "bouy");
await pause(400);
await s.prendre("suggestion Jus de bouye");
await p.tap(".suggestion");
await pause(400);
await s.prendre("choisi Jus de bouye");
await p.evaluate(() => document.activeElement.blur());
await pause(400);
await s.prendre("pret a enregistrer");
const cdp2 = await ralenti(p, 0.1);
await p.tap("button[type=submit]");
await filmer(p, s, 7000, "modifie");
await cdp2.send("Animation.setPlaybackRate", { playbackRate: 1 });
await pause(800);
await s.prendre("fin");
s.fin();

// The bell: off, then on.
s = sequence(p, "d-cloche");
await p.reload({ waitUntil: "load" });
await pause(3000);
await s.prendre("cloche off");
await p.tap(".cloche");
for (let i = 0; i < 160; i++) {
  await pause(250);
  if ((await p.$eval(".cloche", (b) => b.getAttribute("aria-pressed"))) === "true") break;
}
await pause(300);
await s.prendre("cloche on");
s.fin();
await p.close();

// ── C. The one who goes to the restaurant: unfold, scroll, a new order arrives ──
p = await telephone({ "sama-agn:nom": "Khady Mbaye" });
s = sequence(p, "e-liste");
await s.prendre("repliee");
await p.tap(".journal-tete");
await pause(900);
await s.prendre("depliee");
await s.prendre("page entiere", { fullPage: true });
s.fin();
// A colleague orders while Khady looks: the list moves by itself.
s = sequence(p, "f-direct");
await p.evaluate(() => window.scrollTo(0, 0));
await pause(300);
await s.prendre("avant");
await fetch(`${URL}api/commandes`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nom: "Ibou Gueye", commande: "Mafé bœuf" }) });
sql(`update commandes set created_at = (${AUJ} + time '11:49') at time zone 'UTC' where nom = 'Ibou Gueye' and date = ${AUJ}`);
await pause(6500);
await s.prendre("apres");
await s.prendre("apres page entiere", { fullPage: true });
s.fin();
await p.close();

writeFileSync(`${OUT}/manifeste.json`, JSON.stringify(manifeste, null, 1));
await nav.close();
console.log(Object.fromEntries(Object.entries(manifeste).map(([k, v]) => [k, v.length])));
