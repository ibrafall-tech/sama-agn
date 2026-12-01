import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { sheetPdf } from "@/lib/pdf";
import type { DayOrder } from "@/lib/types";

const order = (i: number, name: string, plat: DayOrder["plat"] = "senegalais"): DayOrder => ({
  personId: "p" + i, name, plat, platName: plat === "senegalais" ? "Thiéboudienne au poisson, riz rouge" : "Steak haché, purée maison", updatedAt: "",
});

describe("PDF sheet", () => {
  it("makes a real PDF, even with characters the PDF fonts do not know", async () => {
    const pdf = await sheetPdf("2026-12-01", [order(1, "Ndèye Fatou Ñiang 👩🏾"), order(2, "Mamadou « Doudou » Bâ", "europeen")]);
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  });

  it("continues on a new page for a long list", async () => {
    const many = Array.from({ length: 80 }, (_, i) => order(i, `Collègue numéro ${i + 1}`, i % 2 ? "europeen" : "senegalais"));
    expect((await PDFDocument.load(await sheetPdf("2026-12-01", many))).getPageCount()).toBeGreaterThan(1);
  });

  it("still works with no order", async () => {
    expect((await PDFDocument.load(await sheetPdf("2026-12-01", []))).getPageCount()).toBe(1);
  });
});
