"use client";
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import { COMMANDE_MAX } from "@/lib/commande";
import { separerQuantite, suggerer } from "@/lib/plats";

type Props = {
  valeur: string;
  onChange: (v: string) => void;
  /** Today's menu, first in the suggestions. */
  menu?: string[];
  /** What colleagues ordered today, with how many: the next ones in the suggestions. */
  duJour?: { texte: string; quantite: number }[];
  placeholder?: string;
  invalide?: boolean;
  decritPar?: string;
  onEnvoyer?: () => void;
  onBlur?: () => void;
  id?: string;
  rows?: number;
};

/** Where the caret's line starts and ends. */
function ligneCourante(texte: string, curseur: number) {
  const debut = texte.lastIndexOf("\n", curseur - 1) + 1;
  const finBrute = texte.indexOf("\n", curseur);
  const fin = finBrute === -1 ? texte.length : finBrute;
  return { debut, fin, avant: texte.slice(debut, curseur) };
}

/**
 * The order field: write anything, freely, one dish per line. While typing, the dishes that match
 * (menu, colleagues' choices, every spelling of the usual dishes) come under the field: one tap replaces the line.
 * Arrow down goes to them, Escape comes back.
 */
export const ChampCommande = forwardRef<HTMLTextAreaElement, Props>(function ChampCommande(
  { valeur, onChange, menu = [], duJour = [], placeholder, invalide, decritPar, onEnvoyer, onBlur, id, rows = 2 },
  ref,
) {
  const zone = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => zone.current!);
  const [curseur, setCurseur] = useState(0);
  const [actif, setActif] = useState(false);
  const [ferme, setFerme] = useState(true);
  const liste = useRef<HTMLDivElement>(null);
  const cacher = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { debut, fin, avant } = ligneCourante(valeur, curseur);
  const suggestions = useMemo(() => (actif && !ferme ? suggerer(avant, duJour, 5, menu) : []), [actif, ferme, avant, duJour, menu]);

  function choisir(texte: string) {
    const { prefixe } = separerQuantite(valeur.slice(debut, fin));
    const nouvelle = prefixe + texte;
    const v = valeur.slice(0, debut) + nouvelle + valeur.slice(fin);
    onChange(v.slice(0, COMMANDE_MAX));
    const pos = debut + nouvelle.length;
    setFerme(true);
    requestAnimationFrame(() => {
      zone.current?.focus();
      zone.current?.setSelectionRange(pos, pos);
      setCurseur(pos);
    });
  }

  const suivre = () => setCurseur(zone.current?.selectionStart ?? valeur.length);

  return (
    <div className="champ-commande">
      <textarea
        ref={zone}
        id={id}
        className="saisie zone"
        name="commande"
        value={valeur}
        rows={rows}
        placeholder={placeholder}
        maxLength={COMMANDE_MAX}
        autoCapitalize="sentences"
        autoComplete="off"
        // Wolof dishes are not typos: no red underline, no "thiep" turned into "thief".
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={invalide || undefined}
        aria-describedby={decritPar}
        onChange={(e) => {
          onChange(e.target.value);
          setCurseur(e.target.selectionStart);
          setFerme(false);
        }}
        onSelect={suivre}
        // Suggestions only while typing: a tap in the text to correct a word does not open them.
        onClick={() => {
          suivre();
          setFerme(true);
        }}
        onFocus={() => {
          clearTimeout(cacher.current);
          setActif(true);
          setFerme(true);
          suivre();
        }}
        onBlur={(e) => {
          // Going to a suggestion is not leaving the field. On phones the tapped button gets no focus
          // (relatedTarget is empty): hiding the list at once would swallow the tap, so wait a moment.
          if (!liste.current?.contains(e.relatedTarget as Node)) {
            clearTimeout(cacher.current);
            cacher.current = setTimeout(() => setActif(false), 250);
          }
          onBlur?.();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) return onEnvoyer?.();
          if (e.key === "Escape" && suggestions.length) {
            e.preventDefault();
            setFerme(true);
          }
          if (e.key === "ArrowDown" && suggestions.length && zone.current?.selectionStart === fin) {
            e.preventDefault();
            liste.current?.querySelector<HTMLButtonElement>("button")?.focus();
          }
        }}
      />
      <div
        ref={liste}
        className="suggestions"
        role="group"
        aria-label="Suggestions"
        hidden={!suggestions.length}
        onBlur={(e) => {
          if (e.relatedTarget !== zone.current && !liste.current?.contains(e.relatedTarget as Node)) setActif(false);
        }}
        onKeyDown={(e) => {
          const boutons = [...(liste.current?.querySelectorAll("button") ?? [])];
          const i = boutons.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            boutons[Math.min(i + 1, boutons.length - 1)]?.focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (i <= 0) zone.current?.focus();
            else boutons[i - 1]?.focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setFerme(true);
            zone.current?.focus();
          }
        }}
      >
        {suggestions.map((s) => (
          <button
            key={s.texte}
            type="button"
            className="suggestion"
            // The press must not take the focus (the keyboard stays open, the list stays up)…
            onPointerDown={(e) => e.preventDefault()}
            // …and the choice is made on release: choosing on the press made the list vanish under the finger,
            // and the same tap then landed on whatever moved up (the Send button).
            onClick={() => choisir(s.texte)}
          >
            <span className="suggestion-texte">{s.texte}</span>
            {s.auMenu ? <span className="suggestion-info">au menu</span> : s.combien > 0 ? <span className="suggestion-info num">× {s.combien} aujourd&apos;hui</span> : null}
          </button>
        ))}
      </div>
      <span className="sr" aria-live="polite">
        {suggestions.length ? `${suggestions.length} suggestion${suggestions.length > 1 ? "s" : ""}, flèche du bas pour choisir` : ""}
      </span>
    </div>
  );
});
