import { fail, requireAdmin } from "@/lib/auth";
import { getMeal, newMealCode } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** New 4-digit code, if the old one was shared too widely. People already in keep their access. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await getMeal(id))) return fail(404, "Repas introuvable.");
  return Response.json({ code: await newMealCode(id) });
}
