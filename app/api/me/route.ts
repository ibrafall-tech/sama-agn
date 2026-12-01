import { fail, getSession, sessionOrBlank, writeSession } from "@/lib/auth";
import { myMeals, renamePerson } from "@/lib/repo";
import { firstError, identitySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Who am I, and the meals I opened on this phone. */
export async function GET() {
  const s = await getSession();
  if (!s) return Response.json({ me: null, meals: [] }, { headers: { "Cache-Control": "no-store" } });
  const meals = await myMeals(s.meals, s.pid);
  return Response.json({ me: { pid: s.pid, name: s.name, admin: s.admin }, meals }, { headers: { "Cache-Control": "no-store" } });
}

/** First visit: just a first and last name. Also used to correct it. */
export async function POST(req: Request) {
  const parsed = identitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const current = await sessionOrBlank();
  const s = await writeSession({ pid: current.pid, name: parsed.data.name, admin: current.admin, meals: current.meals });
  if (current.name && current.name !== s.name) await renamePerson(s.pid, s.name);
  return Response.json({ me: { pid: s.pid, name: s.name, admin: s.admin } });
}
