import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, sessionSecret, verifySession } from "./lib/session";

/** Only the organizer area needs a check here; colleagues never sign in. */
export async function middleware(req: NextRequest) {
  const session = await verifySession(req.cookies.get(COOKIE)?.value, sessionSecret());
  if (session?.admin) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/organisateur";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/gestion/:path*"],
};
