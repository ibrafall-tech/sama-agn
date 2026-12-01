import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { summarize } from "./day";
import { longDate } from "./time";
import { PLAT_LABEL, type DayOrder } from "./types";

const A4 = { w: 595.28, h: 841.89 };
const M = 48; // margin
const INK = rgb(0.1, 0.1, 0.1);
const GREY = rgb(0.42, 0.42, 0.42);
const LINE = rgb(0.82, 0.82, 0.82);

/** The standard PDF fonts only know Western characters: keep accents, drop the rest. */
function safe(font: PDFFont, text: string): string {
  let out = "";
  for (const ch of text) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      const plain = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
      try { font.encodeText(plain); out += plain; } catch { out += "?"; }
    }
  }
  return out;
}

/** Split a text into lines that fit the width. */
function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= width || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

/** The day's sheet: what to order from the restaurant, then who gets what, with a box to tick. */
export async function sheetPdf(date: string, orders: DayOrder[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Feuille du ${date}`);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const { plats, people } = summarize(orders);

  let page: PDFPage = doc.addPage([A4.w, A4.h]);
  let y = A4.h - M;
  const ensure = (need: number) => {
    if (y - need >= M) return;
    page = doc.addPage([A4.w, A4.h]);
    y = A4.h - M;
  };
  const text = (s: string, x: number, size: number, font = regular, color = INK) =>
    page.drawText(safe(font, s), { x, y, size, font, color });
  const rule = () => page.drawLine({ start: { x: M, y: y + 6 }, end: { x: A4.w - M, y: y + 6 }, thickness: 0.6, color: LINE });

  const day = longDate(date);
  text(day.charAt(0).toUpperCase() + day.slice(1), M, 22, bold);
  y -= 16;
  text(`${people.length} personne${people.length > 1 ? "s" : ""}`, M, 11, regular, GREY);
  y -= 34;

  text("POUR LE RESTAURANT", M, 11, bold, GREY);
  y -= 24;
  if (!plats.length) {
    text("Aucune commande.", M, 13);
    y -= 22;
  }
  for (const p of plats) {
    ensure(30);
    text(String(p.qty), M, 20, bold);
    const lines = wrap(bold, safe(bold, p.name), 14, A4.w - 2 * M - 50);
    lines.forEach((l, i) => {
      if (i) y -= 18;
      page.drawText(l, { x: M + 50, y: y + 2, size: 14, font: bold, color: INK });
    });
    y -= 16;
    text(p.label, M + 50, 10, regular, GREY);
    y -= 26;
  }

  if (people.length) {
    y -= 10;
    ensure(60);
    text("PAR PERSONNE", M, 11, bold, GREY);
    y -= 26;
    const nameW = 190;
    const dishX = M + 26 + nameW;
    for (const o of people) {
      const nameLines = wrap(bold, safe(bold, o.name), 12, nameW - 10);
      const dishLines = wrap(regular, safe(regular, `${o.platName} (${PLAT_LABEL[o.plat].toLowerCase()})`), 12, A4.w - M - dishX);
      const rows = Math.max(nameLines.length, dishLines.length);
      ensure(rows * 16 + 14);
      page.drawRectangle({ x: M, y: y - 2, width: 12, height: 12, borderWidth: 1, borderColor: INK });
      for (let i = 0; i < rows; i++) {
        if (nameLines[i]) page.drawText(nameLines[i], { x: M + 26, y: y - i * 16, size: 12, font: bold, color: INK });
        if (dishLines[i]) page.drawText(dishLines[i], { x: dishX, y: y - i * 16, size: 12, font: regular, color: INK });
      }
      y -= (rows - 1) * 16 + 12;
      rule();
      y -= 14;
    }
  }

  return doc.save();
}
