import { cookies } from "next/headers";
import { COOKIE, SESSION_DAYS, newExpiry, safeEqual, sessionSecret, signSession, verifySession, type Session } from "./session";

export function adminCode(): string {
  const c = process.env.ADMIN_CODE;
  if (c) return c;
  if (process.env.NODE_ENV === "production") throw new Error("ADMIN_CODE manquant");
  return "chef";
}

export function isAdminCode(code: string): boolean {
  return safeEqual(code.trim(), adminCode());
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(COOKIE)?.value, sessionSecret());
}

export async function writeSession(s: Omit<Session, "exp">): Promise<Session> {
  const session: Session = { ...s, exp: newExpiry() };
  const jar = await cookies();
  jar.set(COOKIE, await signSession(session, sessionSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
  return session;
}

/** The current session, or a fresh anonymous one (not yet written). */
export async function sessionOrBlank(): Promise<Session> {
  return (await getSession()) ?? { pid: crypto.randomUUID(), name: "", admin: false, meals: [], exp: 0 };
}

export function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function requireAdmin(): Promise<Session | Response> {
  const s = await getSession();
  if (!s?.admin) return fail(401, "Espace réservé à l'organisateur.");
  return s;
}

/** Slows down code guessing without blocking the event loop. */
export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
