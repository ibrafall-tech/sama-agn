"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { summarize } from "@/lib/day";
import { longDate } from "@/lib/time";
import { PLAT_LABEL, type AdminDayPayload } from "@/lib/types";
import { api } from "./api";
import { IconBack, IconPrint } from "./icons";
import { ErrorCard, LoadingList } from "./parts";

/** A plain sheet of paper: what to order, then who gets what. Opens the print window by itself. */
export function PrintSheet() {
  const [data, setData] = useState<AdminDayPayload | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<AdminDayPayload>("/api/gestion").then(setData).catch((e) => setErr((e as Error).message));
  }, []);

  // Once the sheet is on screen, open the print window (the button stays there if it was closed).
  useEffect(() => {
    if (!data?.orders.length) return;
    const t = setTimeout(() => print(), 400);
    return () => clearTimeout(t);
  }, [data]);

  function print() {
    try { window.print(); } catch {}
  }

  if (!data) return <main className="page">{err ? <ErrorCard message={err} /> : <LoadingList />}</main>;
  const { plats, people } = summarize(data.orders);

  return (
    <main className="paper-page">
      <div className="paper-tools no-print">
        <Link className="back" href="/gestion"><IconBack /> Retour</Link>
        <button className="btn btn-primary" type="button" onClick={print} disabled={!people.length}><IconPrint /> Imprimer</button>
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

      <p className="muted small no-print" style={{ textAlign: "center", margin: "16px 0 0" }}>
        Si la fenêtre d&apos;impression ne s&apos;ouvre pas, ouvrez le menu du navigateur puis « Imprimer » (ou « Partager » puis « Imprimer » sur iPhone).
      </p>
    </main>
  );
}
