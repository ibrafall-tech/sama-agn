"use client";
import { useEffect, useRef, useState } from "react";
import { IconeCloche } from "@/components/icones";

/** Public VAPID key, baked in at build time (the page stays static). */
const CLE = process.env.NEXT_PUBLIC_VAPID_CLE ?? "";

type Etat = "cache" | "off" | "on" | "bloque";

/** Offered only in the installed app (home screen), where phones can receive it, iPhones included. */
function possible() {
  if (!CLE || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return false;
  const installee = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return installee;
}

function octets(base64url: string) {
  const b = atob(base64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64url.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

const envoyer = (methode: "PUT" | "DELETE", corps: unknown) =>
  fetch("/api/rappels", { method: methode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) }).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
  });

/** "Rappel à 11h": a notification on weekdays if this phone has not ordered yet. */
export function Rappel({ nom, commandeAujourdhui, pret }: { nom: string; commandeAujourdhui: boolean; pret: boolean }) {
  const [etat, setEtat] = useState<Etat>("cache");
  const [occupe, setOccupe] = useState(false);
  const [rate, setRate] = useState(false);
  const abo = useRef<PushSubscription | null>(null);

  useEffect(() => {
    if (!possible()) return;
    navigator.serviceWorker.ready
      .then((r) => r.pushManager.getSubscription())
      .then((s) => {
        abo.current = s;
        setEtat(s ? "on" : Notification.permission === "denied" ? "bloque" : "off");
      })
      .catch(() => {});
  }, []);

  // Keeps the server up to date: the name, and whether this phone already ordered today.
  useEffect(() => {
    if (etat !== "on" || !pret || !abo.current) return;
    envoyer("PUT", { abonnement: abo.current.toJSON(), nom, commandeAujourdhui }).catch(() => {});
  }, [etat, pret, nom, commandeAujourdhui]);

  if (etat === "cache") return null;

  async function basculer() {
    if (occupe) return;
    setOccupe(true);
    setRate(false);
    try {
      if (etat === "on" && abo.current) {
        const endpoint = abo.current.endpoint;
        await abo.current.unsubscribe();
        abo.current = null;
        setEtat("off");
        await envoyer("DELETE", { endpoint }).catch(() => {});
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setEtat(permission === "denied" ? "bloque" : "off");
        return;
      }
      const r = await navigator.serviceWorker.ready;
      const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(CLE) });
      await envoyer("PUT", { abonnement: s.toJSON(), nom, commandeAujourdhui });
      abo.current = s;
      setEtat("on");
    } catch {
      setRate(true);
    } finally {
      setOccupe(false);
    }
  }

  const sous = rate
    ? "Ça n'a pas marché. Réessaie."
    : etat === "bloque"
      ? "Notifications bloquées dans les réglages."
      : "Si tu n'as pas commandé";

  return (
    <div className="rappel no-print">
      <span className="rappel-icone" aria-hidden="true">
        <IconeCloche size={20} />
      </span>
      <div className="rappel-texte">
        <p id="rappel-titre" className="rappel-titre">
          Rappel à 11h
        </p>
        <p id="rappel-sous" className={`rappel-sous${rate ? " rappel-rate" : ""}`}>
          {sous}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        className="interrupteur"
        aria-checked={etat === "on"}
        aria-labelledby="rappel-titre"
        aria-describedby="rappel-sous"
        aria-busy={occupe || undefined}
        disabled={etat === "bloque" || occupe}
        onClick={basculer}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}
