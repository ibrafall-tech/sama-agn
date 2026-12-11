import { db, ready } from "./db";
import { hourOf } from "./time";
import type { Commande } from "./commande";

export async function addCommande(date: string, nom: string, commande: string): Promise<void> {
  await ready();
  await db()`insert into commandes (date, nom, commande) values (${date}, ${nom}, ${commande})`;
}

/** The day's orders, oldest first. */
export async function listCommandes(date: string): Promise<Commande[]> {
  await ready();
  const rows = await db()`select id, nom, commande, created_at from commandes where date = ${date} order by created_at, id`;
  return rows.map((r) => ({
    id: String(r.id),
    nom: String(r.nom),
    commande: String(r.commande),
    heure: hourOf(r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at)),
  }));
}

export async function deleteCommande(id: string): Promise<void> {
  await ready();
  if (!/^\d{1,18}$/.test(id)) return;
  await db()`delete from commandes where id = ${id}`;
}
