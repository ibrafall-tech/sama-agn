import { timingSafeEqual } from "node:crypto";

/** The chef's page lives at /chef/<CHEF_CLE>: a private address, nothing to type. */
export function isChef(cle: unknown): boolean {
  const expected = process.env.CHEF_CLE ?? "";
  if (expected.length < 8 || typeof cle !== "string") return false;
  const a = Buffer.from(cle);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
