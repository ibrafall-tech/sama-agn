import { longDate } from "./time";
import { PLAT_LABEL, PLATS, type DayMenu, type DayOrder, type Plat } from "./types";

export const WEEKDAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"] as const;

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

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Spreadsheet export: semicolons and a BOM so Excel (French settings) opens it cleanly. */
export function exportCsv(date: string, orders: DayOrder[]): string {
  const { plats, people } = summarize(orders);
  const rows: (string | number)[][] = [
    [`Commandes du ${longDate(date)}`],
    [],
    ["Nom", "Plat"],
    ...people.map((p) => [p.name, `${p.platName} (${PLAT_LABEL[p.plat].toLowerCase()})`]),
    [],
    ["Pour le restaurant"],
    ...plats.map((p) => [p.qty, `${p.name} (${p.label.toLowerCase()})`]),
    [],
    ["Total", `${people.length} personne${people.length > 1 ? "s" : ""}`],
  ];
  const CRLF = "\r\n";
  return "﻿" + rows.map((r) => r.map(csvCell).join(";")).join(CRLF) + CRLF;
}
