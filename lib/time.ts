/** The office runs on Dakar time (UTC+0, no daylight saving). */
export const TZ = "Africa/Dakar";

/** "2026-12-11" for today in Dakar. */
export function dateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** "vendredi 11 décembre" */
export function longDate(key: string): string {
  return new Date(key + "T12:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
}

/** "11h05" */
export function hourOf(iso: string): string {
  const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const h = parts.find((p) => p.type === "hour")?.value ?? "00";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${Number(h)}h${m}`;
}
