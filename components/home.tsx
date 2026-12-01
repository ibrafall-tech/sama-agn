"use client";
import Link from "next/link";
import { formatPrice } from "@/lib/menu";
import { dateKey, longDate } from "@/lib/time";
import type { Me, MyMeal } from "@/lib/types";
import { usePoll } from "./api";
import { IconChevron } from "./icons";
import { Brand, LoadingList, MealPill } from "./parts";
import { InstallBanner } from "./shell";

type MePayload = { me: Me | null; meals: MyMeal[] };

/** Home of the installed app: your meals, or how to join one. */
export function Home() {
  const { data } = usePoll<MePayload>("/api/me", 15000);
  const today = dateKey();
  const meals = data?.meals ?? [];
  const open = meals.filter((m) => !m.closed && m.date >= today);
  const past = meals.filter((m) => m.closed || m.date < today);
  const first = data?.me?.name.split(" ")[0];

  return (
    <main className="page no-dock">
      <header className="topbar"><Brand /></header>

      <div className="hello">
        <h1 className="h1">{first ? <>Bonjour <em>{first}</em></> : "Bienvenue"}</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>Les repas commandés ensemble, sans papier ni liste à faire tourner.</p>
      </div>

      <InstallBanner />

      {!data ? (
        <LoadingList />
      ) : meals.length === 0 ? (
        <div className="card empty">
          <div className="empty-art" aria-hidden><i /></div>
          <h2 className="h2">Ouvrez le lien reçu sur WhatsApp</h2>
          <p className="muted">Quand un repas est organisé, l&apos;organisateur envoie un lien et un code à 4 chiffres. Touchez le lien : tout se passe ici.</p>
        </div>
      ) : (
        <>
          {open.length > 0 && (
            <section className="section">
              <h2 className="section-title">En cours</h2>
              <div className="stack" style={{ gap: 10 }}>{open.map((m) => <MealRow key={m.slug} meal={m} today={today} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section className="section">
              <h2 className="section-title">Terminés</h2>
              <div className="stack" style={{ gap: 10 }}>{past.slice(0, 8).map((m) => <MealRow key={m.slug} meal={m} today={today} />)}</div>
            </section>
          )}
        </>
      )}

      <p className="footer-link">
        <Link href={data?.me?.admin ? "/gestion" : "/organisateur"}>{data?.me?.admin ? "Espace organisateur" : "Je suis l'organisateur"}</Link>
      </p>
    </main>
  );
}

function MealRow({ meal, today }: { meal: MyMeal; today: string }) {
  return (
    <Link href={`/r/${meal.slug}`} className="meal-row">
      <div className="meal-row-main">
        <MealPill meal={meal} today={today} />
        <b>{meal.title}</b>
        <span className="muted small cap">{longDate(meal.date)}{meal.restaurant ? ` · ${meal.restaurant}` : ""}</span>
        <span className={"small " + (meal.myTotal != null ? "ok-text" : "muted")}>
          {meal.myTotal != null ? `Votre commande : ${formatPrice(meal.myTotal)}` : "Vous n'avez pas encore choisi"}
        </span>
      </div>
      <IconChevron />
    </Link>
  );
}
