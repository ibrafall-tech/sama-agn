import { fail, requireAdmin } from "@/lib/auth";
import { tidyName } from "@/lib/day";
import { getExtras, getWeek, saveWeek } from "@/lib/repo";
import type { WeekPayload } from "@/lib/types";
import { firstError, weekSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** The menu of the week (the same every week). */
export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const [days, extras] = await Promise.all([getWeek(), getExtras()]);
  const body: WeekPayload = { days, extras };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const parsed = weekSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const days = parsed.data.days.map((d) => ({ weekday: d.weekday, senegalais: tidyName(d.senegalais), europeen: tidyName(d.europeen) }));
  const seen = new Set<string>();
  const extras = parsed.data.extras
    .map((e) => ({ id: e.id, name: tidyName(e.name) }))
    .filter((e) => e.name && !seen.has(e.name.toLowerCase()) && seen.add(e.name.toLowerCase()));
  await saveWeek(days, extras);
  return Response.json({ ok: true });
}
