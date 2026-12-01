"use client";
import Link from "next/link";
import { platsOf } from "@/lib/day";
import { PLAT_LABEL, type DayMenu, type Extra, type Plat } from "@/lib/types";
import { vibrate } from "./api";
import { IconCheck } from "./icons";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="Sama Agn, accueil">
      <span className="logo-mark" aria-hidden><i /></span>
      Sama Agn
    </Link>
  );
}

/** The day's two dishes as two big cards: tap one, it is chosen. */
export function PlatChoice({ menu, value, onChange }: { menu: DayMenu; value: Plat | null; onChange: (p: Plat) => void }) {
  return (
    <div className="dishes" role="radiogroup" aria-label="Votre plat">
      {platsOf(menu).map((p) => (
        <button key={p} type="button" role="radio" aria-checked={value === p} className={"dish plat" + (value === p ? " on" : "")}
          onClick={() => { vibrate(10); onChange(p); }}>
          <span className="radio" aria-hidden><i /></span>
          <span className="dish-main">
            <span className="dish-kind">{PLAT_LABEL[p]}</span>
            <span className="dish-name">{menu[p]}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Optional extras: tap to add, tap again to remove. */
export function ExtrasChoice({ extras, value, onChange }: { extras: Extra[]; value: string[]; onChange: (ids: string[]) => void }) {
  if (!extras.length) return null;
  return (
    <div className="extras" role="group" aria-label="En plus, si vous voulez">
      {extras.map((e) => {
        const on = value.includes(e.id);
        return (
          <button key={e.id} type="button" role="checkbox" aria-checked={on} className={"extra" + (on ? " on" : "")}
            onClick={() => { vibrate(8); onChange(on ? value.filter((x) => x !== e.id) : [...value, e.id]); }}>
            <span className="tick" aria-hidden>{on && <IconCheck size={14} />}</span>
            {e.name}
          </button>
        );
      })}
    </div>
  );
}

export function LoadingList() {
  return (
    <div className="stack" aria-busy="true" aria-label="Chargement">
      <div className="skeleton" style={{ height: 132 }} />
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  );
}

export function ErrorCard({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="card empty">
      <div className="empty-art" aria-hidden><i /></div>
      <p style={{ fontWeight: 600 }}>{message}</p>
      {action}
    </div>
  );
}
