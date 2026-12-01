"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatPrice, parseMenuText } from "@/lib/menu";
import { addDays, dateKey, longDate } from "@/lib/time";
import { CATEGORIES, type AdminMealPayload, type Category, type HistoryPayload, type Meal } from "@/lib/types";
import { api } from "./api";
import { IconBack, IconPlus, IconX } from "./icons";
import { LoadingList } from "./parts";
import { toast } from "./toast";

type Row = { key: string; id?: string; name: string; price: string; category: Category };
const newKey = () => Math.random().toString(36).slice(2);
const weekday = (key: string) => new Date(key + "T12:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long" });
const defaultTitle = (date: string) => `Repas de ${weekday(date)}`;

/** Create a meal (no id) or edit one. */
export function MealEditor({ id }: { id?: string }) {
  const router = useRouter();
  const today = dateKey();
  const [loaded, setLoaded] = useState(!id);
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [date, setDate] = useState(today);
  const [restaurant, setRestaurant] = useState("");
  const [deadline, setDeadline] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(!id);
  const [history, setHistory] = useState<HistoryPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState(0);

  useEffect(() => {
    api<HistoryPayload>(`/api/history${id ? `?exclude=${id}` : ""}`).then(setHistory).catch(() => {});
    if (!id) return;
    api<AdminMealPayload>(`/api/meals/${id}`)
      .then((d) => {
        setTitle(d.meal.title);
        setTitleTouched(true);
        setDate(d.meal.date);
        setRestaurant(d.meal.restaurant);
        setDeadline(d.meal.deadline);
        setRows(d.dishes.map((x) => ({ key: x.id, id: x.id, name: x.name, price: String(x.price), category: x.category })));
        setOrders(d.orders.length);
        setShowPaste(false);
        setLoaded(true);
      })
      .catch((e) => toast((e as Error).message));
  }, [id]);

  const shownTitle = titleTouched ? title : defaultTitle(date);
  const present = useMemo(() => new Set(rows.map((r) => r.name.trim().toLowerCase())), [rows]);
  const suggestions = (history?.suggestions ?? []).filter((s) => !present.has(s.name.toLowerCase())).slice(0, 16);
  const valid = rows.filter((r) => r.name.trim()).length;

  function add(items: { name: string; price: number; category: Category }[]) {
    const fresh = items.filter((i) => !present.has(i.name.toLowerCase()));
    setRows((r) => [...r, ...fresh.map((i) => ({ key: newKey(), name: i.name, price: i.price ? String(i.price) : "", category: i.category }))]);
    return fresh.length;
  }
  function importPaste() {
    const parsed = parseMenuText(paste);
    if (!parsed.length) return toast("Aucun plat reconnu. Mettez un plat par ligne, avec son prix.");
    const n = add(parsed);
    setPaste("");
    setShowPaste(false);
    toast(`${n} plat${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""}. Vérifiez les prix.`);
  }
  function reusePrevious() {
    const p = history?.previous;
    if (!p) return;
    setRows(p.dishes.map((d) => ({ key: newKey(), name: d.name, price: String(d.price), category: d.category })));
    if (!restaurant) setRestaurant(p.restaurant);
    if (!deadline && p.deadline) setDeadline(p.deadline);
    toast("Menu repris. Ajustez-le si besoin.");
  }
  const edit = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function save() {
    const dishes = rows.filter((r) => r.name.trim()).map((r) => ({ id: r.id, name: r.name.trim(), price: Number(r.price) || 0, category: r.category }));
    if (!dishes.length) return toast("Ajoutez au moins un plat");
    setSaving(true);
    try {
      const body = { title: shownTitle.trim(), restaurant: restaurant.trim(), date, deadline, dishes };
      if (id) {
        await api(`/api/meals/${id}`, { method: "PUT", json: body });
        toast("Repas enregistré");
        router.push(`/gestion/${id}`);
      } else {
        const { meal } = await api<{ meal: Meal }>("/api/meals", { method: "POST", json: body });
        router.push(`/gestion/${meal.id}?nouveau=1`);
      }
    } catch (e) {
      toast((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <Link className="back" href={id ? `/gestion/${id}` : "/gestion"}><IconBack /> {id ? "Le repas" : "Vos repas"}</Link>
      </header>
      <div className="hello">
        <h1 className="h1">{id ? "Modifier le repas" : "Nouveau repas"}</h1>
        {id && orders > 0 && <p className="muted small" style={{ margin: "6px 0 0" }}>{orders} personne{orders > 1 ? "s ont" : " a"} déjà commandé : leurs choix sont gardés tels quels.</p>}
      </div>

      {!loaded ? <LoadingList /> : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="card stack">
            <div className="field">
              Quand&nbsp;?
              <div className="chips-row">
                {[today, addDays(today, 1), addDays(today, 2)].map((d, i) => (
                  <button key={d} type="button" className={"chip" + (date === d ? " chip-on" : "")} onClick={() => setDate(d)}>
                    {i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : <span className="cap">{weekday(d)}</span>}
                  </button>
                ))}
                <label className="chip chip-date">
                  <span className="sr">Autre date</span>
                  <input type="date" value={date} min={today} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Autre date" />
                </label>
              </div>
              <span className="muted small cap" style={{ fontWeight: 500 }}>{longDate(date)}</span>
            </div>
            <label className="field">
              Nom du repas
              <input className="input" value={shownTitle} maxLength={60} onChange={(e) => { setTitleTouched(true); setTitle(e.target.value); }} />
            </label>
            <label className="field">
              Restaurant
              <input className="input" value={restaurant} maxLength={80} placeholder="Ex. Chez Fatou" autoCapitalize="words" onChange={(e) => setRestaurant(e.target.value)} />
            </label>
            <label className="field">
              <span>Heure limite <span className="muted" style={{ fontWeight: 500 }}>(facultatif)</span></span>
              <input className="input" type="time" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </label>
          </div>

          <div className="card stack">
            <div className="spread">
              <h2 className="h2">Coller le menu reçu</h2>
              {!showPaste && <button className="link-btn" type="button" onClick={() => setShowPaste(true)}>Ouvrir</button>}
            </div>
            {showPaste ? (
              <>
                <p className="muted small" style={{ margin: 0 }}>Copiez le message du restaurant (WhatsApp, SMS) et collez-le ici : un plat par ligne, le prix à la fin.</p>
                <textarea className="input" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)}
                  placeholder={"Thiéboudienne 2500\nYassa poulet - 2 000 F\nMafé : 2000\n\nBoissons :\nBissap 500"} />
                <button className="btn btn-primary btn-block" type="button" disabled={!paste.trim()} onClick={importPaste}>Ajouter ces plats</button>
              </>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>Le plus rapide quand le restaurant envoie son menu par message.</p>
            )}
          </div>

          {(history?.previous && !rows.length) || suggestions.length > 0 ? (
            <div className="stack">
              {history?.previous && !rows.length && (
                <button className="btn btn-sun btn-block" type="button" onClick={reusePrevious}>Reprendre le menu « {history.previous.title} »</button>
              )}
              {suggestions.length > 0 && (
                <>
                  <h3 className="section-title" style={{ margin: 0 }}>Déjà servis, un geste pour ajouter</h3>
                  <div className="row" style={{ gap: 6 }}>
                    {suggestions.map((s) => (
                      <button key={s.name} className="chip" type="button" onClick={() => add([s])}>
                        + {s.name} <span className="muted num">{formatPrice(s.price)}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : null}

          <section className="stack">
            <div className="spread">
              <h2 className="h2">Le menu · {valid} plat{valid > 1 ? "s" : ""}</h2>
              {rows.length > 0 && <button className="link-btn" style={{ color: "var(--muted)" }} type="button" onClick={() => setRows([])}>Tout effacer</button>}
            </div>
            {rows.map((r, i) => (
              <div key={r.key} className="dish-edit">
                <div className="editor-row">
                  <input className="input input-sm" aria-label="Nom du plat" value={r.name} maxLength={80} placeholder="Nom du plat" autoCapitalize="sentences"
                    onChange={(e) => edit(i, { name: e.target.value })} />
                  <button className="icon-btn" type="button" aria-label={`Supprimer ${r.name || "ce plat"}`} onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><IconX /></button>
                  <div className="editor-sub">
                    <label className="price-field">
                      <input className="input input-sm num" aria-label="Prix en francs CFA" inputMode="numeric" pattern="[0-9]*" value={r.price} placeholder="Prix"
                        onChange={(e) => edit(i, { price: e.target.value.replace(/\D/g, "").slice(0, 7) })} />
                      <span aria-hidden>F</span>
                    </label>
                    <select className="input input-sm" aria-label="Catégorie" value={r.category} onChange={(e) => edit(i, { category: e.target.value as Category })}>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
            <button className="btn btn-block" type="button" onClick={() => setRows((r) => [...r, { key: newKey(), name: "", price: "", category: "Plat" }])}><IconPlus /> Ajouter un plat</button>
          </section>
        </div>
      )}

      {loaded && valid > 0 && (
        <div className="dock">
          <div className="dock-inner">
            <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving || !valid} onClick={save}>
              {saving ? "Enregistrement…" : !valid ? "Ajoutez au moins un plat" : (
                <>
                  <span>{id ? "Enregistrer" : "Créer le repas"}</span>
                  <span className="btn-pill num">{valid} plat{valid > 1 ? "s" : ""}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
