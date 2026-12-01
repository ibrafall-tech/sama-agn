import { requireAdmin } from "@/lib/auth";
import { sheetPdf } from "@/lib/pdf";
import { getOrders } from "@/lib/repo";
import { dateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Today's sheet as a PDF, ready to print from any phone or computer. */
export async function GET() {
  const s = await requireAdmin();
  if (s instanceof Response) return s;
  const today = dateKey();
  const pdf = await sheetPdf(today, await getOrders(today));
  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="feuille-${today}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
