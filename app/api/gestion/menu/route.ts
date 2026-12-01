import { fail, requireAdmin } from "@/lib/auth";
import { tidyName } from "@/lib/day";
import { getWeek, saveWeek } from "@/lib/repo";
import type { WeekPayload } from "@/lib/types";
import { firstError, weekSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** The menu of the week (the same every week). */
export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const body: WeekPayload = { days: await getWeek() };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const parsed = weekSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  await saveWeek(parsed.data.days.map((d) => ({ weekday: d.weekday, senegalais: tidyName(d.senegalais), europeen: tidyName(d.europeen) })));
  return Response.json({ ok: true });
}
