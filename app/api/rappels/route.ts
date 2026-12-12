import { jourDakar, nettoyerNom } from "@/lib/commande";
import { abonner, desabonner, lireAbonnement } from "@/lib/rappels";

export const dynamic = "force-dynamic";

const json = (corps: unknown, status = 200) => Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

async function lire(req: Request): Promise<Record<string, unknown> | null> {
  const brut = await req.text().catch(() => "");
  if (brut.length > 4_000) return null;
  try {
    const v = JSON.parse(brut);
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

/** A phone turns the reminder on, or refreshes it: { abonnement, nom, commandeAujourdhui }. */
export async function PUT(req: Request) {
  const corps = await lire(req);
  const a = lireAbonnement(corps?.abonnement);
  if (!corps || !a) return json({ erreur: "Requête invalide." }, 400);
  const nom = nettoyerNom(corps.nom) || null;
  try {
    await abonner(a, nom, corps.commandeAujourdhui === true ? jourDakar() : null);
    return json({ ok: true });
  } catch (e) {
    console.error("PUT /api/rappels", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}

/** A phone turns the reminder off: { endpoint }. */
export async function DELETE(req: Request) {
  const corps = await lire(req);
  const endpoint = typeof corps?.endpoint === "string" ? corps.endpoint : "";
  if (!endpoint || endpoint.length > 1000) return json({ erreur: "Requête invalide." }, 400);
  try {
    await desabonner(endpoint);
    return json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/rappels", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}
