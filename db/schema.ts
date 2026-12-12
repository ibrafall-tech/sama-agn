/** Idempotent schema, applied automatically on first use (and by `npm run db:migrate`).
 *  commandes: one row per order. rappels: the phones that asked for the 11 o'clock reminder.
 *  menus: what can be ordered, for a day, a week or a month (the most precise one wins), and where from. The tables of earlier versions (week_menu, day_orders,
 *  closed_days) are left untouched on purpose, so no data is ever lost. */
export const SCHEMA: string[] = [
  `create table if not exists commandes (
    id bigserial primary key,
    date date not null,
    nom text not null,
    commande text not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists commandes_date_created_at on commandes (date, created_at)`,
  // Secret given back to the phone that sent the order: only that phone can remove it.
  `alter table commandes add column if not exists jeton text`,
  // One row per phone that asked to be reminded (Web Push subscription).
  // commande_le: the last day this phone ordered; nom: the name it orders under (also matched).
  `create table if not exists rappels (
    endpoint text primary key,
    p256dh text not null,
    auth text not null,
    nom text,
    commande_le date,
    cree_le timestamptz not null default now()
  )`,
  `create table if not exists menus (
    id bigserial primary key,
    du date not null,
    au date not null,
    lieu text,
    plats text not null,
    cree_le timestamptz not null default now()
  )`,
  `create index if not exists menus_du_au on menus (du, au)`,
];
