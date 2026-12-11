import { createHash } from "node:crypto";
import { cleValide } from "@/lib/chef";
import { jourDakar } from "@/lib/commande";
import { duJour, supprimer } from "@/lib/repo";

export const dynamic = "force-dynamic";

const ENTETES = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

const json = (corps: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(corps, { status, headers: { ...ENTETES, ...extra } });

// A wrong word costs half a second: guessing it by trying many words becomes very slow.
/** The header is URI-encoded by the screens, so a word with accents travels safely. */
function cleRecue(req: Request): string | null {
  const v = req.headers.get("x-chef");
  if (v === null) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

const refuse = async () => {
  await new Promise((r) => setTimeout(r, 500));
  return json({ erreur: "Ce n'est pas le bon mot." }, 401);
};

/** The day's orders. Answers 304 when nothing changed since the last poll (ETag). */
export async function GET(req: Request) {
  if (!cleValide(cleRecue(req))) return refuse();
  try {
    const date = jourDakar();
    const commandes = await duJour(date);
    const corps = JSON.stringify({ date, commandes });
    const etag = `"${createHash("sha1").update(corps).digest("base64url")}"`;
    if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ...ENTETES, ETag: etag } });
    return new Response(corps, { headers: { ...ENTETES, ETag: etag, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("GET /api/chef", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}

/** Removes one order: /api/chef?id=123 */
export async function DELETE(req: Request) {
  if (!cleValide(cleRecue(req))) return refuse();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,18}$/.test(id)) return json({ erreur: "Commande inconnue." }, 400);
  try {
    const ok = await supprimer(id);
    return json({ ok, id });
  } catch (e) {
    console.error("DELETE /api/chef", e);
    return json({ erreur: "Ça n'a pas marché." }, 500);
  }
}
