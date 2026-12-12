import { jourDakar } from "@/lib/commande";
import { enregistrerMenu, lirePlats, lirePortee, menuDe } from "@/lib/menu";

export const dynamic = "force-dynamic";

const json = (corps: unknown, status = 200) => Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

/** The menu of exactly today / this week / this month, to edit it: /api/menu?portee=semaine */
export async function GET(req: Request) {
  const portee = lirePortee(new URL(req.url).searchParams.get("portee"));
  if (!portee) return json({ erreur: "Requête invalide." }, 400);
  try {
    return json({ menu: await menuDe(portee, jourDakar()) });
  } catch (e) {
    console.error("GET /api/menu", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}

/** Sets a menu: { portee, lieu, plats }. No dish = no menu for that period. */
export async function PUT(req: Request) {
  const brut = await req.text().catch(() => "");
  if (brut.length > 6_000) return json({ erreur: "Le menu est trop long." }, 413);
  let corps: Record<string, unknown>;
  try {
    corps = JSON.parse(brut);
  } catch {
    return json({ erreur: "Requête invalide." }, 400);
  }
  const portee = lirePortee(corps?.portee);
  if (!portee) return json({ erreur: "Requête invalide." }, 400);
  try {
    await enregistrerMenu(portee, jourDakar(), typeof corps.lieu === "string" ? corps.lieu : "", lirePlats(corps.plats));
    return json({ ok: true });
  } catch (e) {
    console.error("PUT /api/menu", e);
    return json({ erreur: "Ça n'a pas marché. Réessaie." }, 500);
  }
}
