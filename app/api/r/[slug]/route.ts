import { fail, getSession } from "@/lib/auth";
import { countOrders, getDishes, getMealBySlug, getOrder, publicMeal } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import type { GuestPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

/** What a colleague sees when opening the meal link. The menu stays hidden until the code is entered. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meal = await getMealBySlug(slug);
  if (!meal) return fail(404, "Ce lien ne correspond à aucun repas. Demandez le bon lien à l'organisateur.");
  const s = await getSession();
  const unlocked = !!s && (s.admin || s.meals.includes(meal.id));
  const [dishes, myOrder, count] = await Promise.all([
    unlocked ? getDishes(meal.id) : Promise.resolve([]),
    unlocked && s ? getOrder(meal.id, s.pid) : Promise.resolve(null),
    countOrders(meal.id),
  ]);
  const body: GuestPayload = {
    meal: publicMeal(meal),
    today: dateKey(),
    me: s && s.name ? { pid: s.pid, name: s.name, admin: s.admin } : null,
    unlocked,
    dishes,
    myOrder,
    count,
  };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
