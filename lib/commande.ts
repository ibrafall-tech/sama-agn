export const NOM_MAX = 60;
export const COMMANDE_MAX = 500;

export type Commande = { id: string; nom: string; commande: string; heure: string };

/** Collapses spaces and trims. Line breaks are kept in the order text. */
export function tidy(raw: unknown, max: number, multiline = false): string {
  if (typeof raw !== "string") return "";
  const lines = raw.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[\t ]+/g, " ").trim());
  const text = multiline ? lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() : lines.join(" ").replace(/ +/g, " ").trim();
  return text.slice(0, max);
}

/** Checks what a phone sends. Returns the clean values or a short message for the person. */
export function check(body: unknown): { nom: string; commande: string } | { error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const nom = tidy(b.nom, NOM_MAX);
  const commande = tidy(b.commande, COMMANDE_MAX, true);
  if (!nom) return { error: "Écris ton nom." };
  if (!commande) return { error: "Écris ta commande." };
  return { nom, commande };
}
