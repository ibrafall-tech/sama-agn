import { describe, expect, it } from "vitest";
import { check, tidy } from "@/lib/commande";

describe("check", () => {
  it("accepte un nom et une commande", () => {
    expect(check({ nom: "  Awa   Diop ", commande: " Thiéb\n\n\n\nbissap " })).toEqual({ nom: "Awa Diop", commande: "Thiéb\n\nbissap" });
  });
  it("refuse un nom vide", () => expect(check({ nom: " ", commande: "x" })).toEqual({ error: "Écris ton nom." }));
  it("refuse une commande vide", () => expect(check({ nom: "Awa", commande: "" })).toEqual({ error: "Écris ta commande." }));
  it("refuse n'importe quoi", () => expect(check(null)).toEqual({ error: "Écris ton nom." }));
  it("coupe les textes trop longs", () => expect(tidy("a".repeat(100), 60)).toHaveLength(60));
  it("met le nom sur une ligne", () => expect(tidy("Awa\nDiop", 60)).toBe("Awa Diop"));
});
