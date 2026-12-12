/** The menu: what can be ordered and where from, for today, this week or this month. Pure helpers + storage. */
import { db, ready } from "@/lib/db";
import { nettoyerNom } from "@/lib/commande";

export type Portee = "jour" | "semaine" | "mois";
export type Menu = { portee: Portee; lieu: string; plats: string[] };

export const PLATS_MAX = 30;
export const PLAT_MAX = 80;
export const LIEU_MAX = 60;

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The days a menu covers: today, Monday→Sunday of this week, or the whole month. */
export function periode(portee: Portee, jour: string): { du: string; au: string } {
  const d = new Date(`${jour}T12:00:00Z`);
  if (portee === "jour") return { du: jour, au: jour };
  if (portee === "semaine") {
    const lundi = new Date(d);
    lundi.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const dimanche = new Date(lundi);
    dimanche.setUTCDate(lundi.getUTCDate() + 6);
    return { du: iso(lundi), au: iso(dimanche) };
  }
  const premier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 12));
  const dernier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12));
  return { du: iso(premier), au: iso(dernier) };
}

/** What someone typed, tidied: one dish per line, no duplicates, nothing empty. */
export function lirePlats(v: unknown): string[] {
  const brut = Array.isArray(v) ? v.join("\n") : typeof v === "string" ? v : "";
  const vus = new Set<string>();
  const plats: string[] = [];
  for (const l of brut.split(/\r?\n/)) {
    const p = nettoyerNom(l.replace(/^[-•·*]\s*/, "")).slice(0, PLAT_MAX);
    const k = p.toLocaleLowerCase("fr");
    if (!p || vus.has(k)) continue;
    vus.add(k);
    plats.push(p);
  }
  return plats.slice(0, PLATS_MAX);
}

export function lirePortee(v: unknown): Portee | null {
  return v === "jour" || v === "semaine" || v === "mois" ? v : null;
}

/** Today's menu: the most precise one that covers today (day, then week, then month). */
export async function menuDuJour(jour: string): Promise<Menu | null> {
  await ready();
  const [l] = await db()<{ du: string; au: string; lieu: string | null; plats: string }[]>`
    select du::text, au::text, lieu, plats from menus
    where du <= ${jour}::date and au >= ${jour}::date
    order by (au - du), id desc limit 1`;
  if (!l) return null;
  const portee: Portee = l.du === l.au ? "jour" : Number(new Date(l.au)) - Number(new Date(l.du)) <= 7 * 864e5 ? "semaine" : "mois";
  return { portee, lieu: l.lieu ?? "", plats: lirePlats(l.plats) };
}

/** The menu set for exactly this period (to edit it), or null. */
export async function menuDe(portee: Portee, jour: string): Promise<Menu | null> {
  await ready();
  const { du, au } = periode(portee, jour);
  const [l] = await db()<{ lieu: string | null; plats: string }[]>`
    select lieu, plats from menus where du = ${du}::date and au = ${au}::date order by id desc limit 1`;
  return l ? { portee, lieu: l.lieu ?? "", plats: lirePlats(l.plats) } : null;
}

/** Sets (or, with no dish, removes) the menu of today, this week or this month. */
export async function enregistrerMenu(portee: Portee, jour: string, lieu: string, plats: string[]) {
  await ready();
  const { du, au } = periode(portee, jour);
  await db().begin(async (sql) => {
    await sql`delete from menus where du = ${du}::date and au = ${au}::date`;
    if (plats.length)
      await sql`insert into menus (du, au, lieu, plats) values (${du}::date, ${au}::date, ${nettoyerNom(lieu).slice(0, LIEU_MAX) || null}, ${plats.join("\n")})`;
  });
}
