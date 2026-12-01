import { fail, requireAdmin } from "@/lib/auth";
import { exportCsv } from "@/lib/menu";
import { getMeal, getOrders } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Spreadsheet of the order (opens in Excel or Google Sheets). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const { id } = await params;
  const meal = /^[0-9a-f-]{36}$/i.test(id) ? await getMeal(id) : null;
  if (!meal) return fail(404, "Repas introuvable.");
  const csv = exportCsv(meal, await getOrders(id));
  const file = `commande-${meal.date}-${meal.title.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "repas"}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}
