import { requireAdmin } from "@/lib/auth";
import { history } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Dishes from earlier meals and the latest menu, to fill a new menu fast. */
export async function GET(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const exclude = new URL(req.url).searchParams.get("exclude");
  const valid = exclude && /^[0-9a-f-]{36}$/i.test(exclude) ? exclude : undefined;
  return Response.json(await history(valid), { headers: { "Cache-Control": "no-store" } });
}
