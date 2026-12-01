import { getSession } from "@/lib/auth";
import { deadline, hourLabel, pastDeadline } from "@/lib/day";
import { countOrders, getDayMenu, getOrder, isClosed } from "@/lib/repo";
import { dateKey } from "@/lib/time";
import type { TodayPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Today's menu, and my own choice. */
export async function GET() {
  const today = dateKey();
  const s = await getSession();
  const [menu, closed, myOrder, count] = await Promise.all([
    getDayMenu(today),
    isClosed(today),
    s ? getOrder(today, s.pid) : Promise.resolve(null),
    countOrders(today),
  ]);
  const late = pastDeadline();
  const body: TodayPayload = {
    today,
    menu,
    deadline: hourLabel(deadline()),
    late,
    closed: closed || late,
    me: s && s.name ? { pid: s.pid, name: s.name, admin: s.admin } : null,
    myOrder,
    count,
  };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
