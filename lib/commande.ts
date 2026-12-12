/** Pure helpers shared by the server and the screens: no database, no browser API. */
import { nomUsuel } from "@/lib/plats";

export const NOM_MAX = 60;
export const COMMANDE_MAX = 500;
export const FUSEAU = "Africa/Dakar";

export const ERREURS = {
  nomVide: "Écris ton nom.",
  nomLong: "Ton nom est trop long.",
  commandeVide: "Écris ta commande.",
  commandeLongue: "Ta commande est trop longue.",
} as const;

export type Commande = {
  id: string;
  nom: string;
  commande: string;
  /** ISO 8601, UTC. */
  heure: string;
};

export type Validation =
  | { ok: true; nom: string; commande: string }
  | { ok: false; champ: "nom" | "commande"; erreur: string };

// Control characters (keeps \n, which is handled separately) and zero-width marks.
const INVISIBLES = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‍⁠﻿]/g;

function texte(v: unknown): string {
  return typeof v === "string" ? v.normalize("NFC") : "";
}

/** One line, single spaces, no spaces at the ends. */
export function nettoyerNom(v: unknown): string {
  return texte(v)
    .replace(/\s+/g, " ")
    .replace(INVISIBLES, "")
    .trim();
}

/** Line breaks kept (at most one empty line in a row), spaces tidied on every line. */
export function nettoyerCommande(v: unknown): string {
  return texte(v)
    .replace(/\r\n?/g, "\n")
    .replace(INVISIBLES, "")
    .split("\n")
    .map((ligne) => ligne.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function valider(entree: unknown): Validation {
  const e = (entree && typeof entree === "object" ? entree : {}) as Record<string, unknown>;
  const nom = nettoyerNom(e.nom);
  const commande = nettoyerCommande(e.commande);
  if (!nom) return { ok: false, champ: "nom", erreur: ERREURS.nomVide };
  if (nom.length > NOM_MAX) return { ok: false, champ: "nom", erreur: ERREURS.nomLong };
  if (!commande) return { ok: false, champ: "commande", erreur: ERREURS.commandeVide };
  if (commande.length > COMMANDE_MAX) return { ok: false, champ: "commande", erreur: ERREURS.commandeLongue };
  return { ok: true, nom, commande };
}

/** The day in Dakar, as YYYY-MM-DD. */
export function jourDakar(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
}

/** "11:42", Dakar time. */
export function heureDakar(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** "Jeudi 11 décembre", from YYYY-MM-DD. */
export function dateLongue(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  const s = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type LigneResume = { texte: string; quantite: number };

const QTE_AVANT = /^(\d{1,2})\s*(?:x|×|\*)?\s+(.+)$/i; // "2 thieb", "2x thieb", "2 × thieb"
const QTE_APRES = /^(.+?)\s*(?:x|×|\*)\s*(\d{1,2})$/i; // "thieb x2", "thieb × 2"

function cle(s: string): string {
  return s
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** One line of an order, read: how many, and which dish (its usual name when we recognise it). */
export function lireLigne(brut: string): { texte: string; quantite: number; cle: string } | null {
  let ligne = brut.replace(/^[-•·*]\s*/, "").trim();
  if (!ligne) return null;
  let quantite = 1;
  const avant = QTE_AVANT.exec(ligne);
  const apres = avant ? null : QTE_APRES.exec(ligne);
  if (avant) {
    quantite = Number(avant[1]);
    ligne = avant[2].trim();
  } else if (apres) {
    quantite = Number(apres[2]);
    ligne = apres[1].trim();
  }
  if (quantite < 1) return null;
  ligne = nomUsuel(ligne) ?? ligne;
  const k = cle(ligne);
  if (!k) return null;
  return { texte: ligne.charAt(0).toLocaleUpperCase("fr") + ligne.slice(1), quantite, cle: k };
}

export type PlatDuJour = LigneResume & { personnes: { nom: string; quantite: number }[] };

/** Each dish with who ordered it: what the restaurant must bring, and who gets what at delivery.
 *  Same dish however it is written ("thiep poulet" = "Thiéboudienne poulet"), the most ordered first. */
export function parPlat(commandes: Pick<Commande, "nom" | "commande">[]): PlatDuJour[] {
  const total = new Map<string, PlatDuJour>();
  for (const c of commandes) {
    for (const brut of c.commande.split("\n")) {
      const l = lireLigne(brut);
      if (!l) continue;
      const p = total.get(l.cle) ?? { texte: l.texte, quantite: 0, personnes: [] };
      p.quantite += l.quantite;
      const deja = p.personnes.find((x) => x.nom === c.nom);
      if (deja) deja.quantite += l.quantite;
      else p.personnes.push({ nom: c.nom, quantite: l.quantite });
      total.set(l.cle, p);
    }
  }
  return [...total.values()].sort((a, b) => b.quantite - a.quantite || a.texte.localeCompare(b.texte, "fr"));
}

/** What to ask the restaurant: identical lines added up, the most ordered first.
 *  "2 thieb" or "thieb x2" count for two; case, accents, punctuation and spelling ("thiep", "ceeb") are ignored. */
export function resumer(commandes: Pick<Commande, "commande">[]): LigneResume[] {
  return parPlat(commandes.map((c) => ({ nom: "", commande: c.commande }))).map(({ texte, quantite }) => ({ texte, quantite }));
}

/** Plain text for WhatsApp / SMS / copy. */
export function texteAPartager(jour: string, commandes: Commande[]): string {
  const lignes = [`Commandes du ${dateLongue(jour).toLocaleLowerCase("fr")} (${commandes.length})`, ""];
  const resume = resumer(commandes);
  if (resume.length) {
    lignes.push("À commander :", ...resume.map((r) => `${r.quantite} × ${r.texte}`), "");
  }
  lignes.push("Par personne :");
  for (const c of commandes) lignes.push(`• ${c.nom} (${heureDakar(c.heure)}) : ${c.commande.replace(/\n+/g, ", ")}`);
  return lignes.join("\n");
}

/** The same key for the same dish however it is written (used to tick the menu's dishes already in the field). */
export function cleLigneCommande(ligne: string): string {
  return lireLigne(ligne)?.cle ?? "";
}
