import { fail, requireAdmin } from "@/lib/auth";
import { deleteMeal, getDishes, getMeal, getOrders, setClosed, updateMeal } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import type { AdminMealPayload } from "@/lib/types";
import { firstError, mealPatchSchema, mealSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export async function GET(_req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  const meal = isUuid(id) ? await getMeal(id) : null;
  if (!meal) return fail(404, "Repas introuvable.");
  const [dishes, orders] = await Promise.all([getDishes(id), getOrders(id)]);
  const body: AdminMealPayload = { meal, dishes, orders, today: dateKey() };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  if (!isUuid(id) || !(await getMeal(id))) return fail(404, "Repas introuvable.");
  const parsed = mealSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  await updateMeal(id, parsed.data);
  return Response.json({ ok: true });
}

/** Open or close orders. */
export async function PATCH(req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  if (!isUuid(id) || !(await getMeal(id))) return fail(404, "Repas introuvable.");
  const parsed = mealPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  await setClosed(id, parsed.data.closed);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Repas introuvable.");
  await deleteMeal(id);
  return Response.json({ ok: true });
}
