import { NextResponse } from "next/server";
import { check } from "@/lib/commande";
import { addCommande } from "@/lib/repo";
import { dateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

/** A colleague sends their name and order. Nothing else. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const res = check(body);
  if ("error" in res) return NextResponse.json(res, { status: 400 });
  try {
    await addCommande(dateKey(), res.nom, res.commande);
  } catch {
    return NextResponse.json({ error: "Envoi impossible pour le moment. Réessaie." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
