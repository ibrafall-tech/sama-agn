import { createHash } from "node:crypto";
import { jourDakar, valider } from "@/lib/commande";
import { ajouter, duJour, supprimer } from "@/lib/repo";

export const dynamic = "force-dynamic";

const TAILLE_MAX = 8_000; // bytes: a name and 500 characters fit many times over

const json = (corps: unknown, status = 200) =>
  Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

/** Today's orders, for everyone. Answers 304 when nothing changed since the last look (ETag). */
export async function GET(req: Request) {
  try {
    const date = jourDakar();
    const corps = JSON.stringify({ date, commandes: await duJour(date) });
    const etag = `"${createHash("sha1").update(corps).digest("base64url")}"`;
    const entetes = { "Cache-Control": "no-store", ETag: etag };
    if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: entetes });
    return new Response(corps, { headers: { ...entetes, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("GET /api/commandes", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}

/** Someone sends an order: { nom, commande }. */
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

/** Removes one's own order: /api/commandes?id=123, with the secret in the x-jeton header. */
export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const jeton = req.headers.get("x-jeton") ?? "";
  if (!/^\d{1,18}$/.test(id) || !/^[\w-]{10,64}$/.test(jeton)) return json({ erreur: "Commande inconnue." }, 400);
  try {
    const ok = await supprimer(id, jeton);
    return ok ? json({ ok, id }) : json({ erreur: "Tu ne peux supprimer que ta commande." }, 403);
  } catch (e) {
    console.error("DELETE /api/commandes", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}
