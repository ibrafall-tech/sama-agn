/** Idempotent schema, applied automatically on first use (and by `npm run db:migrate`).
 *  One menu per weekday (Monday to Friday), the same every week: a Senegalese dish
 *  and a European dish. Each colleague picks one of the two, for today only. */
export const SCHEMA: string[] = [
  `create table if not exists week_menu (
    weekday integer primary key check (weekday between 1 and 5),
    senegalais text not null default '',
    europeen text not null default ''
  )`,
  `create table if not exists day_orders (
    date date not null,
    person_id text not null,
    name text not null,
    plat text not null check (plat in ('senegalais', 'europeen')),
    plat_name text not null,
    created_by text not null,
    updated_at timestamptz not null default now(),
    primary key (date, person_id)
  )`,
  `create table if not exists closed_days (date date primary key)`,
  // Earlier versions: one-off meals shared by link, then optional extras and notes. All gone.
  `alter table day_orders drop column if exists extras`,
  `alter table day_orders drop column if exists note`,
  `drop table if exists extras`,
  `drop table if exists meal_code_failures`,
  `drop table if exists meal_orders`,
  `drop table if exists meal_dishes`,
  `drop table if exists meals`,
];
