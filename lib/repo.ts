import type postgres from "postgres";
import { db, ready } from "./db";
import { weekdayOf } from "./day";
import { PLATS, type DayMenu, type DayOrder, type Extra, type Plat } from "./types";

type Row = Record<string, unknown>;

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));

function toOrder(r: Row): DayOrder {
  let raw = r.extras;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { raw = []; }
  }
  return {
    personId: String(r.person_id),
    name: String(r.name),
    plat: (PLATS as readonly string[]).includes(String(r.plat)) ? (r.plat as Plat) : "senegalais",
    platName: String(r.plat_name),
    extras: Array.isArray(raw) ? raw.map(String) : [],
    note: String(r.note ?? ""),
    updatedAt: iso(r.updated_at),
  };
}

/* ---------- the weekly menu ---------- */

export async function getWeek(): Promise<DayMenu[]> {
  await ready();
  const rows = await db()`select weekday, senegalais, europeen from week_menu`;
  const byDay = new Map(rows.map((r) => [Number(r.weekday), r]));
  return [1, 2, 3, 4, 5].map((weekday) => ({
    weekday,
    senegalais: String(byDay.get(weekday)?.senegalais ?? ""),
    europeen: String(byDay.get(weekday)?.europeen ?? ""),
  }));
}

/** Today's menu, or null on the weekend or when nothing is written for that day. */
export async function getDayMenu(date: string): Promise<DayMenu | null> {
  const weekday = weekdayOf(date);
  if (!weekday) return null;
  const day = (await getWeek())[weekday - 1];
  return day.senegalais || day.europeen ? day : null;
}

export async function getExtras(): Promise<Extra[]> {
  await ready();
  return (await db()`select id, name from extras order by position, name`).map((r) => ({ id: String(r.id), name: String(r.name) }));
}

export async function saveWeek(days: DayMenu[], extras: { id?: string; name: string }[]): Promise<void> {
  await ready();
  await db().begin(async (txRaw) => {
    const tx = txRaw as unknown as postgres.Sql;
    for (const d of days) {
      await tx`insert into week_menu (weekday, senegalais, europeen) values (${d.weekday}, ${d.senegalais}, ${d.europeen})
        on conflict (weekday) do update set senegalais = excluded.senegalais, europeen = excluded.europeen`;
    }
    const keep = extras.map((e) => e.id).filter((id): id is string => !!id);
    if (keep.length) await tx`delete from extras where id::text not in ${tx(keep)}`;
    else await tx`delete from extras`;
    let position = 0;
    for (const e of extras) {
      position++;
      if (e.id) {
        const done = await tx`update extras set name = ${e.name}, position = ${position} where id = ${e.id} returning id`;
        if (done.length) continue;
      }
      await tx`insert into extras (name, position) values (${e.name}, ${position})`;
    }
  });
}

/* ---------- open / closed ---------- */

export async function isClosed(date: string): Promise<boolean> {
  await ready();
  return (await db()`select 1 from closed_days where date = ${date}`).length > 0;
}

export async function setClosed(date: string, closed: boolean): Promise<void> {
  await ready();
  if (closed) await db()`insert into closed_days (date) values (${date}) on conflict do nothing`;
  else await db()`delete from closed_days where date = ${date}`;
}

/* ---------- orders ---------- */

export async function getOrders(date: string): Promise<DayOrder[]> {
  await ready();
  return (await db()`select * from day_orders where date = ${date} order by lower(name)`).map(toOrder);
}

export async function getOrder(date: string, personId: string): Promise<DayOrder | null> {
  await ready();
  const [r] = await db()`select * from day_orders where date = ${date} and person_id = ${personId}`;
  return r ? toOrder(r) : null;
}

export async function countOrders(date: string): Promise<number> {
  await ready();
  const [r] = await db()`select count(*)::int as n from day_orders where date = ${date}`;
  return Number(r?.n ?? 0);
}

/** Dish and extra names always come from the menu, never from the phone. */
export async function saveOrder(args: {
  date: string;
  personId: string;
  name: string;
  plat: Plat;
  extraIds: string[];
  note: string;
  createdBy: string;
}): Promise<DayOrder | { error: string }> {
  const menu = await getDayMenu(args.date);
  const platName = menu?.[args.plat] ?? "";
  if (!platName) return { error: "Ce plat n'est pas au menu aujourd'hui." };
  const all = await getExtras();
  const extras = all.filter((e) => args.extraIds.includes(e.id)).map((e) => e.name);
  const sql = db();
  const [r] = await sql`
    insert into day_orders (date, person_id, name, plat, plat_name, extras, note, created_by)
    values (${args.date}, ${args.personId}, ${args.name}, ${args.plat}, ${platName}, ${sql.json(extras)}, ${args.note}, ${args.createdBy})
    on conflict (date, person_id) do update set name = excluded.name, plat = excluded.plat, plat_name = excluded.plat_name,
      extras = excluded.extras, note = excluded.note, created_by = excluded.created_by, updated_at = now()
    returning *`;
  return toOrder(r);
}

export async function deleteOrder(date: string, personId: string): Promise<void> {
  await ready();
  await db()`delete from day_orders where date = ${date} and person_id = ${personId}`;
}

/** Keep the name on today's order in step when someone corrects it. */
export async function renamePerson(personId: string, name: string, date: string): Promise<void> {
  await ready();
  await db()`update day_orders set name = ${name} where person_id = ${personId} and date = ${date}`;
}
