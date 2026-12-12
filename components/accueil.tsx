"use client";

import { useEffect, useRef, useState } from "react";
import { type Commande, COMMANDE_MAX, NOM_MAX, dateLongue, jourDakar, nettoyerCommande, valider } from "@/lib/commande";
import { Assiette, AssietteServie, IconeAlerte, IconeEnvoyer, IconeRefaire, Logo } from "@/components/icones";
import { Liste, ecrireMiennes, lireMiennes, useJour } from "@/components/liste";
import { Rappel } from "@/components/rappel";
import { initiales } from "@/components/initiales";

/** What this phone remembers (never sent anywhere else). */
const K = {
  nom: "sama-agn:nom",
  brouillon: "sama-agn:brouillon",
  historique: "sama-agn:historique",
} as const;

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
function lireHistorique(): string[] {
  try {
    const v = JSON.parse(lire(K.historique) ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string").slice(0, 3) : [];
  } catch {
    return [];
  }
}

const prenom = (nom: string) => nom.trim().split(" ")[0] ?? "";

/** Short and clear: a Wolof hello the first time, then just the first name. */
const salutation = (nom: string) => (nom ? `Salut ${prenom(nom)} 👋` : "Nanga def\u00a0? 👋");

/** The one and only page: write your name and your order, then see what everyone ordered today. */
export function Accueil() {
  const jour = useJour();
  const [pret, setPret] = useState(false);
  const [nom, setNom] = useState("");
  const [commande, setCommande] = useState("");
  const [nomConnu, setNomConnu] = useState("");
  const [historique, setHistorique] = useState<string[]>([]);
  const [miennes, setMiennes] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<Erreur>(null);
  const [envoyee, setEnvoyee] = useState<Commande | null>(null);
  const [aujourdhui, setAujourdhui] = useState("");
  const [changerNom, setChangerNom] = useState(false);
  // A field to focus once React has drawn it (the name field may not exist yet).
  const [aFocaliser, setAFocaliser] = useState<{ champ: "nom" | "commande"; tout?: boolean } | null>(null);

  const champNom = useRef<HTMLInputElement>(null);
  const champCommande = useRef<HTMLTextAreaElement>(null);
  const titreOk = useRef<HTMLParagraphElement>(null);

  // Read what the phone remembers, once, after the first paint.
  useEffect(() => {
    const n = lire(K.nom) ?? "";
    setNom(n);
    setNomConnu(n);
    setCommande(lire(K.brouillon) ?? "");
    setHistorique(lireHistorique());
    setMiennes(lireMiennes());
    setAujourdhui(jourDakar());
    setPret(true);
    // Straight to the right field: the order if the name is already known.
    (n ? champCommande : champNom).current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!aFocaliser) return;
    const el = (aFocaliser.champ === "nom" ? champNom : champCommande).current;
    el?.focus();
    if (aFocaliser.tout) el?.select();
    setAFocaliser(null);
  }, [aFocaliser]);

  // The textarea grows with its text: everything stays visible, no inner scroll.
  useEffect(() => {
    const t = champCommande.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [commande, envoyee]);

  function changerCommande(v: string) {
    setCommande(v);
    ecrire(K.brouillon, v || null);
    if (erreur?.champ === "commande") setErreur(null);
  }

  function oublier(id: string) {
    setMiennes((m) => {
      const { [id]: _, ...reste } = m;
      ecrireMiennes(reste);
      return reste;
    });
  }

  async function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    if (envoi) return;

    const v = valider({ nom, commande });
    if (!v.ok) {
      setErreur({ champ: v.champ, message: v.erreur });
      if (v.champ === "nom") setChangerNom(true);
      setAFocaliser({ champ: v.champ ?? "commande" });
      return;
    }
    if (navigator.onLine === false) {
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
      const corps = (await res.json().catch(() => ({}))) as Partial<Commande> & { erreur?: string; champ?: "nom" | "commande"; jeton?: string };
      if (!res.ok || !corps.id) {
        setErreur({ champ: corps.champ, message: corps.erreur ?? "Ça n'a pas marché. Réessaie." });
        return;
      }

      const c: Commande = { id: corps.id, nom: v.nom, commande: v.commande, heure: corps.heure ?? new Date().toISOString() };
      const hist = [v.commande, ...historique.filter((h) => h !== v.commande)].slice(0, 3);
      const m = corps.jeton ? { ...miennes, [c.id]: corps.jeton } : miennes;
      ecrire(K.nom, v.nom);
      ecrire(K.brouillon, null);
      ecrire(K.historique, JSON.stringify(hist));
      ecrireMiennes(m);
      setMiennes(m);
      setNom(v.nom);
      setNomConnu(v.nom);
      setChangerNom(false);
      setHistorique(hist);
      setCommande("");
      setEnvoyee(c);
      jour.ajouterLocale(c, jourDakar());
      // Two small taps, in time with the animation: the mango lands, then the tick.
      navigator.vibrate?.([18, 70, 26]);
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        titreOk.current?.focus({ preventScroll: true });
      });
    } catch {
      setErreur({ message: "Pas de connexion. Réessaie." });
    } finally {
      setEnvoi(false);
    }
  }

  function nouvelle() {
    setEnvoyee(null);
    setErreur(null);
    requestAnimationFrame(() => champCommande.current?.focus());
  }

  const presqueTrop = commande.length > COMMANDE_MAX * 0.8;
  // Name already known: it is not asked again, only recalled, with a way to change it.
  const nomCache = !!nomConnu && !changerNom && erreur?.champ !== "nom";
  const salut = salutation(nomConnu);
  // The message sits right under what it is about: the name, the order, or the button (network).
  const blocErreur = (champ: "nom" | "commande" | undefined) =>
    erreur && erreur.champ === champ ? (
      <p id="erreur" className="erreur" role="alert">
        <IconeAlerte size={19} />
        {erreur.message}
      </p>
    ) : null;
  const dateAffichee = jour.date || aujourdhui;

  return (
    <main className="page">
      {/* Left on a computer (and it stays in view), on top on a phone. */}
      <div className="colonne">
        <div className={`bandeau no-print${pret && nomConnu ? " connu" : ""}`}>
          <Assiette className="bandeau-assiette" />
          <header className="topbar">
            <Logo />
          </header>
          <div className="accueil-texte">
            <h1 className={`salut ${pret ? "visible" : ""}`}>{pret ? salut : " "}</h1>
            <p className={`date ${pret ? "visible" : ""}`}>{dateAffichee ? dateLongue(dateAffichee) : " "}</p>
            {pret && !nomConnu && <p className="consigne">Écris ton nom et ta commande.</p>}
          </div>
        </div>

        {envoyee ? (
          <section className="carte carte-flottante ok-carte no-print" aria-live="polite">
            <div className="ok-ligne">
              <AssietteServie />
              <div className="ok-mots">
                <p className="ok-titre" tabIndex={-1} ref={titreOk}>
                  Baax na&nbsp;!
                </p>
                <p className="ok-texte">Ta commande est envoyée.</p>
              </div>
            </div>
            <p className="ok-recap">{envoyee.commande}</p>
            <button type="button" className="btn btn-clair btn-large" onClick={nouvelle}>
              <IconeRefaire size={20} />
              Nouvelle commande
            </button>
          </section>
        ) : (
          <form className="carte carte-flottante no-print" onSubmit={envoyer} noValidate>
            {nomCache ? (
              <p className="qui">
                <span className="initiales" aria-hidden="true">
                  {initiales(nomConnu)}
                </span>
                <span className="qui-nom">
                  <span className="sr">Commande au nom de </span>
                  {nomConnu}
                </span>
                <span className="qui-point" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  className="qui-changer"
                  onClick={() => {
                    setChangerNom(true);
                    setAFocaliser({ champ: "nom", tout: true });
                  }}
                >
                  Pas toi&nbsp;?
                </button>
              </p>
            ) : (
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
            )}
            {blocErreur("nom")}

            <label className="champ">
              <span className={`etiquette${nomCache ? " etiquette-forte" : ""}`}>Ta commande</span>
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
                rows={2}
                placeholder={"Ex.\u00a0: Thiéboudienne poulet"}
                maxLength={COMMANDE_MAX}
                autoCapitalize="sentences"
                aria-invalid={erreur?.champ === "commande" || undefined}
                aria-describedby={erreur?.champ === "commande" ? "erreur" : presqueTrop ? "compteur" : undefined}
              />
              {presqueTrop && (
                <span id="compteur" className="compteur num" aria-live="polite">
                  {commande.length} / {COMMANDE_MAX}
                </span>
              )}
            </label>

            {blocErreur("commande")}

            {historique.length > 0 && !commande.trim() && (
              <div className="reprendre">
                {historique.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className="puce"
                    aria-label={`Reprendre : ${h.replace(/\n+/g, ", ")}`}
                    onClick={() => {
                      changerCommande(h);
                      champCommande.current?.focus();
                    }}
                  >
                    <IconeRefaire size={16} />
                    <span>{h.replace(/\n+/g, ", ")}</span>
                  </button>
                ))}
              </div>
            )}

            {blocErreur(undefined)}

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
        )}

        <Rappel nom={nomConnu} commandeAujourdhui={jour.commandes.some((c) => Boolean(miennes[c.id]))} pret={Boolean(jour.date)} />
      </div>

      <Liste {...jour} miennes={miennes} onOubli={oublier} />
    </main>
  );
}
