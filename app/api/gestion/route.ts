import { fail, requireAdmin } from "@/lib/auth";
import { getDayMenu, getExtras, getOrders, isClosed, setClosed } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import type { AdminDayPayload } from "@/lib/types";
import { closeSchema, firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Today's orders, for the organizer. */
export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const today = dateKey();
  const [menu, extras, closed, orders] = await Promise.all([getDayMenu(today), getExtras(), isClosed(today), getOrders(today)]);
  const body: AdminDayPayload = { today, menu, extras, closed, orders };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

/** Close (or reopen) today's orders. */
export async function PATCH(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const parsed = closeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  await setClosed(dateKey(), parsed.data.closed);
  return Response.json({ ok: true });
}
