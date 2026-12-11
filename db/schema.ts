/** Idempotent schema, applied automatically on first use (and by `npm run db:migrate`).
 *  One table: one row per order. The tables of earlier versions (week_menu, day_orders,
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
];
