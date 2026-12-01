import { hhmm, longDate } from "./time";
import type { Category, Order, PublicMeal } from "./types";

function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function categoryFromWord(word: string): Category | null {
  const w = normalize(word).replace(/[^a-z ]/g, " ").trim();
  if (!w) return null;
  if (/\b(boissons?|jus|drinks?|rafraichissements?)\b/.test(w)) return "Boisson";
  if (/\b(desserts?|douceurs?)\b/.test(w)) return "Dessert";
  if (/\b(accompagnements?|garnitures?|extras?|supplements?)\b/.test(w)) return "Accompagnement";
  if (/\b(plats?|menu|resistance|principal|principaux)\b/.test(w)) return "Plat";
  return null;
}

const PRICE_RE = /(\d{1,3}(?:[ .  ]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|f|fr|frs|fcfa|cfa|xof)?\.?\s*$/i;

/** "  yassa   poulet " -> "Yassa poulet" */
export function tidyDishName(raw: string): string {
  const t = raw.replace(/\s+/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

/** Best guess of the section for a typed dish; the organizer can change it. */
export function guessCategory(name: string): Category {
  const w = normalize(name);
  if (/\b(thiakry|dessert|fruits?|glaces?|gateaux?|yaourt|salade de fruits|banane)\b/.test(w)) return "Dessert";
  if (/\b(bissap|bouye|gingembre|jus|eau|boissons?|soda|coca|fanta|sprite|cafe|the|ataya|lait)\b/.test(w)) return "Boisson";
  if (/^(frites|pain|attieke|alloco|salade)\b/.test(w)) return "Accompagnement";
  return "Plat";
}

export type ParsedDish ={ name: string; price: number; category: Category };

/**
 * Turns a menu pasted from WhatsApp into dishes. Understands lines such as
 * "Thiéboudienne 2500", "Yassa poulet - 2 000 F", "Bissap : 500f", "Mafé 2,5k"
 * and section headers such as "Boissons :".
 */
export function parseMenuText(text: string): ParsedDish[] {
  const out: ParsedDish[] = [];
  let category: Category = "Plat";
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim().replace(/^(\d+\s*[.)]\s+|[-*•·>]+\s*)/, "").trim();
    if (!line) continue;
    const m = PRICE_RE.exec(line);
    if (!m || m.index === 0) {
      const header = categoryFromWord(line.replace(/:$/, ""));
      const looksLikeHeader = /:$/.test(line) || (header !== null && line.split(/\s+/).length <= 3);
      if (header && looksLikeHeader) {
        category = header;
        continue;
      }
      // "Menu du jeudi – Chez Fatou", "Plats du jour" : a title, not a dish.
      if (header || /:$/.test(line)) continue;
      const name = cleanName(line);
      if (name) out.push({ name, price: 0, category });
      continue;
    }
    const unit = (m[2] || "").toLowerCase();
    let price: number;
    if (unit === "k") price = Math.round(parseFloat(m[1].replace(",", ".")) * 1000);
    else if (/[ .  ]\d{3}$/.test(m[1])) price = parseInt(m[1].replace(/[ .  ]/g, ""), 10);
    else price = Math.round(parseFloat(m[1].replace(",", ".")));
    const name = cleanName(line.slice(0, m.index));
    if (!name) continue;
    out.push({ name, price: Number.isFinite(price) ? price : 0, category });
  }
  return out;
}

function cleanName(s: string): string {
  const t = s.replace(/[\s:–—\-=.…|/]+$/, "").replace(/\s+/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

export type DishTotal = { name: string; price: number; qty: number; amount: number };

export function summarize(orders: Order[]) {
  const byDish = new Map<string, DishTotal>();
  let total = 0;
  let items = 0;
  for (const o of orders) {
    for (const l of o.lines) {
      const key = normalize(l.name);
      const cur = byDish.get(key) ?? { name: l.name, price: l.price, qty: 0, amount: 0 };
      cur.qty += l.qty;
      cur.amount += l.qty * l.price;
      byDish.set(key, cur);
      total += l.qty * l.price;
      items += l.qty;
    }
  }
  const dishes = [...byDish.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "fr"));
  const people = [...orders].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return { dishes, people, total, items };
}

export function linesLabel(o: Pick<Order, "lines">): string {
  return o.lines.map((l) => `${l.qty} × ${l.name}`).join(", ");
}

type MealHead = Pick<PublicMeal, "title" | "restaurant" | "date" | "deadline">;
const NL = "\n";

function head(meal: MealHead): string[] {
  const out = [`*${meal.title}* · ${longDate(meal.date)}`];
  if (meal.restaurant) out.push(`Restaurant : ${meal.restaurant}`);
  return out;
}

/** The invitation the organizer sends on WhatsApp: link + 4-digit code. */
export function inviteText(meal: MealHead, url: string, code: string): string {
  const out = [`${meal.title}${meal.restaurant ? ` chez ${meal.restaurant}` : ""}, ${longDate(meal.date)}.`, "", `Choisissez votre plat ici : ${url}`, `Code : *${code}*`];
  if (meal.deadline) out.push(`Avant ${hhmm(meal.deadline)}.`);
  return out.join(NL);
}

/** The single grouped order to give the restaurant. */
export function restaurantText(meal: MealHead, orders: Order[]): string {
  const { dishes, items, people } = summarize(orders);
  const out = head(meal);
  out.push("", `*Commande : ${items} plat${items > 1 ? "s" : ""} et boisson${items > 1 ? "s" : ""}*`);
  for (const d of dishes) out.push(`${d.qty} × ${d.name}`);
  const notes = people.filter((p) => p.note).map((p) => `• ${p.name.split(" ")[0]} : ${p.note}`);
  if (notes.length) out.push("", "*Précisions*", ...notes);
  return out.join(NL);
}

/** Who ordered what, for handing out the meals. */
export function detailText(meal: MealHead, orders: Order[]): string {
  const { people } = summarize(orders);
  const out = head(meal);
  out.push("", "*Par personne*");
  for (const p of people) out.push(`• ${p.name} : ${linesLabel(p)}${p.note ? ` (${p.note})` : ""}`);
  out.push("", `${people.length} personne${people.length > 1 ? "s" : ""}`);
  return out.join(NL);
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Spreadsheet export: semicolons and a BOM so Excel (French settings) opens it cleanly. */
export function exportCsv(meal: MealHead, orders: Order[]): string {
  const { dishes, people, items } = summarize(orders);
  const rows: (string | number)[][] = [
    [meal.title, longDate(meal.date), meal.restaurant],
    [],
    ["Par personne"],
    ["Nom", "Commande", "Précision"],
    ...people.map((p) => [p.name, linesLabel(p), p.note]),
    [],
    ["Commande groupée"],
    ["Quantité", "Plat"],
    ...dishes.map((d) => [d.qty, d.name]),
    [],
    ["Total", `${items} plats et boissons`, `${people.length} personnes`],
  ];
  const CRLF = "\r\n";
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join(CRLF) + CRLF;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}
