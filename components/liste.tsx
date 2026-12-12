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

/**
 * Today, folded: one line, how many orders. Unfolded: what to ask the restaurant,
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
        {chargement || n === 0 ? (
          <div className="journal-tete">
            <span className={`point ${horsLigne ? "hors-ligne" : ""}`} aria-hidden="true" />
            <span className="journal-compte">
              {chargement ? (horsLigne ? "Pas de connexion" : "Chargement…") : "Personne n'a encore commandé"}
              {horsLigne && !chargement && <span className="journal-etat"> · hors ligne</span>}
            </span>
          </div>
        ) : (
          <button type="button" className="journal-tete" aria-expanded={ouverte} aria-controls="journal-detail" onClick={basculer}>
            <span className={`point ${horsLigne ? "hors-ligne" : ""}`} aria-hidden="true" />
            <span className="journal-compte">
              <b className="num">{n}</b> {n === 1 ? "commande" : "commandes"} aujourd&apos;hui
              {horsLigne && <span className="journal-etat"> · hors ligne</span>}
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
 * The printed sheet, for whoever goes to order: always one A4 page, in colour (still clear in black and white).
 * Top: the day at a glance. 1: what to ask the restaurant, big. 2: at delivery, each dish with who gets it and a box to tick.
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
  const premiere = commandes[0] ? heureDakar(commandes[0].heure) : "";
  const derniere = commandes.length ? heureDakar(commandes[commandes.length - 1].heure) : "";
  const max = groupes[0]?.quantite ?? 0;

  return (
    <div className="fiche print-only" aria-hidden="true">
      <header className="fiche-tete">
        {/* The app's plate, big and cut by the corner, like on the phone. */}
        <svg className="fiche-decor" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="23" fill="#2a96a0" />
          <circle cx="24" cy="24" r="16.25" fill="none" stroke="#45adb5" strokeWidth="1.3" />
          <circle cx="24" cy="24" r="9" fill="#ffb84d" />
        </svg>
        <div className="fiche-marque">
          <svg viewBox="0 0 48 48" width="22" height="22">
            <circle cx="24" cy="24" r="23" fill="#fff" />
            <circle cx="24" cy="24" r="16.25" fill="none" stroke="#cdeaec" strokeWidth="2.5" />
            <circle cx="24" cy="24" r="9" fill="#ffb84d" />
          </svg>
          Sama Agn · le déjeuner du bureau
        </div>
        <p className="fiche-date">{date ? dateLongue(date) : ""}</p>
        <div className="fiche-chiffres">
          <span>
            <b className="num">{commandes.length}</b> {commandes.length === 1 ? "commande" : "commandes"}
          </span>
          <span>
            <b className="num">{total}</b> {total === 1 ? "plat" : "plats"}
          </span>
          {premiere && (
            <span className="fiche-heures num">
              {premiere === derniere ? `à ${premiere}` : `de ${premiere} à ${derniere}`}
            </span>
          )}
        </div>
      </header>

      <section className="fiche-bloc">
        <h2 className="fiche-h">
          <span className="fiche-etape">1</span>
          Au restaurant
          <span className="fiche-h-aide">ce qu&apos;il faut demander</span>
        </h2>
        <ul className="fiche-commande">
          {groupes.map((g) => (
            <li key={g.texte} className={g.quantite === max && max > 1 ? "fort" : undefined}>
              <b className="num">{g.quantite}</b>
              <span>{g.texte}</span>
            </li>
          ))}
        </ul>
        <p className="fiche-total">
          Total <b className="num">{total}</b> {total === 1 ? "plat" : "plats"}
        </p>
      </section>

      <section className="fiche-bloc">
        <h2 className="fiche-h">
          <span className="fiche-etape">2</span>
          À la livraison
          <span className="fiche-h-aide">coche chaque nom quand le plat est remis</span>
        </h2>
        <div className="fiche-remise">
          {groupes.map((g) => (
            <div key={g.texte} className="fiche-plat">
              <p className="fiche-plat-tete">
                <span>{g.texte}</span>
                <b className="num">{g.quantite}</b>
              </p>
              <ul>
                {g.personnes.map((p) => (
                  <li key={p.nom}>
                    <span className="case" />
                    <span className="fiche-nom">{p.nom}</span>
                    {p.quantite > 1 && <b className="num">× {p.quantite}</b>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="fiche-pied">
        <span>Imprimé à {imprimeA}</span>
        <span>sama-agn.vercel.app</span>
      </footer>
    </div>
  );
}
