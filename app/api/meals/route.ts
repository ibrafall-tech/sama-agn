import { fail, requireAdmin } from "@/lib/auth";
import { createMeal, listMeals } from "@/lib/repo";
import { firstError, mealSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  return Response.json({ meals: await listMeals() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const parsed = mealSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, firstError(parsed.error));
  const meal = await createMeal(parsed.data);
  return Response.json({ meal }, { status: 201 });
}
