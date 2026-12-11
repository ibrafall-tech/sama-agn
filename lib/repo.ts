import { db, ready } from "@/lib/db";
import type { Commande } from "@/lib/commande";

type Ligne = { id: string; nom: string; commande: string; created_at: Date };

const versCommande = (l: Ligne): Commande => ({
  id: String(l.id),
  nom: l.nom,
  commande: l.commande,
  heure: new Date(l.created_at).toISOString(),
});

/** Saves an order. The same name + same text again within 2 minutes (double tap, retry
 *  after a slow network) returns the order already saved instead of a duplicate. */
export async function ajouter(jour: string, nom: string, commande: string): Promise<Commande & { doublon: boolean }> {
  await ready();
  const sql = db();
  const [l] = await sql<(Ligne & { doublon: boolean })[]>`
    with existante as (
      select id, nom, commande, created_at from commandes
      where date = ${jour} and lower(nom) = lower(${nom}) and commande = ${commande}
        and created_at > now() - interval '2 minutes'
      order by id desc limit 1
    ), nouvelle as (
      insert into commandes (date, nom, commande)
      select ${jour}::date, ${nom}::text, ${commande}::text
      where not exists (select 1 from existante)
      returning id, nom, commande, created_at
    )
    select *, false as doublon from nouvelle
    union all
    select *, true as doublon from existante`;
  return { ...versCommande(l), doublon: l.doublon };
}

/** The day's orders, oldest first. */
export async function duJour(jour: string): Promise<Commande[]> {
  await ready();
  const lignes = await db()<Ligne[]>`
    select id, nom, commande, created_at from commandes
    where date = ${jour}
    order by created_at, id`;
  return lignes.map(versCommande);
}

export async function supprimer(id: string): Promise<boolean> {
  await ready();
  const r = await db()`delete from commandes where id = ${id}`;
  return r.count > 0;
}
