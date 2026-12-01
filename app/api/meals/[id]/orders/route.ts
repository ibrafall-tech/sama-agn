import { fail, requireAdmin } from "@/lib/auth";
import { deleteOrder, getMeal, upsertOrder } from "@/lib/repo";
import { adminOrderSchema, firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** The organizer adds or corrects someone's order (even after closing). */
export async function PUT(req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await getMeal(id))) return fail(404, "Repas introuvable.");
  const parsed = adminOrderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const order = await upsertOrder({
    mealId: id,
    personId: parsed.data.personId ?? `ajout-${crypto.randomUUID()}`,
    name: parsed.data.name,
    note: parsed.data.note,
    items: parsed.data.items,
    createdBy: s.pid,
  });
  return Response.json({ order });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  const personId = new URL(req.url).searchParams.get("personId");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !personId) return fail(400, "Commande introuvable.");
  await deleteOrder(id, personId);
  return Response.json({ ok: true });
}
