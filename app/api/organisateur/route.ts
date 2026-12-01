import { fail, isAdminCode, pause, sessionOrBlank, writeSession } from "@/lib/auth";
import { adminLoginSchema, firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** The organizer enters their code once on their phone. */
export async function POST(req: Request) {
  const parsed = adminLoginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  if (!isAdminCode(parsed.data.code)) {
    await pause(800);
    return fail(401, "Ce n'est pas le code organisateur.");
  }
  const s = await sessionOrBlank();
  await writeSession({ pid: s.pid, name: s.name, admin: true, meals: s.meals });
  return Response.json({ ok: true });
}

/** Leave organizer mode on this phone (keeps the name and meals). */
export async function DELETE() {
  const s = await sessionOrBlank();
  await writeSession({ pid: s.pid, name: s.name, admin: false, meals: s.meals });
  return Response.json({ ok: true });
}
