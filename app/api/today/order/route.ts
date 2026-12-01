import { fail, getSession } from "@/lib/auth";
import { deadline, hourLabel, pastDeadline } from "@/lib/day";
import { deleteOrder, getDayMenu, isClosed, saveOrder } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import { firstError, orderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function context() {
  const s = await getSession();
  if (!s?.name) return { error: fail(401, "Indiquez d'abord votre prénom et votre nom.") } as const;
  const today = dateKey();
  if (!(await getDayMenu(today))) return { error: fail(404, "Pas de repas aujourd'hui.") } as const;
  if (pastDeadline()) return { error: fail(409, `Il est plus de ${hourLabel(deadline())} : les commandes sont fermées. Voyez directement avec l'organisateur.`) } as const;
  if (await isClosed(today)) return { error: fail(409, "Les commandes sont fermées pour aujourd'hui. Voyez directement avec l'organisateur.") } as const;
  return { s, today } as const;
}

/** Save my choice for today. */
export async function PUT(req: Request) {
  const ctx = await context();
  if ("error" in ctx) return ctx.error;
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const order = await saveOrder({
    date: ctx.today,
    personId: ctx.s.pid,
    name: ctx.s.name,
    plat: parsed.data.plat,
    createdBy: ctx.s.pid,
  });
  if ("error" in order) return fail(400, order.error);
  return Response.json({ order });
}

/** Remove my choice for today. */
export async function DELETE() {
  const ctx = await context();
  if ("error" in ctx) return ctx.error;
  await deleteOrder(ctx.today, ctx.s.pid);
  return Response.json({ ok: true });
}
