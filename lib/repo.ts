import { randomBytes } from "node:crypto";
import { db, ready } from "@/lib/db";
import type { Commande } from "@/lib/commande";

type Ligne = { id: string; nom: string; commande: string; created_at: Date };

const versCommande = (l: Ligne): Commande => ({
  id: String(l.id),
  nom: l.nom,
  commande: l.commande,
  heure: new Date(l.created_at).toISOString(),
});

/** Saves an order and returns, with it, the secret that lets this phone remove it.
 *  The same name + same text again within 2 minutes (double tap, retry after a slow
 *  network) returns the order already saved instead of a duplicate. */
export async function ajouter(jour: string, nom: string, commande: string): Promise<Commande & { jeton: string; doublon: boolean }> {
  await ready();
  const jeton = randomBytes(16).toString("base64url");
  const [l] = await db()<(Ligne & { jeton: string; doublon: boolean })[]>`
    with existante as (
      select id, nom, commande, created_at, jeton from commandes
      where date = ${jour} and lower(nom) = lower(${nom}) and commande = ${commande}
        and created_at > now() - interval '2 minutes'
      order by id desc limit 1
    ), nouvelle as (
      insert into commandes (date, nom, commande, jeton)
      select ${jour}::date, ${nom}::text, ${commande}::text, ${jeton}::text
      where not exists (select 1 from existante)
      returning id, nom, commande, created_at, jeton
    )
    select *, false as doublon from nouvelle
    union all
    select *, true as doublon from existante`;
  return { ...versCommande(l), jeton: l.jeton ?? "", doublon: l.doublon };
}

/** The day's orders, oldest first (secrets never leave the server). */
export async function duJour(jour: string): Promise<Commande[]> {
  await ready();
  const lignes = await db()<Ligne[]>`
    select id, nom, commande, created_at from commandes
    where date = ${jour}
    order by created_at, id`;
  return lignes.map(versCommande);
}

/** Removes an order, only with the secret its phone received. */
export async function supprimer(id: string, jeton: string): Promise<boolean> {
  await ready();
  const r = await db()`delete from commandes where id = ${id} and jeton is not null and jeton = ${jeton}`;
  return r.count > 0;
}

/** Changes an order's text: only today's, only with the secret its phone received. Keeps its place in the list. */
export async function modifier(jour: string, id: string, jeton: string, commande: string): Promise<Commande | null> {
  await ready();
  const [l] = await db()<Ligne[]>`
    update commandes set commande = ${commande}
    where id = ${id} and date = ${jour}::date and jeton is not null and jeton = ${jeton}
    returning id, nom, commande, created_at`;
  return l ? versCommande(l) : null;
}
