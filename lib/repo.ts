import type postgres from "postgres";
import { db, ready } from "./db";
import type { Category, Dish, HistoryPayload, Meal, MealListItem, MyMeal, Order, OrderLine, PublicMeal } from "./types";
import { CATEGORIES } from "./types";
import type { MealInput } from "./validation";

type Row = Record<string, unknown>;

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));
const cat = (v: unknown): Category => (CATEGORIES.includes(v as Category) ? (v as Category) : "Plat");

const MEAL_COLS = "id, slug, code, title, restaurant, date::text as date, deadline, closed, created_at";
const ORDER_COLS = "id, person_id, name, note, lines, total, created_by, updated_at";

function toMeal(r: Row): Meal {
  return {
    id: String(r.id),
    slug: String(r.slug),
    code: String(r.code),
    title: String(r.title),
    restaurant: String(r.restaurant ?? ""),
    date: String(r.date),
    deadline: String(r.deadline ?? ""),
    closed: r.closed === true,
    createdAt: iso(r.created_at),
  };
}

export function publicMeal(m: Meal): PublicMeal {
  const { id: _id, code: _code, ...rest } = m;
  return rest;
}

function toDish(r: Row): Dish {
  return { id: String(r.id), name: String(r.name), price: Number(r.price), category: cat(r.category), position: Number(r.position) };
}

function toOrder(r: Row): Order {
  let raw = r.lines;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { raw = []; }
  }
  return {
    id: String(r.id),
    personId: String(r.person_id),
    name: String(r.name),
    note: String(r.note ?? ""),
    lines: (Array.isArray(raw) ? raw : []) as OrderLine[],
    total: Number(r.total),
    createdBy: String(r.created_by),
    updatedAt: iso(r.updated_at),
  };
}

/* ---------- ids ---------- */

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (l, 1, o, 0, i)

export function newSlug(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => SLUG_ALPHABET[b % SLUG_ALPHABET.length]).join("");
}

export function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return String(n).padStart(4, "0");
}

/* ---------- meals ---------- */

export async function listMeals(): Promise<MealListItem[]> {
  await ready();
  const rows = await db().unsafe(
    `select ${MEAL_COLS},
       (select count(*) from meal_orders o where o.meal_id = m.id)::int as orders,
       coalesce((select sum(total) from meal_orders o where o.meal_id = m.id), 0)::int as total
     from meals m order by date desc, created_at desc limit 60`,
  );
  return rows.map((r) => ({ ...toMeal(r), orders: Number(r.orders), total: Number(r.total) }));
}

export async function getMeal(id: string): Promise<Meal | null> {
  await ready();
  const [r] = await db().unsafe(`select ${MEAL_COLS} from meals where id = $1`, [id]);
  return r ? toMeal(r) : null;
}

export async function getMealBySlug(slug: string): Promise<Meal | null> {
  await ready();
  const [r] = await db().unsafe(`select ${MEAL_COLS} from meals where slug = $1`, [slug]);
  return r ? toMeal(r) : null;
}

export async function getDishes(mealId: string): Promise<Dish[]> {
  await ready();
  return (await db()`select id, name, price, category, position from meal_dishes where meal_id = ${mealId} order by position, name`).map(toDish);
}

export async function getOrders(mealId: string): Promise<Order[]> {
  await ready();
  return (await db().unsafe(`select ${ORDER_COLS} from meal_orders where meal_id = $1 order by lower(name)`, [mealId])).map(toOrder);
}

export async function getOrder(mealId: string, personId: string): Promise<Order | null> {
  await ready();
  const [r] = await db().unsafe(`select ${ORDER_COLS} from meal_orders where meal_id = $1 and person_id = $2`, [mealId, personId]);
  return r ? toOrder(r) : null;
}

export async function countOrders(mealId: string): Promise<number> {
  await ready();
  const [r] = await db()`select count(*)::int as n from meal_orders where meal_id = ${mealId}`;
  return Number(r?.n ?? 0);
}

async function writeDishes(tx: postgres.Sql, mealId: string, dishes: MealInput["dishes"]) {
  const keep = dishes.map((d) => d.id).filter((id): id is string => !!id);
  if (keep.length) await tx`delete from meal_dishes where meal_id = ${mealId} and id::text not in ${tx(keep)}`;
  else await tx`delete from meal_dishes where meal_id = ${mealId}`;
  let position = 0;
  for (const d of dishes) {
    position++;
    if (d.id) {
      const updated = await tx`
        update meal_dishes set name = ${d.name}, price = ${d.price}, category = ${d.category}, position = ${position}
        where id = ${d.id} and meal_id = ${mealId} returning id`;
      if (updated.length) continue;
    }
    await tx`insert into meal_dishes (meal_id, name, price, category, position) values (${mealId}, ${d.name}, ${d.price}, ${d.category}, ${position})`;
  }
}

export async function createMeal(input: MealInput): Promise<Meal> {
  await ready();
  return db().begin(async (txRaw) => {
    const tx = txRaw as unknown as postgres.Sql;
    let row: Row | undefined;
    for (let attempt = 0; attempt < 5 && !row; attempt++) {
      const rows = await tx.unsafe(
        `insert into meals (slug, code, title, restaurant, date, deadline) values ($1, $2, $3, $4, $5, $6)
         on conflict (slug) do nothing returning ${MEAL_COLS}`,
        [newSlug(), newCode(), input.title, input.restaurant, input.date, input.deadline],
      );
      row = rows[0];
    }
    if (!row) throw new Error("Impossible de créer le lien du repas, réessayez.");
    const meal = toMeal(row);
    await writeDishes(tx, meal.id, input.dishes);
    return meal;
  }) as Promise<Meal>;
}

export async function updateMeal(id: string, input: MealInput): Promise<void> {
  await ready();
  await db().begin(async (txRaw) => {
    const tx = txRaw as unknown as postgres.Sql;
    await tx`update meals set title = ${input.title}, restaurant = ${input.restaurant}, date = ${input.date},
      deadline = ${input.deadline}, updated_at = now() where id = ${id}`;
    await writeDishes(tx, id, input.dishes);
  });
}

export async function setClosed(id: string, closed: boolean): Promise<void> {
  await ready();
  await db()`update meals set closed = ${closed}, updated_at = now() where id = ${id}`;
}

export async function newMealCode(id: string): Promise<string> {
  await ready();
  const code = newCode();
  await db()`update meals set code = ${code}, updated_at = now() where id = ${id}`;
  await db()`delete from meal_code_failures where meal_id = ${id}`;
  return code;
}

export async function deleteMeal(id: string): Promise<void> {
  await ready();
  await db()`delete from meals where id = ${id}`;
}

/** Meals this person opened, most recent first, with their own total. */
export async function myMeals(ids: string[], personId: string): Promise<MyMeal[]> {
  if (!ids.length) return [];
  await ready();
  const sql = db();
  const rows = await sql`
    select m.slug, m.title, m.restaurant, m.date::text as date, m.deadline, m.closed, m.created_at,
      (select o.total from meal_orders o where o.meal_id = m.id and o.person_id = ${personId}) as my_total
    from meals m where m.id::text in ${sql(ids)} order by m.date desc, m.created_at desc limit 20`;
  return rows.map((r) => ({
    slug: String(r.slug),
    title: String(r.title),
    restaurant: String(r.restaurant ?? ""),
    date: String(r.date),
    deadline: String(r.deadline ?? ""),
    closed: r.closed === true,
    createdAt: iso(r.created_at),
    myTotal: r.my_total == null ? null : Number(r.my_total),
  }));
}

/* ---------- code guessing protection ---------- */

/** Failed code attempts on this meal in the last 15 minutes (all people together). */
export async function recentFailures(mealId: string): Promise<number> {
  await ready();
  const [r] = await db()`select count(*)::int as n from meal_code_failures where meal_id = ${mealId} and at > now() - interval '15 minutes'`;
  return Number(r?.n ?? 0);
}

export async function recordFailure(mealId: string): Promise<void> {
  await ready();
  await db()`insert into meal_code_failures (meal_id) values (${mealId})`;
}

/* ---------- orders ---------- */

/** Prices always come from the database, never from the phone. */
export async function upsertOrder(args: {
  mealId: string;
  personId: string;
  name: string;
  note: string;
  items: { dishId: string; qty: number }[];
  createdBy: string;
}): Promise<Order | null> {
  await ready();
  const sql = db();
  const ids = [...new Set(args.items.map((i) => i.dishId))];
  const dishes = ids.length
    ? (await sql`select id, name, price from meal_dishes where meal_id = ${args.mealId} and id::text in ${sql(ids)}`).map((r) => ({ id: String(r.id), name: String(r.name), price: Number(r.price) }))
    : [];
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const qty = new Map<string, number>();
  for (const i of args.items) if (byId.has(i.dishId)) qty.set(i.dishId, (qty.get(i.dishId) ?? 0) + i.qty);
  const lines: OrderLine[] = [...qty].map(([id, q]) => ({ dishId: id, name: byId.get(id)!.name, price: byId.get(id)!.price, qty: q }));
  if (!lines.length) {
    await sql`delete from meal_orders where meal_id = ${args.mealId} and person_id = ${args.personId}`;
    return null;
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const [r] = await sql`
    insert into meal_orders (meal_id, person_id, name, note, lines, total, created_by)
    values (${args.mealId}, ${args.personId}, ${args.name}, ${args.note}, ${sql.json(lines as unknown as postgres.JSONValue)}, ${total}, ${args.createdBy})
    on conflict (meal_id, person_id) do update set name = excluded.name, note = excluded.note, lines = excluded.lines,
      total = excluded.total, created_by = excluded.created_by, updated_at = now()
    returning id, person_id, name, note, lines, total, created_by, updated_at`;
  return toOrder(r);
}

export async function deleteOrder(mealId: string, personId: string): Promise<void> {
  await ready();
  await db()`delete from meal_orders where meal_id = ${mealId} and person_id = ${personId}`;
}

/** Keep the name on this person's open orders in step when they correct it. */
export async function renamePerson(personId: string, name: string): Promise<void> {
  await ready();
  await db()`update meal_orders o set name = ${name} from meals m
    where o.meal_id = m.id and o.person_id = ${personId} and m.closed = false`;
}

/* ---------- history ---------- */

export async function history(excludeId?: string): Promise<HistoryPayload> {
  await ready();
  const sql = db();
  const exclude = excludeId ?? "00000000-0000-0000-0000-000000000000";
  const [sugg, prev] = await Promise.all([
    sql`
      select d.name, d.price, d.category, c.cnt::int as count from (
        select distinct on (lower(name)) lower(name) as k, name, price, category, meal_id
        from meal_dishes where meal_id <> ${exclude} order by lower(name), position
      ) d join (select lower(name) as k, count(*) as cnt from meal_dishes where meal_id <> ${exclude} group by 1) c using (k)
      order by c.cnt desc, d.name limit 40`,
    sql`select m.id, m.title, m.restaurant, m.deadline from meals m
      where m.id <> ${exclude} and exists (select 1 from meal_dishes x where x.meal_id = m.id)
      order by m.created_at desc limit 1`,
  ]);
  let previous: HistoryPayload["previous"] = null;
  if (prev[0]) {
    const dishes = await sql`select name, price, category from meal_dishes where meal_id = ${String(prev[0].id)} order by position, name`;
    previous = {
      title: String(prev[0].title),
      restaurant: String(prev[0].restaurant ?? ""),
      deadline: String(prev[0].deadline ?? ""),
      dishes: dishes.map((d) => ({ name: String(d.name), price: Number(d.price), category: cat(d.category) })),
    };
  }
  return {
    suggestions: sugg.map((s) => ({ name: String(s.name), price: Number(s.price), category: cat(s.category), count: Number(s.count) })),
    previous,
  };
}
