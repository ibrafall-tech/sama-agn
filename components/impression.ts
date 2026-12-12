/**
 * Printing always fits on one A4 sheet, whatever the number of orders.
 * Just before printing, the page takes its print layout (class "impression" on <html>),
 * we measure it and pick the column count and the scale that leave the text as big as possible
 * (a little bigger than normal on a short day, so the sheet stays well filled).
 */
const MM = 96 / 25.4;
const LARGEUR = 186 * MM; // A4 210 mm minus the 12 mm margins (app/globals.css, @page)
const HAUTEUR = 273 * MM * 0.97; // 297 mm minus margins, with a little room for the printer's rounding
// A short day may grow a little so the sheet is well filled and easy to read; a long one shrinks to fit.
const ECHELLE_MAX = 1.25;

/** Lays the sheet out with these settings and returns the height it really takes once scaled. */
function mesurer(feuille: HTMLElement, colonnes: number, echelle: number) {
  feuille.style.setProperty("--feuille-colonnes", String(colonnes));
  feuille.style.setProperty("--feuille-largeur", `${LARGEUR / echelle}px`);
  feuille.style.setProperty("--feuille-echelle", String(echelle));
  // Measured at the real scale: small text rounds its lines up. Browsers that report the box before zoom get scaled here.
  const brut = feuille.scrollHeight;
  const vu = feuille.getBoundingClientRect().height;
  return Math.abs(echelle - 1) > 0.01 && Math.abs(vu - brut) < 2 ? brut * echelle : vu;
}

export function preparerImpression() {
  const feuille = document.querySelector<HTMLElement>(".fiche");
  if (!feuille) return;
  document.documentElement.classList.add("impression");
  let choix = { colonnes: 1, echelle: 0 };
  for (const colonnes of [1, 2, 3, 4]) {
    // Wider text wraps less: shrink, re-measure, until it settles, then make sure it fits.
    let echelle = 1;
    for (let i = 0; i < 6; i++) {
      const suivante = Math.min(ECHELLE_MAX, (echelle * HAUTEUR) / mesurer(feuille, colonnes, echelle));
      if (Math.abs(suivante - echelle) < 0.002) break;
      echelle = suivante;
    }
    while (echelle > 0.15 && mesurer(feuille, colonnes, echelle) > HAUTEUR) echelle *= 0.98;
    // More columns only when it really makes the text bigger.
    if (echelle > choix.echelle * 1.04) choix = { colonnes, echelle };
  }
  mesurer(feuille, choix.colonnes, choix.echelle);
}

export function finirImpression() {
  document.documentElement.classList.remove("impression");
  const feuille = document.querySelector<HTMLElement>(".fiche");
  for (const p of ["--feuille-colonnes", "--feuille-largeur", "--feuille-echelle"]) feuille?.style.removeProperty(p);
}
