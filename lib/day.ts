import { minutesNow } from "./time";
import { PLAT_LABEL, PLATS, type DayMenu, type DayOrder, type Plat } from "./types";

export const WEEKDAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"] as const;

/** Colleagues choose before this time (Dakar time). HEURE_LIMITE can change it, "12:00" by default. */
export function deadline(): string {
  const v = process.env.HEURE_LIMITE;
  return v && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "12:00";
}

/** "12:00" -> "12h", "11:30" -> "11h30" */
export function hourLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":");
  return `${Number(h)}h${m === "00" ? "" : m}`;
}

/** True once the deadline has passed today. */
export function pastDeadline(limit = deadline(), now: Date = new Date()): boolean {
  const [h, m] = limit.split(":").map(Number);
  return minutesNow(now) >= h * 60 + m;
}

/** 1 = Monday … 5 = Friday, 0 for the weekend. */
export function weekdayOf(dateKey: string): number {
  const d = new Date(dateKey + "T12:00:00Z").getUTCDay(); // 0 Sunday … 6 Saturday
  return d >= 1 && d <= 5 ? d : 0;
}

/** "  yassa    poulet " -> "Yassa poulet" */
export function tidyName(raw: string): string {
  const t = raw.replace(/\s+/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

/** The dishes actually served that day (one or two). */
export function platsOf(menu: DayMenu | null): Plat[] {
  return menu ? PLATS.filter((p) => menu[p].trim()) : [];
}

/** How many of each dish for the restaurant, and everyone in alphabetical order. */
export function summarize(orders: DayOrder[]) {
  const plats = PLATS.map((p) => ({ plat: p, label: PLAT_LABEL[p], name: orders.find((o) => o.plat === p)?.platName ?? "", qty: orders.filter((o) => o.plat === p).length }))
    .filter((x) => x.qty > 0);
  const people = [...orders].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return { plats, people };
}

