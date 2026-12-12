import { describe, expect, it } from "vitest";
import { nomUsuel, separerQuantite, suggerer } from "@/lib/plats";

const textes = (s: string, jour?: { texte: string; quantite: number }[]) => suggerer(s, jour).map((x) => x.texte);

describe("suggerer", () => {
  it("« thiep » propose la Thiéboudienne et ses versions", () => {
    const t = textes("thiep");
    expect(t[0]).toBe("Thiéboudienne");
    expect(t).toContain("Thiéboudienne poulet");
    expect(t).toContain("Thiéboudienne poisson");
  });
  it("comprend le wolof et les fautes", () => {
    expect(textes("ceeb")[0]).toBe("Thiéboudienne");
    expect(textes("tiboudienne")).toContain("Thiéboudienne");
    expect(textes("soupou kan")[0]).toBe("Soupou kandja");
    expect(textes("mafe")).toContain("Mafé bœuf");
    expect(textes("gingem")[0]).toBe("Jus de gingembre");
    expect(textes("bouy")[0]).toBe("Jus de bouye");
  });
  it("« yassa p » propose poulet et poisson", () => {
    const t = textes("yassa p");
    expect(t).toContain("Yassa poulet");
    expect(t).toContain("Yassa poisson");
    expect(t).not.toContain("Mafé bœuf");
  });
  it("met en premier ce que les collègues ont pris aujourd'hui", () => {
    const s = suggerer("ya", [{ texte: "Yassa poisson", quantite: 6 }]);
    expect(s[0]).toEqual({ texte: "Yassa poisson", combien: 6 });
  });
  it("propose aussi un plat du jour inconnu du dictionnaire", () => {
    expect(textes("plat", [{ texte: "Plat du chef", quantite: 3 }])[0]).toBe("Plat du chef");
  });
  it("ne propose rien pour moins de 2 lettres, ni ce qui est déjà écrit", () => {
    expect(suggerer("t")).toEqual([]);
    expect(textes("Bissap")).not.toContain("Bissap");
  });
  it("garde la quantité tapée devant", () => {
    expect(separerQuantite("2 thie")).toEqual({ prefixe: "2 ", reste: "thie" });
    expect(separerQuantite("thie")).toEqual({ prefixe: "", reste: "thie" });
    expect(textes("2 thie")[0]).toBe("Thiéboudienne");
  });
});

describe("nomUsuel", () => {
  it("donne le nom habituel seulement quand c'est sûr", () => {
    expect(nomUsuel("thiep")).toBe("Thiéboudienne");
    expect(nomUsuel("ceebu jen")).toBe("Thiéboudienne");
    expect(nomUsuel("Thieb au poulet")).toBe("Thiéboudienne poulet");
    expect(nomUsuel("mafe nak")).toBe("Mafé bœuf");
    expect(nomUsuel("dibi xar")).toBe("Dibi agneau");
    expect(nomUsuel("thieb poulet frites")).toBeNull();
    expect(nomUsuel("plat du chef")).toBeNull();
  });
});

describe("suggerer avec un menu", () => {
  it("le menu du jour passe devant tout", () => {
    const s = suggerer("ya", [{ texte: "Yassa poisson", quantite: 6 }], 5, ["Yassa poulet aux olives"]);
    expect(s[0]).toEqual({ texte: "Yassa poulet aux olives", combien: 0, auMenu: true });
    expect(s[1].texte).toBe("Yassa poisson");
  });
});

describe("suggerer en wolof", () => {
  it("« yasa gui » propose le Yassa poulet (guinar)", () => {
    expect(suggerer("yasa gui")[0].texte).toBe("Yassa poulet");
    expect(suggerer("ceeb jen")[0].texte).toBe("Thiéboudienne poisson");
  });
});
