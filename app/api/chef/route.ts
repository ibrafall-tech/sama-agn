import { NextResponse } from "next/server";
import { isChef } from "@/lib/chef";
import { deleteCommande, listCommandes } from "@/lib/repo";
import { dateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

const denied = () => NextResponse.json({ error: "Adresse incorrecte." }, { status: 404 });

/** Today's orders, for the chef only. */
export async function GET(req: Request) {
  if (!isChef(req.headers.get("x-chef"))) return denied();
  const date = dateKey();
  return NextResponse.json({ date, commandes: await listCommandes(date) }, { headers: { "Cache-Control": "no-store" } });
}

/** Removes an order sent by mistake. */
export async function DELETE(req: Request) {
  if (!isChef(req.headers.get("x-chef"))) return denied();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  await deleteCommande(id);
  return NextResponse.json({ ok: true });
}
