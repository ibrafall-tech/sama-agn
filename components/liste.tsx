"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Commande, dateLongue, heureDakar, resumer, texteAPartager } from "@/lib/commande";
import { finirImpression, preparerImpression } from "@/components/impression";
import { AssietteScene, IconeCroix, IconeImprimer, IconePartager } from "@/components/icones";
import { initiales } from "@/components/initiales";

const INTERVALLE = 5_000;
const NOUVEAU_PENDANT = 10_000;
const CLE_MIENNES = "sama-agn:miennes";

export type Etat = "chargement" | "direct" | "hors-ligne";

/** The orders this phone sent: id → secret that allows removing them. */
export function lireMiennes(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_MIENNES) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export function ecrireMiennes(m: Record<string, string>) {
  try {
    // Only the last 30 are kept: older days are long gone.
    const garde = Object.entries(m).slice(-30);
    localStorage.setItem(CLE_MIENNES, JSON.stringify(Object.fromEntries(garde)));
  } catch {}
}

const trier = (l: Commande[]) => [...l].sort((a, b) => a.heure.localeCompare(b.heure) || Number(a.id) - Number(b.id));

/** Today's orders, kept up to date every 5 seconds while the page is on screen. */
export function useJour() {
  const [date, setDate] = useState("");
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [etat, setEtat] = useState<Etat>("chargement");
  const [nouveaux, setNouveaux] = useState<Set<string>>(() => new Set());

  const etag = useRef<string | null>(null);
  const connus = useRef<Set<string> | null>(null);
  const jourRef = useRef("");
  const enSuppression = useRef(new Set<string>());

  const charger = useCallback(async () => {
    try {
      const res = await fetch("/api/commandes", {
        headers: etag.current ? { "If-None-Match": etag.current } : {},
        cache: "no-store",
        signal: AbortSignal.timeout?.(8_000),
      });
      if (res.status === 304) return setEtat("direct");
      if (!res.ok) throw new Error(String(res.status));
      etag.current = res.headers.get("ETag");
      const corps = (await res.json()) as { date: string; commandes: Commande[] };

      const liste = corps.commandes.filter((c) => !enSuppression.current.has(c.id));
      const premierChargement = connus.current === null || corps.date !== jourRef.current;
      const arrivees = premierChargement ? [] : liste.filter((c) => !connus.current!.has(c.id)).map((c) => c.id);
      connus.current = new Set(liste.map((c) => c.id));
      jourRef.current = corps.date;

      setDate(corps.date);
      setCommandes(liste);
      setEtat("direct");
      if (arrivees.length) {
        setNouveaux((s) => new Set([...s, ...arrivees]));
        setTimeout(() => setNouveaux((s) => new Set([...s].filter((id) => !arrivees.includes(id)))), NOUVEAU_PENDANT);
      }
    } catch {
      setEtat("hors-ligne");
    }
  }, []);

  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    let actif = true;
    const boucle = async () => {
      clearTimeout(minuteur);
      if (!document.hidden) await charger();
      if (actif) minuteur = setTimeout(boucle, INTERVALLE);
    };
    const auRetour = () => {
      if (!document.hidden) boucle();
    };
    boucle();
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("online", auRetour);
    return () => {
      actif = false;
      clearTimeout(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("online", auRetour);
    };
  }, [charger]);

  /** One's own order, shown at once without waiting for the next refresh. */
  const ajouterLocale = useCallback((c: Commande, jour: string) => {
    connus.current?.add(c.id);
    etag.current = null;
    if (jour !== jourRef.current) return void charger();
    setCommandes((l) => (l.some((x) => x.id === c.id) ? l : trier([...l, c])));
    // It lights up in the list too, like any new arrival (without the "Nouveau" badge: it's yours).
    setNouveaux((s) => new Set([...s, c.id]));
    setTimeout(() => setNouveaux((s) => new Set([...s].filter((id) => id !== c.id))), NOUVEAU_PENDANT);
  }, [charger]);

  const retirer = useCallback((id: string) => {
    enSuppression.current.add(id);
    setCommandes((l) => l.filter((x) => x.id !== id));
  }, []);

  const finSuppression = useCallback((c: Commande, ok: boolean) => {
    enSuppression.current.delete(c.id);
    etag.current = null;
    if (ok) connus.current?.delete(c.id);
    else setCommandes((l) => trier([...l, c]));
  }, []);

  return { date, commandes, etat, nouveaux, ajouterLocale, retirer, finSuppression };
}

const plats = (n: number) => (n === 1 ? "1 plat" : `${n} plats`);
const compte = (n: number) => (n === 0 ? "aucune commande" : n === 1 ? "1 commande" : `${n} commandes`);

type Props = ReturnType<typeof useJour> & { miennes: Record<string, string>; onOubli: (id: string) => void };

/** The list everybody sees: who ordered what, the total to ask the restaurant, print and share. */
export function Liste({ date, commandes, etat, nouveaux, retirer, finSuppression, miennes, onOubli }: Props) {
  const [aSupprimer, setASupprimer] = useState<Commande | null>(null);
  const [info, setInfo] = useState("");
  const dialogue = useRef<HTMLDialogElement>(null);

  // Whether from the button or Ctrl+P: always one sheet.
  useEffect(() => {
    window.addEventListener("beforeprint", preparerImpression);
    window.addEventListener("afterprint", finirImpression);
    return () => {
      window.removeEventListener("beforeprint", preparerImpression);
      window.removeEventListener("afterprint", finirImpression);
    };
  }, []);
  const minuteurInfo = useRef<ReturnType<typeof setTimeout>>(undefined);

  const montrerInfo = useCallback((texte: string) => {
    setInfo(texte);
    clearTimeout(minuteurInfo.current);
    minuteurInfo.current = setTimeout(() => setInfo(""), 2600);
  }, []);

  async function confirmerSuppression() {
    const c = aSupprimer;
    dialogue.current?.close();
    if (!c) return;
    const jeton = miennes[c.id];
    if (!jeton) return;
    retirer(c.id);
    try {
      const res = await fetch(`/api/commandes?id=${encodeURIComponent(c.id)}`, { method: "DELETE", headers: { "x-jeton": jeton } });
      if (res.status === 403) {
        finSuppression(c, false);
        onOubli(c.id);
        return montrerInfo("Tu ne peux supprimer que ta commande");
      }
      if (!res.ok) throw new Error(String(res.status));
      finSuppression(c, true);
      onOubli(c.id);
      montrerInfo("Commande supprimée");
    } catch {
      finSuppression(c, false);
      montrerInfo("Pas de connexion. Réessaie.");
    }
  }

  async function partager() {
    const texte = texteAPartager(date, commandes);
    if (navigator.share) {
      try {
        await navigator.share({ text: texte });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(texte);
      montrerInfo("Liste copiée");
    } catch {
      montrerInfo("Impossible de copier");
    }
  }

  const resume = useMemo(() => resumer(commandes), [commandes]);
  const totalPlats = resume.reduce((t, r) => t + r.quantite, 0);
  const n = commandes.length;
  // Never loaded (no network since the page opened): say so, don't pretend nobody ordered.
  const chargement = etat === "chargement" || (etat === "hors-ligne" && !date);

  return (
    <section className="jour" aria-labelledby="jour-titre">
      <div className="jour-tete">
        <h2 id="jour-titre" className="jour-titre">
          Commandes du jour
          {!chargement && n > 0 && <span className="pastille num">{n}</span>}
        </h2>
        {!chargement && (
          <span className={`direct ${etat} no-print`} role="status" title={etat === "direct" ? "Mise à jour toute seule" : "Pas de connexion"}>
            <i aria-hidden="true" />
            <span>{etat === "direct" ? "En direct" : "Hors ligne"}</span>
          </span>
        )}
      </div>
      <p className="print-only print-titre">
        Sama Agn · {date ? dateLongue(date) : ""} · {compte(n)}
      </p>

      {etat === "hors-ligne" && !date ? (
        <div className="etat-carte" role="status">
          <AssietteScene etat="attente" className="etat-assiette" />
          <div>
            <p className="etat-titre">Pas de connexion</p>
            <p className="discret">La liste revient toute seule.</p>
          </div>
        </div>
      ) : chargement ? (
        <div className="liste" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ligne squelette">
              <span className="sq-rond" />
              <span className="sq-lignes">
                <span className="sq-barre" style={{ width: `${[46, 58, 38][i]}%` }} />
                <span className="sq-barre sq-fine" style={{ width: `${[62, 44, 54][i]}%` }} />
              </span>
            </div>
          ))}
        </div>
      ) : n === 0 ? (
        <div className="vide">
          <AssietteScene etat="vide" className="vide-assiette" />
          <p className="vide-titre">Personne pour l&apos;instant</p>
          <p className="discret">Sois le premier&nbsp;!</p>
        </div>
      ) : (
        <ol className="liste">
          {commandes.map((c, i) => {
            const mienne = Boolean(miennes[c.id]);
            return (
              <li key={c.id} className={`ligne ${nouveaux.has(c.id) ? "nouvelle" : ""} ${mienne ? "mienne" : ""}`}>
                <span className="initiales" aria-hidden="true">
                  {initiales(c.nom)}
                </span>
                <span className="print-only num print-rang">{i + 1}.</span>
                <div className="ligne-corps">
                  <p className="ligne-tete">
                    <b className="ligne-nom">
                      {c.nom}
                      {mienne && <span className="badge badge-toi no-print">Toi</span>}
                      {!mienne && nouveaux.has(c.id) && <span className="badge badge-nouveau no-print">Nouveau</span>}
                    </b>
                    <time className="ligne-heure num" dateTime={c.heure}>
                      {heureDakar(c.heure)}
                    </time>
                  </p>
                  <p className="ligne-commande">{c.commande}</p>
                </div>
                {mienne && (
                  <button
                    type="button"
                    className="suppr no-print"
                    onClick={() => {
                      setASupprimer(c);
                      dialogue.current?.showModal();
                    }}
                    aria-label="Supprimer ma commande"
                  >
                    <IconeCroix size={20} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {n > 0 && resume.length > 0 && (
        <section className="resume" aria-labelledby="resume-titre">
          <h3 id="resume-titre" className="resume-titre">
            À commander
            <span className="resume-total num">{plats(totalPlats)}</span>
          </h3>
          <ul>
            {resume.map((r) => (
              <li key={r.texte} className={r.quantite > 1 ? "plusieurs" : undefined}>
                <span className="resume-qte num">{r.quantite}</span>
                <span className="resume-plat">{r.texte}</span>
              </li>
            ))}
          </ul>
          <div className="resume-actions no-print">
            <button type="button" className="resume-action" onClick={() => window.print()}>
              <IconeImprimer size={20} />
              Imprimer
            </button>
            <button type="button" className="resume-action" onClick={partager}>
              <IconePartager size={20} />
              Partager
            </button>
          </div>
        </section>
      )}

      <dialog ref={dialogue} className="dialogue" onClose={() => setASupprimer(null)} onClick={(e) => e.target === e.currentTarget && dialogue.current?.close()}>
        <p className="dialogue-titre">Supprimer ta commande&nbsp;?</p>
        {aSupprimer && <p className="dialogue-texte">{aSupprimer.commande}</p>}
        <div className="dialogue-boutons">
          <button type="button" className="btn btn-clair" onClick={() => dialogue.current?.close()} autoFocus>
            Annuler
          </button>
          <button type="button" className="btn btn-danger" onClick={confirmerSuppression}>
            Supprimer
          </button>
        </div>
      </dialog>

      <div className={`info ${info ? "visible" : ""}`} role="status" aria-live="polite">
        {info}
      </div>
    </section>
  );
}
