"use client";
import { useEffect, useState } from "react";
import { IconShareIos, IconX } from "./icons";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Close a <dialog> when the backdrop (outside the sheet) is tapped. */
export function closeOnBackdrop(e: React.MouseEvent<HTMLDialogElement>) {
  const d = e.currentTarget;
  if (e.target !== d) return;
  const r = d.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) d.close();
}

/** Installation helper: native prompt on Android/Chrome, instructions on iPhone/iPad Safari. */
export function InstallBanner() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem("sa:install-dismissed") === "1"; } catch {}
    if (standalone || dismissed) return;
    const ua = navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
    if (isIos && isSafari) {
      setIos(true);
      setHidden(false);
    }
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      setHidden(false);
    };
    const installed = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  function dismiss() {
    setHidden(true);
    try { localStorage.setItem("sa:install-dismissed", "1"); } catch {}
  }
  async function install() {
    if (!evt) return;
    await evt.prompt();
    const { outcome } = await evt.userChoice.catch(() => ({ outcome: "dismissed" }));
    setEvt(null);
    if (outcome === "accepted") setHidden(true);
  }

  if (hidden || (!evt && !ios)) return null;
  return (
    <div className="install no-print" role="region" aria-label="Installer l'application">
      <span className="logo-mark" aria-hidden><i /></span>
      <div className="install-text">
        <b>Gardez Sama Agn sur votre téléphone</b>
        {evt ? (
          <span className="muted">Une icône sur l&apos;écran d&apos;accueil, pour retrouver vos repas en un geste.</span>
        ) : (
          <span className="muted">Touchez <IconShareIos /> <b style={{ display: "inline" }}>Partager</b>, puis <b style={{ display: "inline" }}>Sur l&apos;écran d&apos;accueil</b>.</span>
        )}
      </div>
      {evt && <button className="btn btn-sm btn-primary" type="button" onClick={install}>Installer</button>}
      <button className="icon-close" type="button" aria-label="Masquer" onClick={dismiss}><IconX size={16} /></button>
    </div>
  );
}
