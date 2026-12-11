/** Idempotent schema, applied automatically on first use (and by `npm run db:migrate`).
 *  One table: each order is a name and free text, sent on a given day.
 *  Tables from earlier versions (menus, plats) are left untouched. */
export const SCHEMA: string[] = [
  `create table if not exists commandes (
    id bigserial primary key,
    date date not null,
    nom text not null,
    commande text not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists commandes_date on commandes (date, created_at)`,
];
