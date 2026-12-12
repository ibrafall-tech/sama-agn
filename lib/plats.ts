/**
 * The dishes people order at the office, with every way they get typed:
 * French, Wolof, with or without accents, "thiep", "ceeb", "tieb", "thiebou dieune"…
 * Used for the suggestions under the order field and to group the summary
 * ("thiep poulet" and "Thiéboudienne poulet" count as the same dish).
 * Pure: no database, no browser API.
 */

type Plat = {
  /** How the dish is written on the list and the sheet. */
  nom: string;
  /** Every other way to write it (accents and case do not matter). */
  variantes: string[];
  /** Proteins that make a separate dish: "Yassa" + "poulet" → "Yassa poulet". */
  avec?: Partial<Record<Garniture, string>>;
};

type Garniture = "poulet" | "poisson" | "viande" | "boeuf" | "agneau" | "mouton";

/** The words for each protein, Wolof included (guinar = chicken, jën = fish, yapp = meat). */
const GARNITURES: Record<Garniture, string[]> = {
  poulet: ["poulet", "guinar", "ginaar", "guinaar", "poulets"],
  poisson: ["poisson", "jen", "dieune", "dieun", "djeun", "jenn", "poissons", "rouge"],
  viande: ["viande", "yapp", "yap", "yaap"],
  boeuf: ["boeuf", "bœuf", "nak", "vache"],
  agneau: ["agneau", "xar"],
  mouton: ["mouton", "kharr", "khar"],
};

export const PLATS: Plat[] = [
  {
    nom: "Thiéboudienne",
    variantes: [
      "thieboudienne", "thiebou dieune", "thieboudieune", "thiebou dieun", "thiebou djeun", "thieb", "thiep", "thiebou", "tieb", "tiep",
      "tiebou dieune", "ceeb", "ceebu jen", "cebu jen", "ceeb bu jen", "cep", "ceb", "riz au poisson", "riz poisson",
    ],
    avec: { poisson: "Thiéboudienne poisson", poulet: "Thiéboudienne poulet", viande: "Thiébou yapp", boeuf: "Thiébou yapp" },
  },
  { nom: "Thiéboudienne poisson", variantes: ["thieboudienne rouge", "thieb rouge", "ceeb bu xonq"] },
  { nom: "Thiéboudienne poulet", variantes: ["thiebou guinar", "thieb guinar", "ceebu ginaar", "riz au poulet"] },
  { nom: "Thiébou yapp", variantes: ["thiebou yapp", "thieb yapp", "ceebu yapp", "thiebou yap", "riz a la viande", "riz viande"] },
  { nom: "Thiéboudienne blanc", variantes: ["thieb blanc", "ceeb bu weex", "thiebou dieune blanc", "thieboudienne blanche"] },
  {
    nom: "Yassa",
    variantes: ["yassa", "yasa", "yassa oignon"],
    avec: { poulet: "Yassa poulet", poisson: "Yassa poisson", viande: "Yassa viande", boeuf: "Yassa viande", agneau: "Yassa viande" },
  },
  {
    nom: "Mafé",
    variantes: ["mafe", "maffe", "mafé", "tigadegue", "tiga dege", "sauce arachide"],
    avec: { boeuf: "Mafé bœuf", viande: "Mafé bœuf", poulet: "Mafé poulet", agneau: "Mafé agneau", mouton: "Mafé agneau", poisson: "Mafé poisson" },
  },
  { nom: "Domoda", variantes: ["domoda", "domodah", "domada"] },
  { nom: "Soupou kandja", variantes: ["soupou kandja", "soupoukandia", "soupou kandia", "soupe kandja", "supu kanja", "soupoukandja", "kandja", "sauce gombo"] },
  { nom: "Thiou", variantes: ["thiou", "tiou", "cuu", "tchou"], avec: { poulet: "Thiou poulet", poisson: "Thiou poisson", viande: "Thiou viande" } },
  { nom: "Caldou", variantes: ["caldou", "kaldou", "kaldu", "caldu"] },
  { nom: "Dibi", variantes: ["dibi", "dibiterie"], avec: { agneau: "Dibi agneau", mouton: "Dibi agneau", poulet: "Dibi poulet" } },
  { nom: "Thiéré", variantes: ["thiere", "thiéré", "cere", "couscous mil", "thiere mboum"] },
  { nom: "Bassi salté", variantes: ["bassi salte", "bassi", "basi salte"] },
  { nom: "Mbakhal", variantes: ["mbakhal", "mbaxal", "mbakal"] },
  { nom: "Thiakry", variantes: ["thiakry", "thiakri", "chakry", "degue", "dégué", "cakri"] },
  { nom: "Lakh", variantes: ["lakh", "lakhou", "lax", "laax"] },
  { nom: "Ngalakh", variantes: ["ngalakh", "ngalax"] },
  { nom: "Vermicelles", variantes: ["vermicelles", "vermicelle", "vermi"] },
  { nom: "Riz sauce", variantes: ["riz sauce", "riz a la sauce"] },
  { nom: "Riz blanc", variantes: ["riz blanc", "riz nature"] },
  { nom: "Attiéké", variantes: ["attieke", "atieke", "attiéké poisson"], avec: { poisson: "Attiéké poisson", poulet: "Attiéké poulet" } },
  { nom: "Alloco", variantes: ["alloco", "aloko", "banane plantain"] },
  { nom: "Poulet braisé", variantes: ["poulet braise", "guinar braise", "poulet grille", "poulet roti", "poulet frites"] },
  { nom: "Poisson braisé", variantes: ["poisson braise", "poisson grille", "dorade braisee", "capitaine braise"] },
  { nom: "Brochettes", variantes: ["brochettes", "brochette", "dibi brochette"] },
  { nom: "Chawarma", variantes: ["chawarma", "shawarma", "chawerma", "chwarma"] },
  { nom: "Sandwich", variantes: ["sandwich", "sandwitch", "sandwiche"] },
  { nom: "Pain ndambé", variantes: ["pain ndambe", "ndambe", "nambe", "pain nambe", "ndambé guedj", "ndambe guedj"] },
  { nom: "Pain thon", variantes: ["pain thon", "pain au thon", "sandwich thon"] },
  { nom: "Fataya", variantes: ["fataya", "fatayas", "fataya viande", "fataya poisson"] },
  { nom: "Pastels", variantes: ["pastels", "pastel", "pastels poisson"] },
  { nom: "Accras", variantes: ["accras", "akara", "acara", "beignets niebe", "accra"] },
  { nom: "Nems", variantes: ["nems", "nem"] },
  { nom: "Salade composée", variantes: ["salade composee", "salade", "salade mixte"] },
  { nom: "Spaghetti", variantes: ["spaghetti", "spaghettis", "spagetti", "pates", "macaroni"] },
  { nom: "Omelette", variantes: ["omelette", "omelet", "omelette frites"] },
  { nom: "Frites", variantes: ["frites", "frite", "pommes frites"] },
  { nom: "Hamburger", variantes: ["hamburger", "burger", "cheeseburger"] },
  { nom: "Pizza", variantes: ["pizza", "pizzas"] },
  { nom: "Pain", variantes: ["pain", "baguette", "mburu"] },
  { nom: "Bissap", variantes: ["bissap", "bisap", "jus de bissap", "bissap rouge"] },
  { nom: "Jus de bouye", variantes: ["jus de bouye", "bouye", "bouy", "jus bouye", "pain de singe"] },
  { nom: "Jus de gingembre", variantes: ["jus de gingembre", "gingembre", "ginger", "jinjer", "jus gingembre"] },
  { nom: "Ditakh", variantes: ["ditakh", "ditax", "jus de ditakh"] },
  { nom: "Jus de tamarin", variantes: ["tamarin", "dakhar", "jus de tamarin"] },
  { nom: "Eau", variantes: ["eau", "bouteille d eau", "eau minerale", "kirene", "ndox"] },
  { nom: "Coca", variantes: ["coca", "coca cola", "cola"] },
  { nom: "Fanta", variantes: ["fanta"] },
  { nom: "Café Touba", variantes: ["cafe touba", "touba"] },
  { nom: "Attaya", variantes: ["attaya", "ataya", "the", "thé"] },
];

/**
 * Comparison key: lower case, no accents, no punctuation, and the spelling quirks
 * that change nothing to the ear ("thieb" ≈ "tieb", "yassa" ≈ "yasa", "ou" ≈ "u").
 */
export function son(s: string): string {
  return s
    .toLocaleLowerCase("fr")
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/h/g, "")
    .replace(/ou/g, "u")
    .replace(/y/g, "i")
    .replace(/(\p{L})\1+/gu, "$1")
    .trim()
    .replace(/\s+/g, " ");
}

/** The plain key used to add up identical lines (no sound folding: "pain" and "pan" stay apart). */
function cle(s: string): string {
  return s
    .toLocaleLowerCase("fr")
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

type Entree = { nom: string; sons: string[] };
/** Every dish, plus its versions with a protein ("Yassa" → "Yassa poulet", "Yassa poisson"…), each with all its spellings. */
const ENTREES: Entree[] = (() => {
  const parNom = new Map<string, Set<string>>();
  const ajouter = (nom: string, sons: string[]) => {
    const e = parNom.get(nom) ?? new Set([son(nom)]);
    for (const x of sons) e.add(x);
    parNom.set(nom, e);
  };
  for (const p of PLATS) {
    ajouter(p.nom, p.variantes.map(son));
    for (const [g, nom] of Object.entries(p.avec ?? {}) as [Garniture, string][])
      ajouter(nom, [p.nom, ...p.variantes].flatMap((v) => GARNITURES[g].map((mot) => son(`${v} ${mot}`))));
  }
  return [...parNom].map(([nom, sons]) => ({ nom, sons: [...sons] }));
})();

const GARNITURE_PAR_SON = new Map<string, Garniture>();
for (const [g, mots] of Object.entries(GARNITURES) as [Garniture, string[]][]) for (const m of mots) GARNITURE_PAR_SON.set(son(m), g);

const PAR_NOM = new Map(PLATS.map((p) => [p.nom, p]));
const PAR_SON = new Map<string, Plat>();
for (const p of PLATS) for (const v of [p.nom, ...p.variantes]) if (!PAR_SON.has(son(v))) PAR_SON.set(son(v), p);

/**
 * The usual name of a line when we recognise it, else null:
 * "thiep" → "Thiéboudienne", "ceebu jen poulet" → "Thiéboudienne poulet", "yassa guinar" → "Yassa poulet".
 * Only what is sure: a recognised dish, followed by nothing or by a protein.
 */
export function nomUsuel(ligne: string): string | null {
  const s = son(ligne);
  if (!s) return null;
  const exact = PAR_SON.get(s);
  if (exact) return exact.nom;
  const mots = s.split(" ");
  // The longest beginning that is a dish, then the rest must be one protein ("au poulet", "bu jen"…).
  for (let i = mots.length - 1; i >= 1; i--) {
    const plat = PAR_SON.get(mots.slice(0, i).join(" "));
    if (!plat) continue;
    const reste = mots.slice(i).filter((m) => !["au", "a", "la", "le", "aux", "de", "du", "bu", "avec", "sauce"].includes(m));
    if (reste.length !== 1) return null;
    const g = GARNITURE_PAR_SON.get(reste[0]);
    const nom = g ? (plat.avec?.[g] ?? PAR_NOM.get(`${plat.nom} ${g}`)?.nom) : undefined;
    return nom ?? null;
  }
  return null;
}

/** Levenshtein distance, stopping early above `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prec = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cour = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      cour[j] = Math.min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      min = Math.min(min, cour[j]);
    }
    if (min > max) return max + 1;
    prec = cour;
  }
  return prec[b.length];
}

/** How well a typed beginning fits a name (0 = not at all). Each typed word must start a word of the name. */
function note(tape: string[], cible: string): number {
  const mots = cible.split(" ");
  let total = 0;
  let depuis = 0;
  for (const t of tape) {
    let trouve = 0;
    for (let j = depuis; j < mots.length; j++) {
      const m = mots[j];
      if (m.startsWith(t)) trouve = t.length === m.length ? 3 : 2;
      // Typos forgiven once the word is long enough ("tiboudienne", "mafféé"): one, two from 7 letters.
      else if (t.length >= 5) {
        const max = t.length >= 7 ? 2 : 1;
        for (let n = t.length - 1; n <= t.length + 1 && !trouve; n++) if (distance(t, m.slice(0, n), max) <= max) trouve = 1;
      }
      if (trouve) {
        depuis = j + 1;
        break;
      }
    }
    if (!trouve) return 0;
    total += trouve;
  }
  const tout = tape.join(" ");
  if (cible === tout) return total + 5; // exactly a known way to write it
  // Starts the same way: good; every word of the name left untyped costs a little.
  return total + (cible.startsWith(tout) ? 2 : 0) - (mots.length - depuis) * 0.3;
}

export type Suggestion = { texte: string; combien: number; auMenu?: boolean };

/** A line's quantity, kept in front of the suggestion: "2 thie" → "2 ", "thie". */
export function separerQuantite(ligne: string): { prefixe: string; reste: string } {
  const m = /^(\s*(?:[-•·*]\s*)?(?:\d{1,2}\s*(?:x|×|\*)?\s+)?)(.*)$/i.exec(ligne);
  return { prefixe: m?.[1] ?? "", reste: m?.[2] ?? ligne };
}

/**
 * Suggestions for what is being typed on one line: today's menu first, then what colleagues took today
 * (with how many), then the known dishes. At most `max`, nothing under 2 letters, nothing that is already exactly what is typed.
 */
export function suggerer(saisie: string, duJour: { texte: string; quantite: number }[] = [], max = 5, menu: string[] = []): Suggestion[] {
  const { reste } = separerQuantite(saisie);
  const tape = son(reste).split(" ").filter(Boolean);
  if (!tape.length || tape.join("").length < 2) return [];
  const deja = cle(reste);
  const vus = new Map<string, { texte: string; combien: number; score: number; rang: number }>();
  const ajouter = (texte: string, combien: number, score: number, rang: number) => {
    const k = cle(texte);
    if (!k || k === deja) return;
    const avant = vus.get(k);
    if (!avant || score > avant.score) vus.set(k, { texte, combien: Math.max(combien, avant?.combien ?? 0), score, rang: Math.min(rang, avant?.rang ?? rang) });
    else avant.combien = Math.max(avant.combien, combien);
  };
  const menuCles = new Set(menu.map(cle));
  for (const m of menu) {
    const s = note(tape, son(m));
    if (s > 0) ajouter(m, 0, s + 8, -2);
  }
  for (const r of duJour) {
    const s = note(tape, son(r.texte));
    if (s > 0) ajouter(r.texte, r.quantite, s + 4 + Math.min(r.quantite, 6) / 2, -1);
  }
  ENTREES.forEach((e, rang) => {
    let best = 0;
    for (const v of e.sons) best = Math.max(best, note(tape, v));
    if (best > 0) ajouter(e.nom, 0, best, rang);
  });
  return [...vus.values()]
    // Best fit, then what colleagues took today, then the most common dishes (the list above is in that order).
    .sort((a, b) => b.score - a.score || b.combien - a.combien || a.rang - b.rang)
    .slice(0, max)
    .map(({ texte, combien }) => (menuCles.has(cle(texte)) ? { texte, combien, auMenu: true } : { texte, combien }));
}

export { cle as cleLigne };
