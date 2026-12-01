import { fail, pause, sessionOrBlank, writeSession } from "@/lib/auth";
import { getMealBySlug, recentFailures, recordFailure } from "@/lib/repo";
import { rememberMeal, safeEqual } from "@/lib/session";
import { firstError, unlockSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Above this many wrong codes in 15 minutes, the meal stops accepting codes for a while. */
const MAX_FAILURES = 20;

/** Check the 4-digit code once; this phone then remembers the meal. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = unlockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const meal = await getMealBySlug(slug);
  if (!meal) return fail(404, "Ce repas n'existe plus.");

  if ((await recentFailures(meal.id)) >= MAX_FAILURES) {
    return fail(429, "Trop d'essais. Attendez un quart d'heure ou demandez le code à l'organisateur.");
  }
  if (!safeEqual(parsed.data.code, meal.code)) {
    await recordFailure(meal.id);
    await pause(600);
    return fail(401, "Ce n'est pas le bon code. Vérifiez le message de l'organisateur.");
  }
  const s = await sessionOrBlank();
  await writeSession({ pid: s.pid, name: s.name, admin: s.admin, meals: rememberMeal(s.meals, meal.id) });
  return Response.json({ ok: true });
}
