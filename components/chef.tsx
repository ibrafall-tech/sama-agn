"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Commande, dateLongue, heureDakar, resumer, texteAPartager } from "@/lib/commande";
import { CLE_STOCKAGE } from "@/components/entree-chef";
import { IconeCroix, IconeImprimer, IconeLien, IconePartager, Logo } from "@/components/icones";

const INTERVALLE = 5_000;
const NOUVEAU_PENDANT = 10_000;
const TITRE = "Sama Agn · Chef";

type Etat = "direct" | "hors-ligne" | "invalide";

const COULEURS = ["#168d97", "#e4574a", "#d98a16", "#1f8a5b", "#6d5bd0", "#c2417a", "#2f7fc1", "#7a8a1d"];
function couleur(nom: string): string {
  let h = 0;
  for (const ch of nom.toLocaleLowerCase("fr")) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return COULEURS[h % COULEURS.length];
}
const initiale = (nom: string) => (Array.from(nom.trim())[0] ?? "?").toLocaleUpperCase("fr");
const compte = (n: number) => (n === 0 ? "Aucune commande" : n === 1 ? "1 commande" : `${n} commandes`);

export function Chef({ cle, dateInitiale, initiales }: { cle: string; dateInitiale: string; initiales: Commande[] | null }) {
  const [date, setDate] = useState(dateInitiale);
  const [commandes, setCommandes] = useState<Commande[]>(initiales ?? []);
  const [etat, setEtat] = useState<Etat>(initiales ? "direct" : "hors-ligne");
  const [nouveaux, setNouveaux] = useState<Set<string>>(() => new Set());
  const [aSupprimer, setASupprimer] = useState<Commande | null>(null);
  const [info, setInfo] = useState("");

  const etag = useRef<string | null>(null);
  const connus = useRef(new Set((initiales ?? []).map((c) => c.id)));
  const enSuppression = useRef(new Set<string>());
  const jourRef = useRef(dateInitiale);
  const nonLus = useRef(0);
  const dialogue = useRef<HTMLDialogElement>(null);
  const minuteurInfo = useRef<ReturnType<typeof setTimeout>>(undefined);

  const montrerInfo = useCallback((texte: string) => {
    setInfo(texte);
    clearTimeout(minuteurInfo.current);
    minuteurInfo.current = setTimeout(() => setInfo(""), 2600);
  }, []);

  // This phone remembers the word: next time, sama-agn.vercel.app/chef opens this screen directly.
  useEffect(() => {
    try {
      localStorage.setItem(CLE_STOCKAGE, cle);
    } catch {}
  }, [cle]);

  const devenirInvalide = useCallback(() => {
    try {
      localStorage.removeItem(CLE_STOCKAGE);
    } catch {}
    setEtat("invalide");
  }, []);

  const charger = useCallback(async () => {
    try {
      const res = await fetch("/api/chef", {
        headers: { "x-chef": encodeURIComponent(cle), ...(etag.current ? { "If-None-Match": etag.current } : {}) },
        cache: "no-store",
        signal: AbortSignal.timeout?.(8_000),
      });
      if (res.status === 401) return devenirInvalide();
      if (res.status === 304) return setEtat("direct");
      if (!res.ok) throw new Error(String(res.status));
      etag.current = res.headers.get("ETag");
      const corps = (await res.json()) as { date: string; commandes: Commande[] };

      const nouveauJour = corps.date !== jourRef.current;
      jourRef.current = corps.date;
      const liste = corps.commandes.filter((c) => !enSuppression.current.has(c.id));
      const arrivees = nouveauJour ? [] : liste.filter((c) => !connus.current.has(c.id)).map((c) => c.id);
      connus.current = new Set(liste.map((c) => c.id));

      setDate(corps.date);
      setCommandes(liste);
      setEtat("direct");

      if (arrivees.length) {
        setNouveaux((s) => new Set([...s, ...arrivees]));
        setTimeout(() => setNouveaux((s) => new Set([...s].filter((id) => !arrivees.includes(id)))), NOUVEAU_PENDANT);
        if (document.hidden) {
          nonLus.current += arrivees.length;
          document.title = `(${nonLus.current}) ${TITRE}`;
        }
      }
    } catch {
      setEtat((e) => (e === "invalide" ? e : "hors-ligne"));
    }
  }, [cle, devenirInvalide]);

  // Every 5 seconds while the page is on screen; at once when it comes back.
  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    let actif = true;
    const boucle = async () => {
      clearTimeout(minuteur);
      if (!document.hidden) await charger();
      if (actif) minuteur = setTimeout(boucle, INTERVALLE);
    };
    const auRetour = () => {
      if (document.hidden) return;
      nonLus.current = 0;
      document.title = TITRE;
      boucle();
    };
    document.title = TITRE;
    if (!initiales) boucle();
    else minuteur = setTimeout(boucle, INTERVALLE);
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("online", auRetour);
    return () => {
      actif = false;
      clearTimeout(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("online", auRetour);
    };
  }, [charger, initiales]);

  function demanderSuppression(c: Commande) {
    setASupprimer(c);
    dialogue.current?.showModal();
  }

  async function confirmerSuppression() {
    const c = aSupprimer;
    dialogue.current?.close();
    if (!c) return;
    // Gone from the screen at once; put back if the server says no.
    enSuppression.current.add(c.id);
    setCommandes((l) => l.filter((x) => x.id !== c.id));
    try {
      const res = await fetch(`/api/chef?id=${encodeURIComponent(c.id)}`, { method: "DELETE", headers: { "x-chef": encodeURIComponent(cle) } });
      if (res.status === 401) devenirInvalide();
      if (!res.ok) throw new Error(String(res.status));
      connus.current.delete(c.id);
      etag.current = null;
      montrerInfo(`Commande de ${c.nom} supprimée`);
    } catch {
      setCommandes((l) => [...l, c].sort((a, b) => a.heure.localeCompare(b.heure) || Number(a.id) - Number(b.id)));
      montrerInfo("Pas de connexion. Réessaie.");
    } finally {
      enSuppression.current.delete(c.id);
    }
  }

  async function copier(texte: string, ok: string) {
    try {
      await navigator.clipboard.writeText(texte);
      montrerInfo(ok);
    } catch {
      montrerInfo("Impossible de copier");
    }
  }

  async function partager() {
    const texte = texteAPartager(date, commandes);
    if (navigator.share) {
      try {
        await navigator.share({ text: texte });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // closed by the chef
      }
    }
    copier(texte, "Commandes copiées");
  }

  const lienCollegues = () => copier(`${window.location.origin}/`, "Lien copié : envoie-le aux collègues");

  const resume = useMemo(() => resumer(commandes), [commandes]);
  const dateTexte = dateLongue(date);
  const vide = commandes.length === 0;

  if (etat === "invalide") {
    return (
      <main className="page centre">
        <Logo />
        <h1 className="h-moyen">Le mot du chef a changé</h1>
        <p className="discret">Entre le nouveau mot pour revoir les commandes.</p>
        <a className="btn btn-principal" href="/chef">
          Entrer le mot du chef
        </a>
      </main>
    );
  }

  return (
    <main className="page chef">
      <header className="topbar no-print">
        <Logo />
        <span className={`direct ${etat}`} role="status">
          <i aria-hidden="true" />
          {etat === "direct" ? "En direct" : "Hors ligne…"}
        </span>
      </header>

      <section className="chef-tete">
        <p className="chef-date">{dateTexte}</p>
        <h1 className="chef-total">
          <span className="chef-nombre num">{commandes.length}</span>
          <span>{commandes.length > 1 ? "commandes" : "commande"}</span>
        </h1>
        <p className="print-only">Sama Agn · {compte(commandes.length)} · {dateTexte}</p>
      </section>

      <div className="actions no-print">
        <button type="button" className="btn btn-clair" onClick={() => window.print()} disabled={vide}>
          <IconeImprimer />
          Imprimer
        </button>
        <button type="button" className="btn btn-clair" onClick={partager} disabled={vide}>
          <IconePartager />
          Partager
        </button>
      </div>

      {vide ? (
        <div className="vide">
          <div className="vide-assiette" aria-hidden="true">
            <i />
          </div>
          <p className="vide-titre">Pas encore de commande</p>
          <p className="discret">Elles arrivent ici toutes seules.</p>
          <button type="button" className="btn btn-lien no-print" onClick={lienCollegues}>
            <IconeLien size={20} />
            Copier le lien des collègues
          </button>
        </div>
      ) : (
        <ol className="liste">
          {commandes.map((c, i) => (
            <li key={c.id} className={`ligne ${nouveaux.has(c.id) ? "nouvelle" : ""}`}>
              <span className="avatar" style={{ background: couleur(c.nom) }} aria-hidden="true">
                {initiale(c.nom)}
              </span>
              <span className="print-only num print-rang">{i + 1}.</span>
              <div className="ligne-corps">
                <p className="ligne-tete">
                  <b className="ligne-nom">{c.nom}</b>
                  <time className="ligne-heure num" dateTime={c.heure}>
                    {heureDakar(c.heure)}
                  </time>
                  {nouveaux.has(c.id) && <span className="badge no-print">Nouveau</span>}
                </p>
                <p className="ligne-commande">{c.commande}</p>
              </div>
              <button type="button" className="suppr no-print" onClick={() => demanderSuppression(c)} aria-label={`Supprimer la commande de ${c.nom}`}>
                <IconeCroix size={20} />
              </button>
            </li>
          ))}
        </ol>
      )}

      {commandes.length > 1 && resume.length > 0 && (
        <section className="resume" aria-labelledby="resume-titre">
          <h2 id="resume-titre" className="resume-titre">
            À commander
          </h2>
          <ul>
            {resume.map((r) => (
              <li key={r.texte}>
                <span className="resume-qte num">{r.quantite}</span>
                <span>{r.texte}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!vide && (
        <footer className="pied no-print">
          <button type="button" className="btn btn-lien" onClick={lienCollegues}>
            <IconeLien size={20} />
            Lien des collègues
          </button>
        </footer>
      )}

      <dialog ref={dialogue} className="dialogue" onClose={() => setASupprimer(null)} onClick={(e) => e.target === e.currentTarget && dialogue.current?.close()}>
        <p className="dialogue-titre">Supprimer la commande de {aSupprimer?.nom}&nbsp;?</p>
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
    </main>
  );
}
