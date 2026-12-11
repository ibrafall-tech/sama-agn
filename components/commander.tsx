"use client";
import { useEffect, useState } from "react";

/** L'écran des collègues : le nom, la commande, Envoyer. C'est tout. */
export function Commander() {
  const [nom, setNom] = useState("");
  const [commande, setCommande] = useState("");
  const [etat, setEtat] = useState<"saisie" | "envoi" | "envoye">("saisie");
  const [erreur, setErreur] = useState("");

  // Le téléphone se souvient du nom.
  useEffect(() => setNom(localStorage.getItem("nom") ?? ""), []);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    if (!nom.trim()) return setErreur("Écris ton nom.");
    if (!commande.trim()) return setErreur("Écris ta commande.");
    setEtat("envoi");
    try {
      const res = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, commande }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Envoi impossible. Réessaie.");
      localStorage.setItem("nom", nom.trim());
      setCommande("");
      setEtat("envoye");
    } catch (err) {
      setErreur(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "Pas de connexion. Réessaie.");
      setEtat("saisie");
    }
  }

  if (etat === "envoye") {
    return (
      <main className="page centre">
        <div className="ok" aria-hidden>✓</div>
        <h1>C&apos;est parti !</h1>
        <p className="muted">Ta commande est envoyée.</p>
        <button className="btn" onClick={() => setEtat("saisie")}>Nouvelle commande</button>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Sama Agn</h1>
      <form onSubmit={envoyer} className="form">
        <label>
          Ton nom
          <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60} autoComplete="name" placeholder="Ex. Awa Diop" />
        </label>
        <label>
          Ta commande
          <textarea value={commande} onChange={(e) => setCommande(e.target.value)} maxLength={500} rows={4} placeholder="Ex. Thiéboudienne et un bissap" />
        </label>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="btn" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi…" : "Envoyer"}</button>
      </form>
    </main>
  );
}
