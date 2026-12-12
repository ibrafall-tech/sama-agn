import { describe, expect, it } from "vitest";
import { lirePlats, lirePortee, periode } from "@/lib/menu";

describe("periode", () => {
  it("jour, semaine (lundi → dimanche), mois", () => {
    expect(periode("jour", "2026-12-16")).toEqual({ du: "2026-12-16", au: "2026-12-16" });
    expect(periode("semaine", "2026-12-16")).toEqual({ du: "2026-12-14", au: "2026-12-20" });
    expect(periode("semaine", "2026-12-14")).toEqual({ du: "2026-12-14", au: "2026-12-20" });
    expect(periode("semaine", "2026-12-20")).toEqual({ du: "2026-12-14", au: "2026-12-20" });
    expect(periode("mois", "2026-02-10")).toEqual({ du: "2026-02-01", au: "2026-02-28" });
    expect(periode("mois", "2026-12-31")).toEqual({ du: "2026-12-01", au: "2026-12-31" });
  });
});

describe("lirePlats", () => {
  it("un plat par ligne, propre, sans doublon", () => {
    expect(lirePlats("  Yassa poulet \n\n- Mafé\nyassa POULET\n• Bissap")).toEqual(["Yassa poulet", "Mafé", "Bissap"]);
    expect(lirePlats(["Thiéboudienne", "  "])).toEqual(["Thiéboudienne"]);
    expect(lirePlats(42)).toEqual([]);
  });
  it("30 plats au plus, 80 caractères chacun", () => {
    expect(lirePlats(Array.from({ length: 40 }, (_, i) => `Plat ${i}`))).toHaveLength(30);
    expect(lirePlats("x".repeat(200))[0]).toHaveLength(80);
  });
});

describe("lirePortee", () => {
  it("accepte seulement jour, semaine, mois", () => {
    expect(lirePortee("semaine")).toBe("semaine");
    expect(lirePortee("annee")).toBeNull();
  });
});
