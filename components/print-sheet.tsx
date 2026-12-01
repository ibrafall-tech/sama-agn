"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { summarize } from "@/lib/day";
import { longDate } from "@/lib/time";
import { PLAT_LABEL, type AdminDayPayload } from "@/lib/types";
import { api } from "./api";
import { IconBack, IconPrint } from "./icons";
import { ErrorCard, LoadingList } from "./parts";

const PDF_URL = "/api/gestion/feuille";

/**
 * The day's sheet. "Imprimer" opens the print window; on phones where the
 * installed app cannot print a page (iPhone, some Android), the same sheet
 * opens as a PDF, which every phone can print.
 */
export function PrintSheet() {
  const [data, setData] = useState<AdminDayPayload | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<AdminDayPayload>("/api/gestion").then(setData).catch((e) => setErr((e as Error).message));
  }, []);

  function openPdf() {
    window.location.href = PDF_URL;
  }

  function print() {
    setBusy(true);
    let opened = false;
    const seen = () => { opened = true; };
    window.addEventListener("beforeprint", seen, { once: true });
    try { window.print(); } catch {}
    // window.print() returns at once when the phone has no print window for apps: fall back to the PDF.
    setTimeout(() => {
      window.removeEventListener("beforeprint", seen);
      setBusy(false);
      if (!opened) openPdf();
    }, 1200);
  }

  if (!data) return <main className="page">{err ? <ErrorCard message={err} /> : <LoadingList />}</main>;
  const { plats, people } = summarize(data.orders);

  return (
    <main className="paper-page">
      <div className="paper-tools no-print">
        <Link className="back" href="/gestion"><IconBack /> Retour</Link>
      </div>

      <article className="paper">
        <h1 className="cap">{longDate(data.today)}</h1>

        <h2>Pour le restaurant</h2>
        {plats.length ? (
          <table>
            <tbody>
              {plats.map((p) => (
                <tr key={p.plat}><td className="q">{p.qty}</td><td><b>{p.name}</b> <span>({p.label.toLowerCase()})</span></td></tr>
              ))}
              <tr className="total"><td className="q">{people.length}</td><td>au total</td></tr>
            </tbody>
          </table>
        ) : <p>Aucune commande pour l&apos;instant.</p>}

        {people.length > 0 && (
          <>
            <h2>Par personne</h2>
            <table className="people">
              <tbody>
                {people.map((o) => (
                  <tr key={o.personId}><td className="box">☐</td><td><b>{o.name}</b></td><td>{o.platName} <span>({PLAT_LABEL[o.plat].toLowerCase()})</span></td></tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </article>

      {people.length > 0 && (
        <div className="dock no-print">
          <div className="dock-inner stack" style={{ gap: 6 }}>
            <button className="btn btn-primary btn-lg btn-block" type="button" onClick={print} disabled={busy}>
              <IconPrint /> {busy ? "Ouverture…" : "Imprimer"}
            </button>
            <a className="link-btn" style={{ textAlign: "center" }} href={PDF_URL}>Ouvrir la feuille en PDF</a>
          </div>
        </div>
      )}
    </main>
  );
}
