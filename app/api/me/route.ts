import { fail, getSession, sessionOrBlank, writeSession } from "@/lib/auth";
import { homeMeals, renamePerson } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import { firstError, identitySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Who am I, the meals open right now, and my recent ones. */
export async function GET() {
  const s = await getSession();
  const meals = await homeMeals(s?.pid ?? "", dateKey());
  return Response.json({ me: s && s.name ? { pid: s.pid, name: s.name, admin: s.admin } : null, meals }, { headers: { "Cache-Control": "no-store" } });
}

/** First visit: just a first and last name. Also used to correct it. */
export async function POST(req: Request) {
  const parsed = identitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const current = await sessionOrBlank();
  const s = await writeSession({ pid: current.pid, name: parsed.data.name, admin: current.admin });
  if (current.name && current.name !== s.name) await renamePerson(s.pid, s.name);
  return Response.json({ me: { pid: s.pid, name: s.name, admin: s.admin } });
}
