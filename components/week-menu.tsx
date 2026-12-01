"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { tidyName, WEEKDAYS } from "@/lib/day";
import type { DayMenu, WeekPayload } from "@/lib/types";
import { api } from "./api";
import { IconBack, IconPlus, IconX } from "./icons";
import { ErrorCard, LoadingList } from "./parts";
import { toast } from "./toast";

type ExtraRow = { key: string; id?: string; name: string };
const newKey = () => Math.random().toString(36).slice(2);

/** Monday to Friday, two dishes each, the same every week. Extras are offered every day. */
export function WeekMenu() {
  const router = useRouter();
  const [days, setDays] = useState<DayMenu[] | null>(null);
  const [extras, setExtras] = useState<ExtraRow[]>([]);
  const [newExtra, setNewExtra] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const extraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<WeekPayload>("/api/gestion/menu")
      .then((d) => {
        setDays(d.days);
        setExtras(d.extras.map((e) => ({ key: e.id, id: e.id, name: e.name })));
      })
      .catch((e) => setErr((e as Error).message));
  }, []);

  const setDay = (weekday: number, patch: Partial<DayMenu>) =>
    setDays((all) => all && all.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));

  function addExtra(e: React.FormEvent) {
    e.preventDefault();
    const name = tidyName(newExtra);
    if (!name) return;
    if (extras.some((x) => x.name.toLowerCase() === name.toLowerCase())) toast("Déjà dans la liste");
    else setExtras((x) => [...x, { key: newKey(), name }]);
    setNewExtra("");
    extraRef.current?.focus();
  }

  async function save() {
    if (!days) return;
    setSaving(true);
    try {
      await api("/api/gestion/menu", { method: "PUT", json: { days, extras: extras.map(({ id, name }) => ({ id, name })) } });
      toast("Menu enregistré");
      router.push("/gestion");
    } catch (e) {
      toast((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <Link className="back" href="/gestion"><IconBack /> Aujourd&apos;hui</Link>
      </header>
      <div className="hello">
        <h1 className="h1">Menu de la semaine</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>Le même chaque semaine. Laissez une case vide si ce plat n&apos;est pas servi ce jour-là.</p>
      </div>

      {err ? <ErrorCard message={err} /> : !days ? <LoadingList /> : (
        <div className="stack" style={{ gap: 14 }}>
          {days.map((d) => (
            <section key={d.weekday} className="card stack day-card" aria-label={WEEKDAYS[d.weekday - 1]}>
              <h2 className="h2">{WEEKDAYS[d.weekday - 1]}</h2>
              <label className="field">
                Plat sénégalais
                <input className="input" value={d.senegalais} maxLength={80} placeholder="Ex. Thiéboudienne" autoCapitalize="sentences"
                  onChange={(e) => setDay(d.weekday, { senegalais: e.target.value })} />
              </label>
              <label className="field">
                Plat européen
                <input className="input" value={d.europeen} maxLength={80} placeholder="Ex. Poulet frites" autoCapitalize="sentences"
                  onChange={(e) => setDay(d.weekday, { europeen: e.target.value })} />
              </label>
            </section>
          ))}

          <section className="card stack section" aria-label="En plus">
            <div>
              <h2 className="h2">En plus <span className="muted" style={{ fontWeight: 600 }}>(facultatif)</span></h2>
              <p className="muted small" style={{ margin: "4px 0 0" }}>Boissons, dessert… proposés tous les jours en plus du plat.</p>
            </div>
            <form className="add-dish" onSubmit={addExtra}>
              <input ref={extraRef} className="input" value={newExtra} maxLength={60} placeholder="Ex. Bissap" autoCapitalize="sentences"
                enterKeyHint="done" aria-label="Ajouter un extra" onChange={(e) => setNewExtra(e.target.value)} />
              <button className="btn btn-primary" type="submit" disabled={!newExtra.trim()}><IconPlus /> Ajouter</button>
            </form>
            {extras.length > 0 && (
              <div className="extras">
                {extras.map((x) => (
                  <span key={x.key} className="extra on removable">
                    {x.name}
                    <button type="button" aria-label={`Retirer ${x.name}`} onClick={() => setExtras((all) => all.filter((y) => y.key !== x.key))}><IconX size={14} /></button>
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {days && (
        <div className="dock">
          <div className="dock-inner">
            <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving} onClick={save}>{saving ? "Enregistrement…" : "Enregistrer le menu"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
