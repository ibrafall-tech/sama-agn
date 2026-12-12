"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Commande, dateLongue, heureDakar, parPlat, resumer, texteAPartager } from "@/lib/commande";
import type { Menu } from "@/lib/menu";
import { finirImpression, preparerImpression } from "@/components/impression";
import { IconeImprimer, IconePartager } from "@/components/icones";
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
  const [menu, setMenu] = useState<Menu | null>(null);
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
      const corps = (await res.json()) as { date: string; commandes: Commande[]; menu?: Menu | null };

      const liste = corps.commandes.filter((c) => !enSuppression.current.has(c.id));
      const premierChargement = connus.current === null || corps.date !== jourRef.current;
      const arrivees = premierChargement ? [] : liste.filter((c) => !connus.current!.has(c.id)).map((c) => c.id);
      connus.current = new Set(liste.map((c) => c.id));
      jourRef.current = corps.date;

      setDate(corps.date);
      setCommandes(liste);
      setMenu(corps.menu ?? null);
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

  /** One's own order changed: shown at once. */
  const remplacerLocale = useCallback((c: Commande) => {
    etag.current = null;
    setCommandes((l) => l.map((x) => (x.id === c.id ? { ...x, commande: c.commande } : x)));
  }, []);

  /** Something changed elsewhere (the menu): ask again now. */
  const rafraichir = useCallback(() => {
    etag.current = null;
    return charger();
  }, [charger]);

  return { date, commandes, menu, etat, nouveaux, ajouterLocale, remplacerLocale, retirer, finSuppression, rafraichir };
}

const plats = (n: number) => (n === 1 ? "1 plat" : `${n} plats`);
const compte = (n: number) => (n === 0 ? "aucune commande" : n === 1 ? "1 commande" : `${n} commandes`);
const CLE_OUVERTE = "sama-agn:liste-ouverte";

type Props = ReturnType<typeof useJour> & { miennes: Record<string, string>; montrerInfo: (t: string) => void };

/** The last orders, one after the other, in a single line: the day is alive without showing everything. */
function Defile({ commandes }: { commandes: Commande[] }) {
  const recentes = useMemo(() => [...commandes].reverse().slice(0, 6), [commandes]);
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    if (recentes.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % recentes.length), 3200);
    return () => clearInterval(t);
  }, [recentes]);
  const c = recentes[i];
  if (!c) return null;
  return (
    <span className="defile" aria-hidden="true">
      <span key={c.id} className="defile-ligne">
        <b>{c.nom.split(" ")[0]}</b> · {c.commande.replace(/\n+/g, ", ")}
      </span>
    </span>
  );
}

/**
 * Today, folded: how many orders and the last ones passing by. Unfolded: what to ask the restaurant,
 * who ordered what, print and share. Folded by default on a phone: nobody needs everyone's lunch.
 */
export function Liste({ date, commandes, etat, nouveaux, miennes, montrerInfo }: Props) {
  const [ouverte, setOuverte] = useState(false);

  // Whether from the button or Ctrl+P: always one sheet.
  useEffect(() => {
    window.addEventListener("beforeprint", preparerImpression);
    window.addEventListener("afterprint", finirImpression);
    return () => {
      window.removeEventListener("beforeprint", preparerImpression);
      window.removeEventListener("afterprint", finirImpression);
    };
  }, []);

  // Remembered on this phone; open by default only on a computer, where there is room.
  useEffect(() => {
    try {
      const v = localStorage.getItem(CLE_OUVERTE);
      setOuverte(v === null ? matchMedia("(min-width: 1024px)").matches : v === "1");
    } catch {}
  }, []);
  function basculer() {
    setOuverte((o) => {
      try {
        localStorage.setItem(CLE_OUVERTE, o ? "0" : "1");
      } catch {}
      return !o;
    });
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
  const chargement = etat === "chargement" || (etat === "hors-ligne" && !date);
  const horsLigne = etat === "hors-ligne";

  return (
    <section className="jour" aria-label="Les commandes du jour">
      <div className={`journal no-print${ouverte && n > 0 ? " ouvert" : ""}`}>
        {chargement ? (
          <div className="journal-tete" aria-busy="true">
            <span className={`point ${horsLigne ? "hors-ligne" : ""}`} aria-hidden="true" />
            <span className="journal-mots">
              <span className="journal-compte">{horsLigne ? "Pas de connexion" : "Chargement…"}</span>
              {horsLigne && <span className="defile">La liste revient toute seule.</span>}
            </span>
          </div>
        ) : n === 0 ? (
          <div className="journal-tete">
            <span className={`point ${horsLigne ? "hors-ligne" : ""}`} aria-hidden="true" />
            <span className="journal-mots">
              <span className="journal-compte">Personne pour l&apos;instant</span>
              <span className="defile">{horsLigne ? "Hors ligne" : "Sois le premier\u00a0!"}</span>
            </span>
          </div>
        ) : (
          <button type="button" className="journal-tete" aria-expanded={ouverte} aria-controls="journal-detail" onClick={basculer}>
            <span className={`point ${horsLigne ? "hors-ligne" : ""}`} aria-hidden="true" />
            <span className="journal-mots">
              <span className="journal-compte">
                <b className="num">{n}</b> {n === 1 ? "commande" : "commandes"}
                {horsLigne && <span className="journal-etat"> · hors ligne</span>}
              </span>
              {!ouverte && <Defile commandes={commandes} />}
            </span>
            <span className="journal-voir">
              {ouverte ? "Masquer" : "Voir"}
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        )}

        {ouverte && n > 0 && (
          <div id="journal-detail" className="journal-detail">
            <h3 className="detail-titre">
              À commander
              <span className="resume-total num">{plats(totalPlats)}</span>
            </h3>
            <ul className="resume-liste">
              {resume.map((r) => (
                <li key={r.texte} className={r.quantite > 1 ? "plusieurs" : undefined}>
                  <span className="resume-qte num">{r.quantite}</span>
                  <span className="resume-plat">{r.texte}</span>
                </li>
              ))}
            </ul>

            <h3 className="detail-titre">Par personne</h3>
            <ol className="personnes">
              {commandes.map((c) => (
                <li key={c.id} className={`${nouveaux.has(c.id) ? "nouvelle" : ""} ${miennes[c.id] ? "mienne" : ""}`}>
                  <span className="initiales" aria-hidden="true">
                    {initiales(c.nom)}
                  </span>
                  <span className="personne-corps">
                    <span className="personne-tete">
                      <b>
                        {c.nom}
                        {miennes[c.id] && <span className="badge badge-toi">Toi</span>}
                      </b>
                      <time className="personne-heure num" dateTime={c.heure}>
                        {heureDakar(c.heure)}
                      </time>
                    </span>
                    <span className="personne-commande">{c.commande}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="resume-actions">
              <button type="button" className="resume-action" onClick={() => window.print()}>
                <IconeImprimer size={20} />
                Imprimer
              </button>
              <button type="button" className="resume-action" onClick={partager}>
                <IconePartager size={20} />
                Partager
              </button>
            </div>
          </div>
        )}
      </div>

      {n > 0 && <Fiche date={date} commandes={commandes} />}
    </section>
  );
}

/**
 * The printed sheet, made for the two moments of the day:
 * calling the restaurant (how many of each dish, big), then handing out (each dish, who gets it, a box to tick).
 */
function Fiche({ date, commandes }: { date: string; commandes: Commande[] }) {
  const groupes = useMemo(() => parPlat(commandes), [commandes]);
  const total = groupes.reduce((t, g) => t + g.quantite, 0);
  const [imprimeA, setImprimeA] = useState("");
  useEffect(() => {
    const maj = () => setImprimeA(heureDakar(new Date()));
    maj();
    window.addEventListener("beforeprint", maj);
    return () => window.removeEventListener("beforeprint", maj);
  }, []);
  return (
    <div className="fiche print-only" aria-hidden="true">
      <header className="fiche-tete">
        <svg className="fiche-logo" viewBox="0 0 48 48" width="30" height="30">
          <circle cx="24" cy="24" r="22" fill="none" stroke="#000" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="15" fill="none" stroke="#000" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="8" fill="#000" />
        </svg>
        <div>
          <p className="fiche-titre">Sama Agn · {date ? dateLongue(date) : ""}</p>
          <p className="fiche-sous">
            {compte(commandes.length)} · {plats(total)} · imprimé à {imprimeA}
          </p>
        </div>
      </header>

      <section className="fiche-bloc">
        <h2 className="fiche-h">1. Au restaurant</h2>
        <ul className="fiche-commande">
          {groupes.map((g) => (
            <li key={g.texte}>
              <b className="num">{g.quantite}</b>
              <span>{g.texte}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="fiche-bloc">
        <h2 className="fiche-h">2. À la livraison · coche quand c&apos;est remis</h2>
        <div className="fiche-remise">
          {groupes.map((g) => (
            <div key={g.texte} className="fiche-plat">
              <p className="fiche-plat-nom">
                {g.texte} <span className="num">× {g.quantite}</span>
              </p>
              <ul>
                {g.personnes.map((p) => (
                  <li key={p.nom}>
                    <span className="case" />
                    {p.nom}
                    {p.quantite > 1 && <b className="num"> × {p.quantite}</b>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
