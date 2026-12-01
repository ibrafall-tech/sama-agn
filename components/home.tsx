"use client";
import Link from "next/link";
import { dateKey, longDate } from "@/lib/time";
import type { Me, MyMeal } from "@/lib/types";
import { usePoll } from "./api";
import { NameStep } from "./guest-meal";
import { IconChevron } from "./icons";
import { Brand, LoadingList, MealPill } from "./parts";
import { InstallBanner } from "./shell";

type MePayload = { me: Me | null; meals: MyMeal[] };

/** Home: the first time, a name. Every other time, the meals open right now. */
export function Home() {
  const { data, reload } = usePoll<MePayload>("/api/me", 15000);
  const today = dateKey();
  const meals = data?.meals ?? [];
  const open = meals.filter((m) => !m.closed && m.date >= today);
  const past = meals.filter((m) => (m.closed || m.date < today) && m.hasOrder);
  const first = data?.me?.name.split(" ")[0];

  return (
    <main className="page no-dock">
      <header className="topbar"><Brand /></header>

      <div className="hello">
        <h1 className="h1">{first ? <>Bonjour <em>{first}</em></> : "Bienvenue"}</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {first ? "Touchez un repas pour choisir votre plat." : "Les repas commandés ensemble, sans papier ni liste à faire tourner."}
        </p>
      </div>

      {!data ? (
        <LoadingList />
      ) : !data.me ? (
        <NameStep onDone={reload} />
      ) : (
        <>
          <InstallBanner />
          {open.length === 0 ? (
            <div className="card empty">
              <div className="empty-art" aria-hidden><i /></div>
              <h2 className="h2">Pas de repas en ce moment</h2>
              <p className="muted">Quand l&apos;organisateur prépare un repas, il apparaît ici. Il suffira de toucher et de choisir.</p>
            </div>
          ) : (
            <section className="section">
              <h2 className="section-title">Repas du moment</h2>
              <div className="stack" style={{ gap: 10 }}>{open.map((m) => <MealRow key={m.slug} meal={m} today={today} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section className="section">
              <h2 className="section-title">Vos repas passés</h2>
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
  const open = !meal.closed && meal.date >= today;
  return (
    <Link href={`/r/${meal.slug}`} className="meal-row">
      <div className="meal-row-main">
        <MealPill meal={meal} today={today} />
        <b>{meal.title}</b>
        <span className="muted small cap">{longDate(meal.date)}{meal.restaurant ? ` · ${meal.restaurant}` : ""}</span>
        <span className={"small " + (meal.hasOrder ? "ok-text" : "muted")}>
          {meal.hasOrder ? "✓ Votre commande est envoyée" : open ? "Touchez pour choisir votre plat" : "Vous n'aviez pas commandé"}
        </span>
      </div>
      <IconChevron />
    </Link>
  );
}
