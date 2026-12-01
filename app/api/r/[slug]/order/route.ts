import { fail, getSession } from "@/lib/auth";
import { deleteOrder, getMealBySlug, upsertOrder } from "@/lib/repo";
import { firstError, orderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function context(slug: string) {
  const s = await getSession();
  if (!s?.name) return { error: fail(401, "Indiquez d'abord votre prénom et votre nom.") } as const;
  const meal = await getMealBySlug(slug);
  if (!meal) return { error: fail(404, "Ce repas n'existe plus.") } as const;
  if (!s.admin && !s.meals.includes(meal.id)) return { error: fail(403, "Entrez d'abord le code du repas.") } as const;
  if (meal.closed) return { error: fail(409, "Les commandes sont fermées. Voyez directement avec l'organisateur.") } as const;
  return { s, meal } as const;
}

/** Save my choice (or remove it when empty). */
export async function PUT(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await context(slug);
  if ("error" in ctx) return ctx.error;
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const order = await upsertOrder({
    mealId: ctx.meal.id,
    personId: ctx.s.pid,
    name: ctx.s.name,
    note: parsed.data.note,
    items: parsed.data.items,
    createdBy: ctx.s.pid,
  });
  return Response.json({ order });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await context(slug);
  if ("error" in ctx) return ctx.error;
  await deleteOrder(ctx.meal.id, ctx.s.pid);
  return Response.json({ ok: true });
}
