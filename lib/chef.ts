import { createHash, timingSafeEqual } from "node:crypto";

export const CLE_MIN = 5;

/** Capitals and spaces at the ends don't matter: a phone keyboard often adds them. */
export const normaliserCle = (s: string) => s.trim().toLocaleLowerCase("fr");

/** The chef's private word, or null when CHEF_CLE is missing or too short. */
export function cleChef(): string | null {
  const cle = normaliserCle(process.env.CHEF_CLE ?? "");
  if (cle.length < CLE_MIN) return null;
  return cle;
}

/** Constant-time check: both sides are hashed first, so even the length leaks nothing. */
export function cleValide(donnee: unknown): boolean {
  const attendue = cleChef();
  if (!attendue || typeof donnee !== "string" || donnee.length > 512) return false;
  const a = createHash("sha256").update(normaliserCle(donnee)).digest();
  const b = createHash("sha256").update(attendue).digest();
  return timingSafeEqual(a, b);
}
