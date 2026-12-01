import { describe, expect, it } from "vitest";
import { categoryFromWord, detailText, exportCsv, inviteText, parseMenuText, restaurantText, summarize } from "@/lib/menu";
import type { Order } from "@/lib/types";

describe("parseMenuText", () => {
  it("reads the usual WhatsApp formats", () => {
    const dishes = parseMenuText(`Thiéboudienne 2500
Yassa poulet - 2 000 F
Mafé : 2000f
- Dibi agneau 3.500 FCFA
Soupou kandja 2,5k`);
    expect(dishes).toEqual([
      { name: "Thiéboudienne", price: 2500, category: "Plat" },
      { name: "Yassa poulet", price: 2000, category: "Plat" },
      { name: "Mafé", price: 2000, category: "Plat" },
      { name: "Dibi agneau", price: 3500, category: "Plat" },
      { name: "Soupou kandja", price: 2500, category: "Plat" },
    ]);
  });

  it("switches category on section headers", () => {
    const dishes = parseMenuText("PLATS :\nCeebu jën 2500\n\nBoissons :\nBissap 500\nGingembre 500\nDesserts\nThiakry 700");
    expect(dishes.map((d) => [d.name, d.category])).toEqual([
      ["Ceebu jën", "Plat"],
      ["Bissap", "Boisson"],
      ["Gingembre", "Boisson"],
      ["Thiakry", "Dessert"],
    ]);
  });

  it("keeps a dish without price at 0 and skips blank lines and numbering", () => {
    expect(parseMenuText("1. Poulet braisé\n\n2) Frites 1000")).toEqual([
      { name: "Poulet braisé", price: 0, category: "Plat" },
      { name: "Frites", price: 1000, category: "Plat" },
    ]);
  });

  it("ignores the title line of a forwarded message", () => {
    const dishes = parseMenuText("Menu du jeudi – Chez Fatou\nThiébou yapp 2 500 F\nPoulet DG - 3000\n\nBoissons :\nBouye 500");
    expect(dishes.map((d) => [d.name, d.price, d.category])).toEqual([
      ["Thiébou yapp", 2500, "Plat"],
      ["Poulet DG", 3000, "Plat"],
      ["Bouye", 500, "Boisson"],
    ]);
  });

  it("does not take a digit inside the name for the price", () => {
    expect(parseMenuText("Menu 7up 500")).toEqual([{ name: "Menu 7up", price: 500, category: "Plat" }]);
  });
});

describe("categoryFromWord", () => {
  it("maps words with or without accents", () => {
    expect(categoryFromWord("Boissons")).toBe("Boisson");
    expect(categoryFromWord("Plats de résistance")).toBe("Plat");
    expect(categoryFromWord("Garnitures")).toBe("Accompagnement");
    expect(categoryFromWord("Thieb")).toBeNull();
  });
});

const order = (name: string, lines: [string, number, number][], note = ""): Order => ({
  id: name,
  personId: name,
  name,
  note,
  lines: lines.map(([n, price, qty]) => ({ dishId: n, name: n, price, qty })),
  total: lines.reduce((s, [, p, q]) => s + p * q, 0),
  createdBy: name,
  updatedAt: "",
});

describe("summarize", () => {
  const orders = [
    order("Moussa", [["Yassa", 2000, 1], ["Bissap", 500, 2]]),
    order("Awa", [["Yassa", 2000, 2]], "sans piment"),
    order("Binta", [["Mafé", 2500, 1]]),
  ];

  it("groups by dish, biggest first, and counts everything", () => {
    const s = summarize(orders);
    expect(s.dishes.map((d) => [d.name, d.qty])).toEqual([
      ["Yassa", 3],
      ["Bissap", 2],
      ["Mafé", 1],
    ]);
    expect(s.items).toBe(6);
    expect(s.people.map((p) => p.name)).toEqual(["Awa", "Binta", "Moussa"]);
  });

});

const meal = { title: "Repas de vendredi", restaurant: "Chez Ndèye", date: "2026-12-04", deadline: "11:30" };

describe("texts for WhatsApp and Excel (no prices)", () => {
  const orders = [
    order("Moussa Ndiaye", [["Yassa", 0, 1], ["Bissap", 0, 2]]),
    order("Awa Diop", [["Yassa", 0, 2]], "sans piment"),
  ];

  it("invites with the link, the code and the deadline", () => {
    const t = inviteText(meal, "https://sama-agn.app/r/abc23456", "0427");
    expect(t).toContain("Repas de vendredi chez Chez Ndèye, vendredi 4 décembre.");
    expect(t).toContain("https://sama-agn.app/r/abc23456");
    expect(t).toContain("Code : *0427*");
    expect(t).toContain("Avant 11h30.");
  });

  it("sends the restaurant one grouped order with the special requests", () => {
    const t = restaurantText(meal, orders);
    expect(t).toContain("*Commande : 5 plats et boissons*");
    expect(t).toContain("3 × Yassa");
    expect(t).toContain("2 × Bissap");
    expect(t).toContain("• Awa : sans piment");
    expect(t).not.toMatch(/[0-9] F$|F CFA|Total/m);
  });

  it("lists who ordered what, without amounts", () => {
    const t = detailText(meal, orders);
    expect(t).toContain("• Awa Diop : 2 × Yassa (sans piment)");
    expect(t).toContain("2 personnes");
    expect(t).not.toContain(" = ");
  });

  it("exports a spreadsheet Excel opens in French, without prices", () => {
    const csv = exportCsv(meal, [order('Fatou "la chef"', [["Mafé; boeuf", 0, 1]])]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Fatou ""la chef"""');
    expect(csv).toContain('"1 × Mafé; boeuf"');
    expect(csv).toContain("Total;1 plats et boissons;1 personnes");
    expect(csv).not.toContain("F CFA");
    expect(csv.includes(String.fromCharCode(13, 10))).toBe(true);
  });
});

describe("typing dishes one by one", () => {
  it("tidies spaces and capitalizes", async () => {
    const { tidyDishName } = await import("@/lib/menu");
    expect(tidyDishName("  yassa    poulet ")).toBe("Yassa poulet");
    expect(tidyDishName("   ")).toBe("");
  });

  it("guesses the section, without mistakes on look-alike words", async () => {
    const { guessCategory } = await import("@/lib/menu");
    expect(guessCategory("Bissap")).toBe("Boisson");
    expect(guessCategory("Jus de bouye")).toBe("Boisson");
    expect(guessCategory("Thiakry")).toBe("Dessert");
    expect(guessCategory("Gâteau")).toBe("Dessert");
    expect(guessCategory("Salade de fruits")).toBe("Dessert");
    expect(guessCategory("Frites")).toBe("Accompagnement");
    expect(guessCategory("Thiéboudienne")).toBe("Plat");
    expect(guessCategory("Riz au poisson")).toBe("Plat");
    expect(guessCategory("Yassa poulet")).toBe("Plat");
  });
});
