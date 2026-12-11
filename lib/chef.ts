import { createHash, timingSafeEqual } from "node:crypto";

export const CLE_MIN = 8;

/** The chef's private key, or null when CHEF_CLE is missing or too short. */
export function cleChef(): string | null {
  const cle = process.env.CHEF_CLE?.trim();
  if (!cle || cle.length < CLE_MIN) return null;
  return cle;
}

/** Constant-time check: both sides are hashed first, so even the length leaks nothing. */
export function cleValide(donnee: unknown): boolean {
  const attendue = cleChef();
  if (!attendue || typeof donnee !== "string" || donnee.length > 512) return false;
  const a = createHash("sha256").update(donnee).digest();
  const b = createHash("sha256").update(attendue).digest();
  return timingSafeEqual(a, b);
}
