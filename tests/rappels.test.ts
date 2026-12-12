import { describe, expect, it } from "vitest";
import { lireAbonnement } from "@/lib/rappels";

const cles = { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" };

describe("lireAbonnement", () => {
  it("accepte un vrai abonnement", () => {
    const a = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: cles };
    expect(lireAbonnement(a)).toEqual(a);
  });
  it("refuse une adresse qui n'est pas https", () => {
    expect(lireAbonnement({ endpoint: "http://exemple.com/x", keys: cles })).toBeNull();
    expect(lireAbonnement({ endpoint: "javascript:alert(1)", keys: cles })).toBeNull();
  });
  it("refuse des clés absentes ou bizarres", () => {
    expect(lireAbonnement({ endpoint: "https://exemple.com/x" })).toBeNull();
    expect(lireAbonnement({ endpoint: "https://exemple.com/x", keys: { p256dh: "<script>", auth: cles.auth } })).toBeNull();
    expect(lireAbonnement(null)).toBeNull();
  });
});
