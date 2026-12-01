"use client";
import { useState } from "react";
import { api } from "./api";
import { Brand } from "./parts";

export function OrganizerLogin() {
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api("/api/organisateur", { method: "POST", json: { code } });
      window.location.href = "/gestion";
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login-hero">
        <Brand />
        <h1 className="h1" style={{ marginTop: 28 }}>Espace organisateur</h1>
        <p className="muted" style={{ fontSize: 17, margin: "8px 0 0" }}>
          Pour remplir le menu de la semaine, voir les commandes du jour et imprimer la feuille. Les collègues, eux, donnent juste leur nom.
        </p>
      </div>
      <form className="stack" onSubmit={submit} style={{ gap: 16 }}>
        <label className="field">
          Code organisateur
          <span className="pwd">
            <input className="input" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off"
              spellCheck={false} enterKeyHint="go" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
            <button type="button" className="pwd-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Masquer le code" : "Afficher le code"}>
              {show ? "Masquer" : "Afficher"}
            </button>
          </span>
          <small className="muted" style={{ fontWeight: 500, fontSize: 13 }}>Une seule fois : ce téléphone s&apos;en souviendra.</small>
        </label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy || !code.trim()}>{busy ? "Vérification…" : "Entrer"}</button>
      </form>
    </main>
  );
}
