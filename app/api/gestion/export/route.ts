import { requireAdmin } from "@/lib/auth";
import { exportCsv } from "@/lib/day";
import { getOrders } from "@/lib/repo";
import { dateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Today's orders as a spreadsheet (opens in Excel or Google Sheets). */
export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const today = dateKey();
  return new Response(exportCsv(today, await getOrders(today)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="commandes-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
