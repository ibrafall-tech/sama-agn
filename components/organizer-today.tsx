"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { orderLabel, platsOf, summarize } from "@/lib/day";
import { longDate } from "@/lib/time";
import { PLAT_LABEL, type AdminDayPayload, type DayOrder, type Plat } from "@/lib/types";
import { api, usePoll, vibrate } from "./api";
import { IconCheck, IconDownload, IconEdit, IconLock, IconPlus, IconPrint, IconX } from "./icons";
import { Brand, ErrorCard, ExtrasChoice, LoadingList, PlatChoice } from "./parts";
import { closeOnBackdrop } from "./shell";
import { toast } from "./toast";

/** "Servi" ticks while handing out, kept on the organizer's phone only. */
function useServed(date: string) {
  const key = `sa:servi:${date}`;
  const [set, setSet] = useState<Set<string>>(new Set());
  useEffect(() => {
    try { setSet(new Set(JSON.parse(localStorage.getItem(key) || "[]"))); } catch { setSet(new Set()); }
  }, [key]);
  const toggle = (id: string) => {
    setSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem(key, JSON.stringify([...next])); } catch {}
      return next;
    });
    vibrate(8);
  };
  return { has: (id: string) => set.has(id), toggle };
}

export function OrganizerToday() {
  const { data, error, reload } = usePoll<AdminDayPayload>("/api/gestion", 5000);
  const [tab, setTab] = useState<"resto" | "personnes">("resto");
  const [editing, setEditing] = useState<DayOrder | "new" | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const served = useServed(data?.today ?? "");

  async function leave() {
    await api("/api/organisateur", { method: "DELETE" }).catch(() => {});
    window.location.href = "/";
  }

  if (!data) {
    return (
      <main className="page">
        <header className="topbar"><Brand href="/gestion" /></header>
        <div style={{ marginTop: 16 }}>
          {error ? <ErrorCard message={error.status === 401 ? "Ce téléphone n'est plus en mode organisateur." : error.message}
            action={<Link className="btn btn-primary" href={error.status === 401 ? "/organisateur" : "/gestion"}>{error.status === 401 ? "Entrer le code" : "Réessayer"}</Link>} /> : <LoadingList />}
        </div>
      </main>
    );
  }

  const { menu, orders, closed, today } = data;
  const { plats, extras, people } = summarize(orders);
  const servedCount = people.filter((p) => served.has(p.personId)).length;

  async function setClosed(value: boolean) {
    try {
      await api("/api/gestion", { method: "PATCH", json: { closed: value } });
      vibrate(20);
      toast(value ? "Commandes fermées pour aujourd'hui" : "Commandes rouvertes");
      reload();
    } catch (e) { toast((e as Error).message); }
  }
  async function removeOrder(o: DayOrder) {
    try {
      await api(`/api/gestion/orders?personId=${encodeURIComponent(o.personId)}`, { method: "DELETE" });
      toast(`Commande de ${o.name} retirée`);
      setConfirmDel(null);
      reload();
    } catch (e) { toast((e as Error).message); }
  }

  return (
    <main className="page">
      <header className="topbar">
        <Brand href="/gestion" />
        <Link className="btn btn-sm" href="/gestion/menu"><IconEdit size={18} /> Menu de la semaine</Link>
      </header>

      <section className="card status section" aria-label="Aujourd'hui" style={{ marginTop: 12 }}>
        <div>
          <span className={"pill " + (!menu ? "pill-closed" : closed ? "pill-closed" : "pill-open")}>
            {!menu ? "Pas de repas" : closed ? "Commandes fermées" : "Commandes ouvertes"}
          </span>
          <h1 className="resto cap">{longDate(today)}</h1>
        </div>
        {menu && (
          <div className="today-menu">
            {platsOf(menu).map((p) => <p key={p}><span>{PLAT_LABEL[p]}</span><b>{menu[p]}</b></p>)}
          </div>
        )}
      </section>

      {!menu ? (
        <div className="card empty section">
          <h2 className="h2">Pas de menu aujourd&apos;hui</h2>
          <p className="muted">Le week-end, ou un jour sans plat dans le menu de la semaine.</p>
          <Link className="btn btn-primary" href="/gestion/menu">Remplir le menu de la semaine</Link>
        </div>
      ) : !orders.length ? (
        <div className="card empty section">
          <h2 className="h2">Personne n&apos;a encore commandé</h2>
          <p className="muted">Dès qu&apos;un collègue valide, son choix apparaît ici tout seul.</p>
        </div>
      ) : (
        <div className="stack section" style={{ gap: 14 }}>
          <div className="seg" role="group" aria-label="Affichage">
            <button type="button" aria-pressed={tab === "resto"} onClick={() => setTab("resto")}>Pour le restaurant</button>
            <button type="button" aria-pressed={tab === "personnes"} onClick={() => setTab("personnes")}>Par personne ({people.length})</button>
          </div>

          {tab === "resto" ? (
            <section aria-label="Commande pour le restaurant" className="list">
              {plats.map((p) => (
                <div className="li" key={p.plat}>
                  <span className="li-qty num">{p.qty}</span>
                  <div className="li-main"><b>{p.name}</b><small>{p.label}</small></div>
                </div>
              ))}
              {extras.map((e) => (
                <div className="li" key={e.name}>
                  <span className="li-qty num soft">{e.qty}</span>
                  <div className="li-main"><b>{e.name}</b></div>
                </div>
              ))}
            </section>
          ) : (
            <section aria-label="Par personne">
              <div className="list">
                {people.map((o) => (
                  <div className={"li" + (served.has(o.personId) ? " handed" : "")} key={o.personId}>
                    <button className="check" type="button" role="checkbox" aria-checked={served.has(o.personId)} aria-label={`${o.name} servi`} onClick={() => served.toggle(o.personId)}>
                      <i>{served.has(o.personId) && <IconCheck size={16} />}</i>
                    </button>
                    <div className="li-main">
                      <b>{o.name}</b>
                      <small>{orderLabel(o)}</small>
                      {o.note && <small className="note">« {o.note} »</small>}
                      <span className="li-actions">
                        <button className="link-btn small" type="button" onClick={() => { setConfirmDel(null); setEditing(o); }}>Modifier</button>
                        {confirmDel === o.personId ? (
                          <>
                            <button className="link-btn small" style={{ color: "var(--danger)" }} type="button" onClick={() => removeOrder(o)}>Oui, retirer</button>
                            <button className="link-btn small" style={{ color: "var(--muted)" }} type="button" onClick={() => setConfirmDel(null)}>Non</button>
                          </>
                        ) : (
                          <button className="link-btn small" style={{ color: "var(--muted)" }} type="button" onClick={() => setConfirmDel(o.personId)}>Retirer</button>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="muted small">Cochez au moment de servir · {servedCount}/{people.length} servi{servedCount > 1 ? "s" : ""}</p>
            </section>
          )}
        </div>
      )}

      {menu && (
        <div className="actions-grid section">
          <button className="btn btn-tool" type="button" onClick={() => setEditing("new")}><IconPlus /> Ajouter</button>
          <button className="btn btn-tool" type="button" onClick={() => window.print()} disabled={!orders.length}><IconPrint /> Imprimer</button>
          <a className={"btn btn-tool" + (orders.length ? "" : " is-disabled")} href={orders.length ? "/api/gestion/export" : undefined} aria-disabled={!orders.length}><IconDownload /> Excel</a>
          <button className="btn btn-tool" type="button" onClick={() => setClosed(!closed)}><IconLock /> {closed ? "Rouvrir" : "Fermer"}</button>
        </div>
      )}

      <p className="footer-link"><button className="link-btn" style={{ color: "var(--muted)" }} type="button" onClick={leave}>Quitter le mode organisateur</button></p>

      <PrintSheet data={data} />

      {menu && orders.length > 0 && (
        <div className="dock">
          <div className="dock-inner">
            {closed ? (
              <button className="btn btn-primary btn-lg btn-block" type="button" onClick={() => window.print()}><IconPrint /> Imprimer la feuille</button>
            ) : (
              <button className="btn btn-primary btn-lg btn-block" type="button" onClick={() => setClosed(true)}><IconLock /> Fermer les commandes</button>
            )}
          </div>
        </div>
      )}

      {editing && menu && <OrderDialog data={data} order={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </main>
  );
}

function PrintSheet({ data }: { data: AdminDayPayload }) {
  const { plats, extras, people } = summarize(data.orders);
  return (
    <div className="print-only">
      <h2 style={{ textTransform: "capitalize" }}>{longDate(data.today)}</h2>
      <h3>Pour le restaurant</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {plats.map((p) => <tr key={p.plat}><td style={{ padding: 4, width: 40 }}><b>{p.qty}×</b></td><td>{p.name} ({p.label.toLowerCase()})</td></tr>)}
        {extras.map((e) => <tr key={e.name}><td style={{ padding: 4, width: 40 }}><b>{e.qty}×</b></td><td>{e.name}</td></tr>)}
      </tbody></table>
      <h3>Par personne</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {people.map((o) => <tr key={o.personId} style={{ borderBottom: "1px dotted #999" }}><td style={{ padding: 4 }}>☐ <b>{o.name}</b></td><td>{orderLabel(o)}{o.note ? ` (${o.note})` : ""}</td></tr>)}
      </tbody></table>
      <h3 style={{ textAlign: "right" }}>{people.length} personne{people.length > 1 ? "s" : ""}</h3>
    </div>
  );
}

function OrderDialog({ data, order, onClose, onSaved }: { data: AdminDayPayload; order: DayOrder | null; onClose: () => void; onSaved: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(order?.name ?? "");
  const [plat, setPlat] = useState<Plat | null>(order?.plat ?? null);
  const [extras, setExtras] = useState<string[]>(() => data.extras.filter((e) => order?.extras.includes(e.name)).map((e) => e.id));
  const [note, setNote] = useState(order?.note ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => { ref.current?.showModal(); }, []);

  async function save() {
    if (name.trim().length < 2) {
      toast("Écrivez d'abord le prénom et le nom");
      nameRef.current?.focus();
      return;
    }
    if (!plat) return toast("Choisissez le plat");
    setSaving(true);
    try {
      await api("/api/gestion/orders", { method: "PUT", json: { personId: order?.personId, name: name.trim(), plat, extras, note: note.trim() } });
      toast(`Commande de ${name.trim()} enregistrée`);
      onSaved();
      ref.current?.close();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="cmd-titre" onClose={onClose} onClick={closeOnBackdrop}>
      <div className="sheet-body">
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2 className="h2" id="cmd-titre">{order ? `Commande de ${order.name}` : "Ajouter une commande"}</h2>
          <button className="icon-close" type="button" aria-label="Fermer" autoFocus onClick={() => ref.current?.close()}><IconX size={18} /></button>
        </div>
        {!order && <p className="muted small" style={{ margin: 0 }}>Pour quelqu&apos;un qui vous a donné son choix de vive voix.</p>}
        <label className="field">
          Prénom et nom
          <input ref={nameRef} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Ex. Moussa Ndiaye" autoCapitalize="words" />
        </label>
        <PlatChoice menu={data.menu!} value={plat} onChange={setPlat} />
        <ExtrasChoice extras={data.extras} value={extras} onChange={setExtras} />
        <label className="field">
          Précision
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Facultatif" />
        </label>
        <div className="sheet-foot">
          <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving || !plat} onClick={save}>
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
