"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconeEnvoyer, Logo } from "@/components/icones";

export const CLE_STOCKAGE = "sama-agn:chef";

/** /chef : the chef types his word once; after that this page opens his screen straight away. */
export function EntreeChef() {
  const router = useRouter();
  const [vue, setVue] = useState<"attente" | "form">("attente");
  const [mot, setMot] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let connu: string | null = null;
    try {
      connu = localStorage.getItem(CLE_STOCKAGE);
    } catch {}
    if (connu) {
      router.replace(`/chef/${encodeURIComponent(connu)}`);
      return;
    }
    setVue("form");
    requestAnimationFrame(() => champ.current?.focus());
  }, [router]);

  async function entrer(e: React.FormEvent) {
    e.preventDefault();
    if (envoi) return;
    const m = mot.trim().toLocaleLowerCase("fr");
    if (!m) {
      setErreur("Écris le mot du chef.");
      champ.current?.focus();
      return;
    }
    setErreur("");
    setEnvoi(true);
    try {
      const res = await fetch("/api/chef", { headers: { "x-chef": encodeURIComponent(m) }, cache: "no-store" });
      if (res.status === 401) {
        setErreur("Ce n'est pas le bon mot.");
        champ.current?.select();
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      try {
        localStorage.setItem(CLE_STOCKAGE, m);
      } catch {}
      router.replace(`/chef/${encodeURIComponent(m)}`);
    } catch {
      setErreur("Pas de connexion. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  if (vue === "attente") {
    return (
      <main className="page centre" aria-busy="true">
        <span className="roue roue-brand" aria-label="Ouverture…" />
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <Logo />
      </header>
      <h1 className="salut visible">Espace chef</h1>
      <form className="carte" onSubmit={entrer} noValidate>
        <label className="champ">
          <span className="etiquette">Mot du chef</span>
          <input
            ref={champ}
            className="saisie"
            name="mot"
            value={mot}
            onChange={(e) => {
              setMot(e.target.value);
              setErreur("");
            }}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={100}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? "erreur" : undefined}
          />
        </label>
        {erreur && (
          <p id="erreur" className="erreur" role="alert">
            {erreur}
          </p>
        )}
        <button type="submit" className="btn btn-principal" disabled={envoi} aria-busy={envoi || undefined}>
          {envoi ? (
            <>
              <span className="roue" aria-hidden="true" />
              Vérification…
            </>
          ) : (
            <>
              Entrer
              <IconeEnvoyer />
            </>
          )}
        </button>
      </form>
      <p className="discret centre-texte">Une seule fois : ensuite, ce téléphone s&apos;en souvient.</p>
    </main>
  );
}
