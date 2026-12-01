"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/menu";
import { formatLeft, hhmm, longDate, minutesLeft } from "@/lib/time";
import { CATEGORIES, type Dish, type PublicMeal } from "@/lib/types";
import { vibrate } from "./api";
import { IconClock } from "./icons";

export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="Sama Agn, accueil">
      <span className="logo-mark" aria-hidden><i /></span>
      Sama Agn
    </Link>
  );
}

type MealLike = Pick<PublicMeal, "title" | "restaurant" | "date" | "deadline" | "closed">;

export function MealPill({ meal, today }: { meal: MealLike; today: string }) {
  const now = useNow();
  if (meal.closed) return <span className="pill pill-closed">Commandes fermées</span>;
  if (meal.date < today) return <span className="pill pill-closed">Repas passé</span>;
  const left = meal.date === today ? minutesLeft(meal.deadline, now) : null;
  if (left !== null && left <= 0) return <span className="pill pill-late">Heure limite passée</span>;
  return <span className="pill pill-open">Commandes ouvertes</span>;
}

/** The turquoise ticket: what, where, when, and how long is left. */
export function MealCard({ meal, today, children }: { meal: MealLike; today: string; children?: React.ReactNode }) {
  const now = useNow();
  const left = meal.date === today && !meal.closed ? minutesLeft(meal.deadline, now) : null;
  return (
    <section className="card status" aria-label="Le repas">
      <div className="status-top">
        <div>
          <MealPill meal={meal} today={today} />
          <h1 className="resto">{meal.title}</h1>
          <p className="status-sub cap">
            {longDate(meal.date)}
            {meal.restaurant ? ` · ${meal.restaurant}` : ""}
          </p>
        </div>
        {meal.deadline && !meal.closed && (
          <div className="deadline">
            <div className="row muted small" style={{ gap: 4, justifyContent: "flex-end" }}><IconClock /> avant</div>
            <b className="num">{hhmm(meal.deadline)}</b>
            {left !== null && left > 0 && <div className="muted small num">{formatLeft(left)}</div>}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

export type Cart = Record<string, number>;

/** Menu as big tap targets: tapping a dish adds one, the minus removes one. */
export function DishPicker({ dishes, cart, onChange, disabled }: { dishes: Dish[]; cart: Cart; onChange: (c: Cart) => void; disabled?: boolean }) {
  const groups = CATEGORIES.map((c) => [c, dishes.filter((d) => d.category === c)] as const).filter(([, l]) => l.length);
  const set = (id: string, q: number) => {
    const next = { ...cart };
    if (q <= 0) delete next[id];
    else next[id] = Math.min(q, 9);
    vibrate(8);
    onChange(next);
  };
  return (
    <div className="stack" style={{ gap: 20 }}>
      {groups.map(([cat, list]) => (
        <section key={cat}>
          {groups.length > 1 && <h2 className="section-title">{cat}s</h2>}
          <div className="dishes">
            {list.map((d) => {
              const q = cart[d.id] ?? 0;
              return (
                <div
                  key={d.id}
                  className={"dish" + (q ? " on" : "")}
                  role="button"
                  tabIndex={disabled ? -1 : 0}
                  aria-disabled={disabled || undefined}
                  aria-label={`${d.name}, ${d.price ? formatPrice(d.price) : "prix à voir"}${q ? `, ${q} choisi${q > 1 ? "s" : ""}` : ""}. Ajouter`}
                  onClick={() => !disabled && set(d.id, q + 1)}
                  onKeyDown={(e) => {
                    if (disabled) return;
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(d.id, q + 1); }
                    if (e.key === "Backspace" || e.key === "-") { e.preventDefault(); set(d.id, q - 1); }
                  }}
                >
                  <div className="dish-main">
                    <span className="dish-name">{d.name}</span>
                    <span className="dish-price num">{d.price ? formatPrice(d.price) : "Prix à voir"}</span>
                  </div>
                  {!disabled && (
                    <div className="qty">
                      {q > 0 && (
                        <>
                          <button className="qty-btn" type="button" aria-label={`Retirer un ${d.name}`}
                            onClick={(e) => { e.stopPropagation(); set(d.id, q - 1); }}>−</button>
                          <span className="qty-n num" aria-hidden>{q}</span>
                        </>
                      )}
                      <span className="qty-btn plus" aria-hidden>+</span>
                    </div>
                  )}
                  {disabled && q > 0 && <span className="qty-n num">{q}</span>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function cartTotal(dishes: Dish[], cart: Cart) {
  let total = 0;
  let items = 0;
  for (const d of dishes) {
    const q = cart[d.id] ?? 0;
    total += q * d.price;
    items += q;
  }
  return { total, items };
}

export function sameCart(a: Cart, b: Cart) {
  const ka = Object.keys(a).filter((k) => a[k] > 0);
  const kb = Object.keys(b).filter((k) => b[k] > 0);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}

export function LoadingList() {
  return (
    <div className="stack" aria-busy="true" aria-label="Chargement">
      <div className="skeleton" style={{ height: 132 }} />
      <div className="skeleton" />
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
