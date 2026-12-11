"use client";

import { useEffect, useRef, useState } from "react";
import { COMMANDE_MAX, NOM_MAX, dateLongue, heureDakar, jourDakar, nettoyerCommande, valider } from "@/lib/commande";
import { IconeCoche, IconeEnvoyer, IconeRefaire, Logo } from "@/components/icones";

/** What this phone remembers (never sent anywhere else). */
const K = {
  nom: "sama-agn:nom",
  brouillon: "sama-agn:brouillon",
  derniere: "sama-agn:derniere",
  historique: "sama-agn:historique",
} as const;

type Envoyee = { jour: string; heure: string; nom: string; commande: string };
type Erreur = { champ?: "nom" | "commande"; message: string } | null;

const lire = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null; // private mode, storage full: the app still works
  }
};
const ecrire = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};
function lireJson<T>(k: string, defaut: T): T {
  try {
    return (JSON.parse(lire(k) ?? "null") as T) ?? defaut;
  } catch {
    return defaut;
  }
}

const prenom = (nom: string) => nom.trim().split(" ")[0] ?? "";

export function Accueil() {
  const [pret, setPret] = useState(false);
  const [nom, setNom] = useState("");
  const [commande, setCommande] = useState("");
  const [nomConnu, setNomConnu] = useState("");
  const [historique, setHistorique] = useState<string[]>([]);
  const [derniere, setDerniere] = useState<Envoyee | null>(null);
  const [jour, setJour] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<Erreur>(null);
  const [vue, setVue] = useState<"form" | "ok">("form");

  const champNom = useRef<HTMLInputElement>(null);
  const champCommande = useRef<HTMLTextAreaElement>(null);
  const titreOk = useRef<HTMLHeadingElement>(null);

  // Read what the phone remembers, once, after the first paint.
  useEffect(() => {
    const n = lire(K.nom) ?? "";
    setNom(n);
    setNomConnu(n);
    setCommande(lire(K.brouillon) ?? "");
    setHistorique(lireJson<string[]>(K.historique, []).filter((s) => typeof s === "string").slice(0, 3));
    const aujourdhui = jourDakar();
    setJour(aujourdhui);
    const d = lireJson<Envoyee | null>(K.derniere, null);
    setDerniere(d && d.jour === aujourdhui ? d : null);
    setPret(true);
    // Straight to the right field: the order if the name is already known.
    (n ? champCommande : champNom).current?.focus({ preventScroll: true });
  }, []);

  // The textarea grows with its text: everything stays visible, no inner scroll.
  useEffect(() => {
    const t = champCommande.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [commande, vue]);

  function changerCommande(v: string) {
    setCommande(v);
    ecrire(K.brouillon, v || null);
    if (erreur?.champ === "commande") setErreur(null);
  }

  function reprendre(texte: string) {
    changerCommande(texte);
    champCommande.current?.focus();
  }

  async function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    if (envoi) return;

    const v = valider({ nom, commande });
    if (!v.ok) {
      setErreur({ champ: v.champ, message: v.erreur });
      (v.champ === "nom" ? champNom : champCommande).current?.focus();
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setErreur({ message: "Pas de connexion. Réessaie." });
      return;
    }

    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: v.nom, commande: v.commande }),
        signal: AbortSignal.timeout?.(15_000),
      });
      const corps = (await res.json().catch(() => ({}))) as { erreur?: string; champ?: "nom" | "commande"; heure?: string; jour?: string };
      if (!res.ok) {
        setErreur({ champ: corps.champ, message: corps.erreur ?? "Ça n'a pas marché. Réessaie." });
        return;
      }

      const envoyee: Envoyee = { jour: jourDakar(), heure: corps.heure ?? new Date().toISOString(), nom: v.nom, commande: v.commande };
      const hist = [v.commande, ...historique.filter((h) => h !== v.commande)].slice(0, 3);
      ecrire(K.nom, v.nom);
      ecrire(K.brouillon, null);
      ecrire(K.derniere, JSON.stringify(envoyee));
      ecrire(K.historique, JSON.stringify(hist));
      setNom(v.nom);
      setNomConnu(v.nom);
      setHistorique(hist);
      setDerniere(envoyee);
      setJour(envoyee.jour);
      setVue("ok");
      navigator.vibrate?.(35);
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0 });
        titreOk.current?.focus({ preventScroll: true });
      });
    } catch {
      setErreur({ message: "Pas de connexion. Réessaie." });
    } finally {
      setEnvoi(false);
    }
  }

  function nouvelle() {
    setCommande("");
    setErreur(null);
    setVue("form");
    requestAnimationFrame(() => champCommande.current?.focus());
  }

  const longueur = commande.length;
  const presqueTrop = longueur > COMMANDE_MAX * 0.8;
  const salut = nomConnu ? `Salut ${prenom(nomConnu)} 👋` : "Bonjour 👋";

  if (vue === "ok" && derniere) {
    return (
      <main className="page page-ok">
        <header className="topbar">
          <Logo />
        </header>
        <section className="ok" aria-live="polite">
          <div className="ok-rond" aria-hidden="true">
            <IconeCoche size={46} />
          </div>
          <h1 className="ok-titre" tabIndex={-1} ref={titreOk}>
            C&apos;est parti&nbsp;!
          </h1>
          <p className="ok-texte">Ta commande est envoyée.</p>
          <div className="ticket">
            <p className="ticket-commande">{derniere.commande}</p>
            <p className="ticket-pied">
              {derniere.nom} · {heureDakar(derniere.heure)}
            </p>
          </div>
        </section>
        <div className="bas">
          <button type="button" className="btn btn-principal" onClick={nouvelle}>
            Nouvelle commande
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <Logo />
        <span className={`date ${pret ? "visible" : ""}`}>{jour ? dateLongue(jour) : " "}</span>
      </header>

      <h1 className={`salut ${pret ? "visible" : ""}`}>{pret ? salut : " "}</h1>

      {derniere && (
        <p className="deja" role="status">
          <span className="deja-icone" aria-hidden="true">
            <IconeCoche size={16} />
          </span>
          <span>
            Envoyée à {heureDakar(derniere.heure)} : <b>{derniere.commande.replace(/\n+/g, ", ")}</b>
          </span>
        </p>
      )}

      <form className="carte" onSubmit={envoyer} noValidate>
        <label className="champ">
          <span className="etiquette">Ton nom</span>
          <input
            ref={champNom}
            className="saisie"
            name="nom"
            value={nom}
            onChange={(e) => {
              setNom(e.target.value);
              if (erreur?.champ === "nom") setErreur(null);
            }}
            maxLength={NOM_MAX}
            autoComplete="name"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                champCommande.current?.focus();
              }
            }}
            aria-invalid={erreur?.champ === "nom" || undefined}
            aria-describedby={erreur?.champ === "nom" ? "erreur" : undefined}
          />
        </label>

        <label className="champ">
          <span className="etiquette">Ta commande</span>
          <textarea
            ref={champCommande}
            className="saisie zone"
            name="commande"
            value={commande}
            onChange={(e) => changerCommande(e.target.value)}
            onBlur={() => {
              const propre = nettoyerCommande(commande);
              if (propre !== commande && propre) changerCommande(propre);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) envoyer();
            }}
            rows={3}
            maxLength={COMMANDE_MAX}
            autoCapitalize="sentences"
            aria-invalid={erreur?.champ === "commande" || undefined}
            aria-describedby={erreur?.champ === "commande" ? "erreur" : presqueTrop ? "compteur" : undefined}
          />
          {presqueTrop && (
            <span id="compteur" className="compteur num" aria-live="polite">
              {longueur} / {COMMANDE_MAX}
            </span>
          )}
        </label>

        {historique.length > 0 && !commande.trim() && (
          <div className="reprendre">
            {historique.map((h) => (
              <button key={h} type="button" className="puce" onClick={() => reprendre(h)}>
                <IconeRefaire size={16} />
                <span>{h.replace(/\n+/g, ", ")}</span>
              </button>
            ))}
          </div>
        )}

        {erreur && (
          <p id="erreur" className="erreur" role="alert">
            {erreur.message}
          </p>
        )}

        <button type="submit" className="btn btn-principal" disabled={envoi} aria-busy={envoi || undefined}>
          {envoi ? (
            <>
              <span className="roue" aria-hidden="true" />
              Envoi…
            </>
          ) : (
            <>
              Envoyer
              <IconeEnvoyer />
            </>
          )}
        </button>
      </form>
    </main>
  );
}

