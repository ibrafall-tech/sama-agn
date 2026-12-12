import { db, ready } from "@/lib/db";

/** What the browser gives when it accepts notifications (PushSubscription.toJSON()). */
export type Abonnement = { endpoint: string; keys: { p256dh: string; auth: string } };

const B64 = /^[\w-]{16,200}={0,2}$/;

/** Accepts only a real push subscription: an https address and its two keys. */
export function lireAbonnement(entree: unknown): Abonnement | null {
  const e = (entree && typeof entree === "object" ? entree : {}) as Record<string, unknown>;
  const k = (e.keys && typeof e.keys === "object" ? e.keys : {}) as Record<string, unknown>;
  const endpoint = typeof e.endpoint === "string" ? e.endpoint : "";
  const p256dh = typeof k.p256dh === "string" ? k.p256dh : "";
  const auth = typeof k.auth === "string" ? k.auth : "";
  if (endpoint.length > 1000 || !B64.test(p256dh) || !B64.test(auth)) return null;
  try {
    if (new URL(endpoint).protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { endpoint, keys: { p256dh, auth } };
}

/** Saves (or refreshes) a phone's subscription, with its name and whether it already ordered today. */
export async function abonner(a: Abonnement, nom: string | null, commandeLe: string | null) {
  await ready();
  await db()`
    insert into rappels (endpoint, p256dh, auth, nom, commande_le)
    values (${a.endpoint}, ${a.keys.p256dh}, ${a.keys.auth}, ${nom}, ${commandeLe})
    on conflict (endpoint) do update
      set p256dh = excluded.p256dh, auth = excluded.auth, nom = excluded.nom, commande_le = excluded.commande_le`;
}

export async function desabonner(endpoint: string) {
  await ready();
  await db()`delete from rappels where endpoint = ${endpoint}`;
}

/** The phones to remind today: no order from this phone, and no order under its name. */
export async function aRappeler(jour: string): Promise<(Abonnement & { nom: string | null })[]> {
  await ready();
  const lignes = await db()<{ endpoint: string; p256dh: string; auth: string; nom: string | null }[]>`
    select r.endpoint, r.p256dh, r.auth, r.nom from rappels r
    where r.commande_le is distinct from ${jour}::date
      and not exists (
        select 1 from commandes c
        where c.date = ${jour}::date and r.nom is not null and lower(trim(c.nom)) = lower(trim(r.nom))
      )`;
  return lignes.map((l) => ({ endpoint: l.endpoint, keys: { p256dh: l.p256dh, auth: l.auth }, nom: l.nom }));
}
