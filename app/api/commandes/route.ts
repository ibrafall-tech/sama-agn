import { jourDakar, valider } from "@/lib/commande";
import { ajouter } from "@/lib/repo";

export const dynamic = "force-dynamic";

const TAILLE_MAX = 8_000; // bytes: a name and 500 characters fit many times over

const json = (corps: unknown, status = 200) =>
  Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

/** A colleague sends an order: { nom, commande }. */
export async function POST(req: Request) {
  const brut = await req.text().catch(() => "");
  if (brut.length > TAILLE_MAX) return json({ erreur: "Ta commande est trop longue." }, 413);

  let corps: unknown;
  try {
    corps = JSON.parse(brut);
  } catch {
    return json({ erreur: "Requête invalide." }, 400);
  }

  const v = valider(corps);
  if (!v.ok) return json({ erreur: v.erreur, champ: v.champ }, 422);

  try {
    const c = await ajouter(jourDakar(), v.nom, v.commande);
    return json(c, c.doublon ? 200 : 201);
  } catch (e) {
    console.error("POST /api/commandes", e);
    return json({ erreur: "Ça n'a pas marché. Réessaie." }, 500);
  }
}
