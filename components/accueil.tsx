"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Commande, NOM_MAX, cleLigneCommande, dateLongue, jourDakar, nettoyerCommande, resumer, valider } from "@/lib/commande";
import { Assiette, AssietteServie, IconeAlerte, IconeEnvoyer, Logo } from "@/components/icones";
import { Liste, ecrireMiennes, lireMiennes, useJour } from "@/components/liste";
import { ChampCommande } from "@/components/champ-commande";
import { MenuDialogue, type MenuDialogueRef } from "@/components/menu-dialogue";
import { Rappel } from "@/components/rappel";
import { initiales } from "@/components/initiales";

/** What this phone remembers (never sent anywhere else). */
const K = {
  nom: "sama-agn:nom",
  brouillon: "sama-agn:brouillon",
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

const prenom = (nom: string) => nom.trim().split(" ")[0] ?? "";

/** Short and clear: a Wolof hello the first time, then just the first name. */
const salutation = (nom: string) => (nom ? `Salut ${prenom(nom)} 👋` : "Nanga def ? 👋");

/** What the card shows: the form, or the order already sent today. */
type Mode = { type: "auto" } | { type: "nouvelle" } | { type: "changer"; commande: Commande };

/** The one and only page: say what you want, done. Everyone else's lunch stays folded below. */
export function Accueil() {
  const jour = useJour();
  const [pret, setPret] = useState(false);
  const [nom, setNom] = useState("");
  const [commande, setCommande] = useState("");
  const [nomConnu, setNomConnu] = useState("");
  const [miennes, setMiennes] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<Erreur>(null);
  /** The order just sent or changed: the plate animation plays once for it. */
  const [servie, setServie] = useState<{ id: string; change: boolean } | null>(null);
  const [mode, setMode] = useState<Mode>({ type: "auto" });
  const [aujourdhui, setAujourdhui] = useState("");
  const [changerNom, setChangerNom] = useState(false);
  const [aSupprimer, setASupprimer] = useState<Commande | null>(null);
  const [info, setInfo] = useState("");
  const [aFocaliser, setAFocaliser] = useState<{ champ: "nom" | "commande"; tout?: boolean } | null>(null);

  const champNom = useRef<HTMLInputElement>(null);
  const champCommande = useRef<HTMLTextAreaElement>(null);
  const titreOk = useRef<HTMLParagraphElement>(null);
  const dialogue = useRef<HTMLDialogElement>(null);
  const menuDialogue = useRef<MenuDialogueRef>(null);
  const minuteurInfo = useRef<ReturnType<typeof setTimeout>>(undefined);

  const montrerInfo = useCallback((texte: string) => {
    setInfo(texte);
    clearTimeout(minuteurInfo.current);
    minuteurInfo.current = setTimeout(() => setInfo(""), 2600);
  }, []);

  // Read what the phone remembers, once, after the first paint. (The old "already ordered" history is forgotten.)
  useEffect(() => {
    const n = lire(K.nom) ?? "";
    setNom(n);
    setNomConnu(n);
    setCommande(lire(K.brouillon) ?? "");
    setMiennes(lireMiennes());
    setAujourdhui(jourDakar());
    ecrire("sama-agn:historique", null);
    setPret(true);
  }, []);

  useEffect(() => {
    if (!aFocaliser) return;
    const el = (aFocaliser.champ === "nom" ? champNom : champCommande).current;
    el?.focus();
    if (aFocaliser.tout) el?.select();
    setAFocaliser(null);
  }, [aFocaliser]);

  // My orders today (usually one; more if I ordered for someone else).
  const mesCommandes = useMemo(() => jour.commandes.filter((c) => miennes[c.id]), [jour.commandes, miennes]);
  const montrerForm = mode.type !== "auto" || mesCommandes.length === 0;

  // Straight into the right field when the form is there and the page has just opened.
  const focusFait = useRef(false);
  useEffect(() => {
    if (!pret || focusFait.current || jour.etat === "chargement") return;
    focusFait.current = true;
    if (montrerForm) (nomConnu ? champCommande : champNom).current?.focus({ preventScroll: true });
  }, [pret, jour.etat, montrerForm, nomConnu]);

  // The textarea grows with its text: everything stays visible, no inner scroll.
  useEffect(() => {
    const t = champCommande.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [commande, montrerForm]);

  function changerCommande(v: string) {
    setCommande(v);
    if (mode.type !== "changer") ecrire(K.brouillon, v || null);
    if (erreur?.champ === "commande") setErreur(null);
  }

  const menu = jour.menu;
  const duJour = useMemo(() => resumer(jour.commandes), [jour.commandes]);
  const lignes = useMemo(() => new Set(commande.split("\n").map(cleLigneCommande).filter(Boolean)), [commande]);

  /** A tap on a dish of the menu: added on its own line, or removed if it was already there. */
  function basculerPlat(plat: string) {
    const k = cleLigneCommande(plat);
    const existantes = commande.split("\n").filter((l) => l.trim());
    const sans = existantes.filter((l) => cleLigneCommande(l) !== k);
    changerCommande((sans.length !== existantes.length ? sans : [...existantes, plat]).join("\n"));
  }

  async function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    if (envoi) return;
    const edition = mode.type === "changer" ? mode.commande : null;

    const v = valider({ nom: edition ? edition.nom : nom, commande });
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
      const res = edition
        ? await fetch(`/api/commandes?id=${encodeURIComponent(edition.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "x-jeton": miennes[edition.id] ?? "" },
            body: JSON.stringify({ commande: v.commande }),
            signal: AbortSignal.timeout?.(15_000),
          })
        : await fetch("/api/commandes", {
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

      if (edition) {
        jour.remplacerLocale({ ...edition, commande: v.commande });
      } else {
        const c: Commande = { id: corps.id, nom: v.nom, commande: v.commande, heure: corps.heure ?? new Date().toISOString() };
        const m = corps.jeton ? { ...miennes, [c.id]: corps.jeton } : miennes;
        ecrireMiennes(m);
        setMiennes(m);
        setChangerNom(false);
        // Ordering for a colleague does not make the phone forget whose it is.
        if (mode.type === "nouvelle" && nomConnu) setNom(nomConnu);
        else {
          ecrire(K.nom, v.nom);
          setNom(v.nom);
          setNomConnu(v.nom);
        }
        jour.ajouterLocale(c, jourDakar());
      }
      ecrire(K.brouillon, null);
      setCommande("");
      setServie({ id: corps.id, change: !!edition });
      setMode({ type: "auto" });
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

  function changer(c: Commande) {
    setErreur(null);
    setServie(null);
    setMode({ type: "changer", commande: c });
    setCommande(c.commande);
    setAFocaliser({ champ: "commande" });
  }

  function nouvelle() {
    setErreur(null);
    setServie(null);
    setMode({ type: "nouvelle" });
    setCommande(lire(K.brouillon) ?? "");
    setAFocaliser({ champ: "commande" });
  }

  function retour() {
    setErreur(null);
    setMode({ type: "auto" });
    setCommande(lire(K.brouillon) ?? "");
  }

  async function confirmerSuppression() {
    const c = aSupprimer;
    dialogue.current?.close();
    if (!c) return;
    const jeton = miennes[c.id];
    if (!jeton) return;
    jour.retirer(c.id);
    const oublier = () =>
      setMiennes((m) => {
        const { [c.id]: _, ...reste } = m;
        ecrireMiennes(reste);
        return reste;
      });
    try {
      const res = await fetch(`/api/commandes?id=${encodeURIComponent(c.id)}`, { method: "DELETE", headers: { "x-jeton": jeton } });
      if (res.status === 403) {
        jour.finSuppression(c, false);
        oublier();
        return montrerInfo("Tu ne peux annuler que ta commande");
      }
      if (!res.ok) throw new Error(String(res.status));
      jour.finSuppression(c, true);
      oublier();
      setServie(null);
      montrerInfo("Commande annulée");
    } catch {
      jour.finSuppression(c, false);
      montrerInfo("Pas de connexion. Réessaie.");
    }
  }

  const charge = pret && jour.etat !== "chargement";
  const edition = mode.type === "changer" ? mode.commande : null;
  // Name already known: it is not asked again, only recalled, with a way to change it.
  const nomCache = (!!nomConnu && !changerNom && erreur?.champ !== "nom") || !!edition;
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
  const placeholder = menu?.plats.length ? "Autre chose ? Écris-le ici" : "Ex. : Thiéboudienne poulet";

  return (
    <main className="page">
      {/* Left on a computer (and it stays in view), on top on a phone. */}
      <div className="colonne">
        <div className={`bandeau no-print${pret && nomConnu ? " connu" : ""}`}>
          <Assiette className="bandeau-assiette" />
          <header className="topbar">
            <Logo />
            <button type="button" className="bouton-menu" onClick={() => menuDialogue.current?.ouvrir()}>
              Menu
            </button>
          </header>
          <div className="accueil-texte">
            <h1 className={`salut ${pret ? "visible" : ""}`}>{pret ? salut : " "}</h1>
            <p className={`date ${pret ? "visible" : ""}`}>{dateAffichee ? dateLongue(dateAffichee) : " "}</p>
            {pret && !nomConnu && <p className="consigne">Écris ton nom et ce que tu veux.</p>}
          </div>
        </div>

        {!charge ? (
          // The first answer (orders, menu) takes a blink: keep the place, so nothing jumps when it arrives.
          <div className="carte carte-flottante carte-attente no-print" aria-busy="true" aria-label="Chargement" />
        ) : !montrerForm ? (
          <section className="carte carte-flottante ok-carte no-print" aria-live="polite">
            <div className="ok-ligne">
              {servie ? <AssietteServie /> : <Assiette size={52} className="ok-assiette" />}
              <div className="ok-mots">
                <p className="ok-titre" tabIndex={-1} ref={titreOk}>
                  {servie ? "Baax na !" : mesCommandes.length > 1 ? "Tes commandes" : "Ta commande"}
                </p>
                <p className="ok-texte">{servie ? (servie.change ? "C'est changé." : "C'est envoyé.") : "C'est noté pour aujourd'hui."}</p>
              </div>
            </div>
            {mesCommandes.map((c) => (
              <div key={c.id} className="mienne-bloc">
                {mesCommandes.length > 1 && <p className="mienne-nom">{c.nom}</p>}
                <p className="ok-recap">{c.commande}</p>
                <div className="mienne-actions">
                  <button type="button" className="btn btn-clair" onClick={() => changer(c)}>
                    Changer
                  </button>
                  <button
                    type="button"
                    className="btn btn-clair btn-annuler"
                    onClick={() => {
                      setASupprimer(c);
                      dialogue.current?.showModal();
                    }}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-lien autre" onClick={nouvelle}>
              + Commander pour quelqu&apos;un d&apos;autre
            </button>
          </section>
        ) : (
          <form className="carte carte-flottante no-print" onSubmit={envoyer} noValidate>
            {edition ? (
              <p className="qui">
                <span className="initiales" aria-hidden="true">
                  {initiales(edition.nom)}
                </span>
                <span className="qui-nom">Changer ta commande</span>
              </p>
            ) : nomCache ? (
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
                  {mode.type === "nouvelle" ? "Autre nom ?" : "Pas toi ?"}
                </button>
              </p>
            ) : (
              <label className="champ">
                <span className="etiquette">{mode.type === "nouvelle" ? "Son nom" : "Ton nom"}</span>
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

            {menu && menu.plats.length > 0 && (
              <div className="menu-du-jour">
                <p className="menu-tete">
                  Au menu{menu.lieu ? <span className="menu-lieu"> · {menu.lieu}</span> : null}
                </p>
                <div className="menu-plats">
                  {menu.plats.map((p) => {
                    const pris = lignes.has(cleLigneCommande(p));
                    return (
                      <button key={p} type="button" className={`plat${pris ? " pris" : ""}`} aria-pressed={pris} onClick={() => basculerPlat(p)}>
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="champ">
              <label className={`etiquette${nomCache ? " etiquette-forte" : ""}`} htmlFor="commande">
                {menu?.plats.length ? "Ou dis ce que tu veux" : "Ta commande"}
              </label>
              <ChampCommande
                ref={champCommande}
                id="commande"
                valeur={commande}
                onChange={changerCommande}
                menu={menu?.plats}
                duJour={duJour}
                placeholder={placeholder}
                invalide={erreur?.champ === "commande"}
                decritPar={erreur?.champ === "commande" ? "erreur" : undefined}
                onEnvoyer={() => envoyer()}
                onBlur={() => {
                  const propre = nettoyerCommande(commande);
                  if (propre !== commande && propre) changerCommande(propre);
                }}
              />
            </div>

            {blocErreur("commande")}
            {blocErreur(undefined)}

            <button type="submit" className="btn btn-principal" disabled={envoi} aria-busy={envoi || undefined}>
              {envoi ? (
                <>
                  <span className="roue" aria-hidden="true" />
                  {edition ? "Enregistrement…" : "Envoi…"}
                </>
              ) : (
                <>
                  {edition ? "Enregistrer" : "Envoyer"}
                  <IconeEnvoyer />
                </>
              )}
            </button>
            {mode.type !== "auto" && mesCommandes.length > 0 && (
              <button type="button" className="btn btn-lien retour" onClick={retour}>
                Retour
              </button>
            )}
          </form>
        )}

        {charge && <Rappel nom={nomConnu} commandeAujourdhui={mesCommandes.length > 0} pret={Boolean(jour.date)} />}
      </div>

      {charge && <Liste {...jour} miennes={miennes} montrerInfo={montrerInfo} />}

      <dialog ref={dialogue} className="dialogue" onClose={() => setASupprimer(null)} onClick={(e) => e.target === e.currentTarget && dialogue.current?.close()}>
        <p className="dialogue-titre">Annuler ta commande&nbsp;?</p>
        {aSupprimer && <p className="dialogue-texte">{aSupprimer.commande}</p>}
        <div className="dialogue-boutons">
          <button type="button" className="btn btn-clair" onClick={() => dialogue.current?.close()} autoFocus>
            Non
          </button>
          <button type="button" className="btn btn-danger" onClick={confirmerSuppression}>
            Oui, annuler
          </button>
        </div>
      </dialog>

      <MenuDialogue
        ref={menuDialogue}
        onEnregistre={(t) => {
          montrerInfo(t);
          jour.rafraichir();
        }}
      />

      <div className={`info ${info ? "visible" : ""}`} role="status" aria-live="polite">
        {info}
      </div>
    </main>
  );
}
