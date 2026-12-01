import { fail, requireAdmin } from "@/lib/auth";
import { deleteOrder, saveOrder } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import { adminOrderSchema, firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Add or correct someone's order for today (also after closing). */
export async function PUT(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const parsed = adminOrderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const order = await saveOrder({
    date: dateKey(),
    personId: parsed.data.personId ?? `ajout-${crypto.randomUUID()}`,
    name: parsed.data.name,
    plat: parsed.data.plat,
    extraIds: parsed.data.extras,
    note: parsed.data.note,
    createdBy: s.pid,
  });
  if ("error" in order) return fail(400, order.error);
  return Response.json({ order });
}

export async function DELETE(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const personId = new URL(req.url).searchParams.get("personId");
  if (!personId) return fail(400, "Personne manquante.");
  await deleteOrder(dateKey(), personId);
  return Response.json({ ok: true });
}
