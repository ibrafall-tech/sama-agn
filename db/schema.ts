/** Idempotent schema, applied automatically on first use (and by `npm run db:migrate`).
 *  A "meal" (repas) is an occasional group order: one link, one 4-digit code, one menu. */
export const SCHEMA: string[] = [
  `create table if not exists meals (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    code text not null,
    title text not null,
    restaurant text not null default '',
    date date not null,
    deadline text not null default '',
    closed boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists meals_date_idx on meals (date desc, created_at desc)`,
  `create table if not exists meal_dishes (
    id uuid primary key default gen_random_uuid(),
    meal_id uuid not null references meals(id) on delete cascade,
    name text not null,
    price integer not null default 0 check (price >= 0),
    category text not null default 'Plat',
    position integer not null default 0
  )`,
  `create index if not exists meal_dishes_meal_idx on meal_dishes (meal_id)`,
  `create table if not exists meal_orders (
    id uuid primary key default gen_random_uuid(),
    meal_id uuid not null references meals(id) on delete cascade,
    person_id text not null,
    name text not null,
    note text not null default '',
    lines jsonb not null default '[]'::jsonb,
    total integer not null default 0,
    created_by text not null,
    updated_at timestamptz not null default now(),
    unique (meal_id, person_id)
  )`,
  `create index if not exists meal_orders_person_idx on meal_orders (person_id, updated_at desc)`,
  `create table if not exists meal_code_failures (
    meal_id uuid not null references meals(id) on delete cascade,
    at timestamptz not null default now()
  )`,
  `create index if not exists meal_code_failures_idx on meal_code_failures (meal_id, at desc)`,
];
