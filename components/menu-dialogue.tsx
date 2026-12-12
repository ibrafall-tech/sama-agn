"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Portee } from "@/lib/menu";
import { ChampCommande } from "@/components/champ-commande";

const PORTEES: { v: Portee; mot: string }[] = [
  { v: "jour", mot: "Aujourd'hui" },
  { v: "semaine", mot: "Semaine" },
  { v: "mois", mot: "Mois" },
];

export type MenuDialogueRef = { ouvrir: () => void };

/**
 * Setting the menu: where we buy today and what they have, for the day, the week or the month.
 * The most precise wins (a day's menu over the week's). Nothing written = no menu: everyone writes freely.
 */
export const MenuDialogue = forwardRef<MenuDialogueRef, { onEnregistre: (texte: string) => void }>(function MenuDialogue({ onEnregistre }, ref) {
  const boite = useRef<HTMLDialogElement>(null);
  const [portee, setPortee] = useState<Portee>("jour");
  const [lieu, setLieu] = useState("");
  const [plats, setPlats] = useState("");
  const [etat, setEtat] = useState<"pret" | "lecture" | "envoi" | "rate">("pret");

  useImperativeHandle(ref, () => ({
    ouvrir: () => {
      boite.current?.showModal();
      charger(portee);
    },
  }));

  async function charger(p: Portee) {
    setPortee(p);
    setEtat("lecture");
    try {
      const r = await fetch(`/api/menu?portee=${p}`, { cache: "no-store" });
      const { menu } = (await r.json()) as { menu: { lieu: string; plats: string[] } | null };
      setLieu(menu?.lieu ?? "");
      setPlats(menu?.plats.join("\n") ?? "");
      setEtat("pret");
    } catch {
      setEtat("rate");
    }
  }

  async function enregistrer(vider = false) {
    setEtat("envoi");
    try {
      const r = await fetch("/api/menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portee, lieu: vider ? "" : lieu, plats: vider ? "" : plats }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setEtat("pret");
      boite.current?.close();
      onEnregistre(vider || !plats.trim() ? "Menu retiré" : "Menu enregistré");
    } catch {
      setEtat("rate");
    }
  }

  useEffect(() => {
    const b = boite.current;
    const fermer = () => setEtat("pret");
    b?.addEventListener("close", fermer);
    return () => b?.removeEventListener("close", fermer);
  }, []);

  const occupe = etat === "lecture" || etat === "envoi";
  return (
    <dialog ref={boite} className="dialogue menu-dialogue" aria-labelledby="menu-titre" onClick={(e) => e.target === e.currentTarget && boite.current?.close()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          enregistrer();
        }}
      >
        <p id="menu-titre" className="dialogue-titre">
          Le menu
        </p>
        <div className="portees" role="radiogroup" aria-label="Pour quand">
          {PORTEES.map((p) => (
            <button key={p.v} type="button" role="radio" aria-checked={portee === p.v} className="portee" onClick={() => charger(p.v)} disabled={etat === "envoi"}>
              {p.mot}
            </button>
          ))}
        </div>
        <label className="champ">
          <span className="etiquette">Où ?</span>
          <input className="saisie" value={lieu} onChange={(e) => setLieu(e.target.value)} maxLength={60} placeholder="Ex. : Chez Fatou" autoComplete="off" disabled={occupe} />
        </label>
        <label className="champ" htmlFor="menu-plats">
          <span className="etiquette">Les plats</span>
        </label>
        <ChampCommande id="menu-plats" valeur={plats} onChange={setPlats} placeholder={"Un plat par ligne\nEx. : Yassa poulet"} rows={5} />
        <p className="discret menu-aide">Rien d&apos;écrit = pas de menu, chacun écrit ce qu&apos;il veut.</p>
        {etat === "rate" && (
          <p className="erreur" role="alert">
            Ça n&apos;a pas marché. Réessaie.
          </p>
        )}
        <div className="dialogue-boutons">
          <button type="button" className="btn btn-clair" onClick={() => boite.current?.close()}>
            Fermer
          </button>
          <button type="submit" className="btn btn-principal" disabled={occupe} aria-busy={etat === "envoi" || undefined}>
            Enregistrer
          </button>
        </div>
        {plats.trim() && (
          <button type="button" className="btn btn-lien menu-vider" onClick={() => enregistrer(true)} disabled={occupe}>
            Retirer ce menu
          </button>
        )}
      </form>
    </dialog>
  );
});
