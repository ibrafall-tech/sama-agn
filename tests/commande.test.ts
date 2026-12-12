import { describe, expect, it } from "vitest";
import {
  COMMANDE_MAX,
  ERREURS,
  NOM_MAX,
  dateLongue,
  heureDakar,
  jourDakar,
  nettoyerCommande,
  nettoyerNom,
  parPlat,
  resumer,
  texteAPartager,
  valider,
} from "@/lib/commande";

describe("valider", () => {
  it("accepte un nom et une commande", () => {
    expect(valider({ nom: "Awa Diop", commande: "Thieb poulet" })).toEqual({ ok: true, nom: "Awa Diop", commande: "Thieb poulet" });
  });

  it("refuse un nom vide", () => {
    expect(valider({ nom: "", commande: "Yassa" })).toEqual({ ok: false, champ: "nom", erreur: ERREURS.nomVide });
  });

  it("refuse un nom fait seulement d'espaces", () => {
    expect(valider({ nom: "   \n\t ", commande: "Yassa" })).toMatchObject({ ok: false, champ: "nom", erreur: "Écris ton nom." });
  });

  it("refuse une commande vide", () => {
    expect(valider({ nom: "Awa", commande: "" })).toEqual({ ok: false, champ: "commande", erreur: ERREURS.commandeVide });
  });

  it("refuse une commande faite seulement d'espaces et de retours à la ligne", () => {
    expect(valider({ nom: "Awa", commande: " \n \n  " })).toMatchObject({ ok: false, champ: "commande", erreur: "Écris ta commande." });
  });

  it("vérifie le nom avant la commande", () => {
    expect(valider({ nom: "", commande: "" })).toMatchObject({ champ: "nom" });
  });

  it(`accepte un nom de ${NOM_MAX} caractères, refuse au-delà`, () => {
    expect(valider({ nom: "a".repeat(NOM_MAX), commande: "x" }).ok).toBe(true);
    expect(valider({ nom: "a".repeat(NOM_MAX + 1), commande: "x" })).toEqual({ ok: false, champ: "nom", erreur: ERREURS.nomLong });
  });

  it(`accepte une commande de ${COMMANDE_MAX} caractères, refuse au-delà`, () => {
    expect(valider({ nom: "Awa", commande: "a".repeat(COMMANDE_MAX) }).ok).toBe(true);
    expect(valider({ nom: "Awa", commande: "a".repeat(COMMANDE_MAX + 1) })).toEqual({ ok: false, champ: "commande", erreur: ERREURS.commandeLongue });
  });

  it("compte la longueur après nettoyage", () => {
    expect(valider({ nom: `  ${"a".repeat(NOM_MAX)}   `, commande: `\n\n${"b".repeat(COMMANDE_MAX)}   \n` }).ok).toBe(true);
  });

  it("ne plante pas sur des données bizarres", () => {
    for (const entree of [null, undefined, 42, "texte", [], { nom: 12, commande: {} }]) {
      expect(valider(entree)).toMatchObject({ ok: false, champ: "nom" });
    }
  });
});

describe("nettoyerNom", () => {
  it("enlève les espaces en trop", () => {
    expect(nettoyerNom("   Awa    Diop  ")).toBe("Awa Diop");
  });

  it("met tout sur une seule ligne", () => {
    expect(nettoyerNom("Awa\nDiop\r\n\tNdiaye")).toBe("Awa Diop Ndiaye");
  });

  it("enlève les caractères invisibles", () => {
    expect(nettoyerNom("A​wa\u0000")).toBe("Awa");
  });

  it("garde les accents (forme normalisée)", () => {
    expect(nettoyerNom("Amélie")).toBe("Amélie");
  });
});

describe("nettoyerCommande", () => {
  it("garde les retours à la ligne", () => {
    expect(nettoyerCommande("Thieb poulet\nBissap")).toBe("Thieb poulet\nBissap");
  });

  it("enlève les espaces en trop sur chaque ligne", () => {
    expect(nettoyerCommande("  Thieb    poulet  \n   Bissap   ")).toBe("Thieb poulet\nBissap");
  });

  it("garde au plus une ligne vide d'affilée et rien aux bouts", () => {
    expect(nettoyerCommande("\n\nThieb\n\n\n\n\nBissap\n\n")).toBe("Thieb\n\nBissap");
  });

  it("accepte les fins de ligne Windows", () => {
    expect(nettoyerCommande("Thieb\r\nBissap\rCafé")).toBe("Thieb\nBissap\nCafé");
  });
});

describe("dates et heures (Dakar)", () => {
  it("donne le jour à Dakar", () => {
    expect(jourDakar(new Date("2026-12-11T23:59:00Z"))).toBe("2026-12-11");
    expect(jourDakar(new Date("2026-12-12T00:01:00Z"))).toBe("2026-12-12");
  });

  it("donne l'heure à Dakar", () => {
    expect(heureDakar("2026-12-11T11:42:30Z")).toBe("11:42");
  });

  it("écrit la date en toutes lettres", () => {
    expect(dateLongue("2026-12-11")).toBe("Vendredi 11 décembre");
  });
});

describe("resumer", () => {
  it("additionne les lignes identiques, sans tenir compte des majuscules ni des accents", () => {
    const r = resumer([{ commande: "Thieb poulet" }, { commande: "thieb  POULET" }, { commande: "Yassa\nCafé" }, { commande: "cafe" }]);
    expect(r).toEqual([
      { texte: "Café", quantite: 2 },
      { texte: "Thiéboudienne poulet", quantite: 2 },
      { texte: "Yassa", quantite: 1 },
    ]);
  });

  it("comprend les quantités : « 2 thieb », « 2x thieb », « thieb x3 »", () => {
    const r = resumer([{ commande: "2 Thieb" }, { commande: "2x thieb" }, { commande: "Thieb x3" }, { commande: "- 7up" }]);
    expect(r).toEqual([
      { texte: "Thiéboudienne", quantite: 7 },
      { texte: "7up", quantite: 1 },
    ]);
  });

  it("prépare un texte à partager", () => {
    const t = texteAPartager("2026-12-11", [
      { id: "1", nom: "Awa", commande: "Thieb\nBissap", heure: "2026-12-11T11:00:00Z" },
      { id: "2", nom: "Moussa", commande: "Thieb", heure: "2026-12-11T11:05:00Z" },
    ]);
    expect(t).toContain("Commandes du vendredi 11 décembre (2)");
    expect(t).toContain("2 × Thiéboudienne");
    expect(t).toContain("• Awa (11:00) : Thieb, Bissap");
  });

  it("reconnaît le même plat écrit de mille façons", () => {
    const r = resumer([
      { commande: "thiep poulet" },
      { commande: "Ceebu jën guinar" },
      { commande: "Thiéboudienne au poulet" },
      { commande: "tieb poulet" },
      { commande: "yassa guinar\nbissap" },
      { commande: "Yasa poulet" },
      { commande: "Bisap" },
    ]);
    expect(r).toEqual([
      { texte: "Thiéboudienne poulet", quantite: 4 },
      { texte: "Bissap", quantite: 2 },
      { texte: "Yassa poulet", quantite: 2 },
    ]);
  });

  it("laisse tel quel ce qu'il ne reconnaît pas sûrement", () => {
    expect(resumer([{ commande: "Thieb poulet sans piment" }, { commande: "Plat du chef" }])).toEqual([
      { texte: "Plat du chef", quantite: 1 },
      { texte: "Thieb poulet sans piment", quantite: 1 },
    ]);
  });
});

describe("parPlat", () => {
  it("dit qui a pris chaque plat, pour la distribution", () => {
    const p = parPlat([
      { nom: "Awa", commande: "Thiep poulet\nBissap" },
      { nom: "Moussa", commande: "2 thieb poulet" },
      { nom: "Fatou", commande: "bissap" },
    ]);
    expect(p[0]).toEqual({ texte: "Thiéboudienne poulet", quantite: 3, personnes: [{ nom: "Awa", quantite: 1 }, { nom: "Moussa", quantite: 2 }] });
    expect(p[1]).toEqual({ texte: "Bissap", quantite: 2, personnes: [{ nom: "Awa", quantite: 1 }, { nom: "Fatou", quantite: 1 }] });
  });
});
