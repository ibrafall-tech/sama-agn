"use client";
import Link from "next/link";
import { dateKey, longDate } from "@/lib/time";
import type { MealListItem } from "@/lib/types";
import { api, usePoll } from "./api";
import { IconChevron, IconPlus } from "./icons";
import { Brand, ErrorCard, LoadingList, MealPill } from "./parts";
import { toast } from "./toast";

export function OrganizerList() {
  const { data, error } = usePoll<{ meals: MealListItem[] }>("/api/meals", 10000);
  const today = dateKey();
  const meals = data?.meals ?? [];
  const open = meals.filter((m) => !m.closed && m.date >= today);
  const past = meals.filter((m) => m.closed || m.date < today);

  async function leave() {
    await api("/api/organisateur", { method: "DELETE" }).catch(() => {});
    toast("Mode organisateur quitté sur ce téléphone");
    window.location.href = "/";
  }

  return (
    <main className="page">
      <header className="topbar"><Brand href="/gestion" /><span className="role-badge admin">Organisateur</span></header>
      <div className="hello">
        <h1 className="h1">Vos repas</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>Créez un repas, envoyez le lien, récupérez la commande groupée.</p>
      </div>

      {error?.status === 401 ? (
        <ErrorCard message="Ce téléphone n'est plus en mode organisateur." action={<Link className="btn btn-primary" href="/organisateur">Entrer le code</Link>} />
      ) : !data ? (
        <LoadingList />
      ) : meals.length === 0 ? (
        <div className="card empty">
          <div className="empty-art" aria-hidden><i /></div>
          <h2 className="h2">Aucun repas pour l&apos;instant</h2>
          <ol className="steps" aria-label="Comment ça marche">
            <li><b>1</b>Créez le repas et écrivez les plats du menu.</li>
            <li><b>2</b>Il apparaît tout de suite chez les collègues (et vous pouvez envoyer le lien sur WhatsApp).</li>
            <li><b>3</b>Chacun choisit ; vous envoyez une seule commande au restaurant.</li>
          </ol>
        </div>
      ) : (
        <>
          {open.length > 0 && (
            <section className="section" style={{ marginTop: 8 }}>
              <h2 className="section-title">En cours</h2>
              <div className="stack" style={{ gap: 10 }}>{open.map((m) => <Row key={m.id} meal={m} today={today} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section className="section">
              <h2 className="section-title">Terminés</h2>
              <div className="stack" style={{ gap: 10 }}>{past.map((m) => <Row key={m.id} meal={m} today={today} />)}</div>
            </section>
          )}
        </>
      )}

      <p className="footer-link"><button className="link-btn" style={{ color: "var(--muted)" }} type="button" onClick={leave}>Quitter le mode organisateur</button></p>

      <div className="dock">
        <div className="dock-inner">
          <Link className="btn btn-primary btn-lg btn-block" href="/gestion/nouveau"><IconPlus /> Nouveau repas</Link>
        </div>
      </div>
    </main>
  );
}

function Row({ meal, today }: { meal: MealListItem; today: string }) {
  return (
    <Link href={`/gestion/${meal.id}`} className="meal-row">
      <div className="meal-row-main">
        <MealPill meal={meal} today={today} />
        <b>{meal.title}</b>
        <span className="muted small cap">{longDate(meal.date)}{meal.restaurant ? ` · ${meal.restaurant}` : ""}</span>
        <span className="small"><b className="num">{meal.orders}</b> {meal.orders > 1 ? "personnes ont commandé" : meal.orders === 1 ? "personne a commandé" : "commande pour l'instant"}</span>
      </div>
      <IconChevron />
    </Link>
  );
}
