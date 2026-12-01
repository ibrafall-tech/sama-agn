import { fail, getSession } from "@/lib/auth";
import { countOrders, getDishes, getMealBySlug, getOrder, publicMeal } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import type { GuestPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

/** What a colleague sees on a meal: the menu, and their own choice. No code, no password. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meal = await getMealBySlug(slug);
  if (!meal) return fail(404, "Ce lien ne correspond à aucun repas. Demandez le bon lien à l'organisateur.");
  const s = await getSession();
  const [dishes, myOrder, count] = await Promise.all([
    getDishes(meal.id),
    s ? getOrder(meal.id, s.pid) : Promise.resolve(null),
    countOrders(meal.id),
  ]);
  const body: GuestPayload = {
    meal: publicMeal(meal),
    today: dateKey(),
    me: s && s.name ? { pid: s.pid, name: s.name, admin: s.admin } : null,
    dishes,
    myOrder,
    count,
  };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
