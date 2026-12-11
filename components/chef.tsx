"use client";
import { useCallback, useEffect, useState } from "react";
import type { Commande } from "@/lib/commande";

/** L'écran du chef : les commandes du jour arrivent toutes seules. */
export function Chef({ cle }: { cle: string }) {
  const [commandes, setCommandes] = useState<Commande[] | null>(null);
  const [horsLigne, setHorsLigne] = useState(false);

  const charger = useCallback(async () => {
    try {
      const res = await fetch("/api/chef", { headers: { "x-chef": cle }, cache: "no-store" });
      if (!res.ok) throw new Error();
      setCommandes((await res.json()).commandes);
      setHorsLigne(false);
    } catch {
      setHorsLigne(true);
    }
  }, [cle]);

  useEffect(() => {
    charger();
    const t = setInterval(charger, 5000);
    return () => clearInterval(t);
  }, [charger]);

  async function supprimer(c: Commande) {
    if (!confirm(`Supprimer la commande de ${c.nom} ?`)) return;
    await fetch(`/api/chef?id=${c.id}`, { method: "DELETE", headers: { "x-chef": cle } });
    charger();
  }

  const date = new Date().toLocaleDateString("fr-FR", { timeZone: "Africa/Dakar", weekday: "long", day: "numeric", month: "long" });

  return (
    <main className="page">
      <h1>Commandes du jour</h1>
      <p className="muted cap">
        {date} · {commandes ? `${commandes.length} commande${commandes.length > 1 ? "s" : ""}` : "chargement…"}
      </p>
      {horsLigne && <p className="erreur">Pas de connexion. Nouvel essai dans 5 secondes.</p>}

      {commandes?.length === 0 && <p className="vide">Aucune commande pour l&apos;instant.</p>}

      <ul className="liste">
        {commandes?.map((c) => (
          <li key={c.id}>
            <div>
              <strong>{c.nom}</strong> <span className="muted">{c.heure}</span>
              <p>{c.commande}</p>
            </div>
            <button className="suppr" onClick={() => supprimer(c)} aria-label={`Supprimer la commande de ${c.nom}`}>×</button>
          </li>
        ))}
      </ul>

      {!!commandes?.length && <button className="btn imprimer" onClick={() => window.print()}>Imprimer</button>}
    </main>
  );
}
