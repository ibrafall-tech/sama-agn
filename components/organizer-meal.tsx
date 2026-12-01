"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { detailText, formatPrice, inviteText, linesLabel, restaurantText, summarize } from "@/lib/menu";
import { longDate } from "@/lib/time";
import type { AdminMealPayload, Order } from "@/lib/types";
import { api, copyText, shareText, usePoll, vibrate } from "./api";
import { IconBack, IconCheck, IconCopy, IconDownload, IconEdit, IconLock, IconPlus, IconPrint, IconRefresh, IconWhatsApp, IconX } from "./icons";
import { cartTotal, DishPicker, ErrorCard, LoadingList, MealCard, type Cart } from "./parts";
import { closeOnBackdrop } from "./shell";
import { toast } from "./toast";

/** "Payé" ticks, kept on the organizer's phone only. */
function usePaid(mealId: string) {
  const key = `sa:paid:${mealId}`;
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

export function OrganizerMeal({ id }: { id: string }) {
  const router = useRouter();
  const fresh = useSearchParams().get("nouveau") === "1";
  const { data, error, reload } = usePoll<AdminMealPayload>(`/api/meals/${id}`, 5000);
  const [tab, setTab] = useState<"resto" | "personnes">("resto");
  const [editing, setEditing] = useState<Order | "new" | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [confirmMeal, setConfirmMeal] = useState(false);
  const [confirmCode, setConfirmCode] = useState(false);
  const paid = usePaid(id);

  if (!data) {
    return (
      <main className="page">
        <header className="topbar"><Link className="back" href="/gestion"><IconBack /> Vos repas</Link></header>
        <div style={{ marginTop: 16 }}>
          {error ? <ErrorCard message={error.status === 401 ? "Ce téléphone n'est plus en mode organisateur." : error.message}
            action={<Link className="btn btn-primary" href={error.status === 401 ? "/organisateur" : "/gestion"}>{error.status === 401 ? "Entrer le code" : "Retour"}</Link>} /> : <LoadingList />}
        </div>
      </main>
    );
  }

  const { meal, orders } = data;
  const { dishes, people, total, items } = summarize(orders);
  const url = typeof window !== "undefined" ? `${window.location.origin}/r/${meal.slug}` : `/r/${meal.slug}`;
  const invite = inviteText(meal, url, meal.code);
  const paidCount = people.filter((p) => paid.has(p.id)).length;

  async function setClosed(closed: boolean) {
    try {
      await api(`/api/meals/${id}`, { method: "PATCH", json: { closed } });
      vibrate(20);
      toast(closed ? "Commandes fermées. Envoyez maintenant la commande au restaurant." : "Commandes rouvertes");
      if (closed) setTab("resto");
      reload();
    } catch (e) { toast((e as Error).message); }
  }
  async function copyInvite() {
    toast((await copyText(invite)) ? "Message copié. Collez-le dans WhatsApp." : "Copie impossible sur ce téléphone");
  }
  async function newCode() {
    try {
      await api(`/api/meals/${id}/code`, { method: "POST" });
      setConfirmCode(false);
      toast("Nouveau code créé. Ceux qui sont déjà entrés gardent l'accès.");
      reload();
    } catch (e) { toast((e as Error).message); }
  }
  async function removeOrder(o: Order) {
    try {
      await api(`/api/meals/${id}/orders?personId=${encodeURIComponent(o.personId)}`, { method: "DELETE" });
      toast(`Commande de ${o.name} retirée`);
      setConfirmDel(null);
      reload();
    } catch (e) { toast((e as Error).message); }
  }
  async function removeMeal() {
    try {
      await api(`/api/meals/${id}`, { method: "DELETE" });
      toast("Repas supprimé");
      router.push("/gestion");
    } catch (e) { toast((e as Error).message); }
  }

  // One obvious next step at the bottom. With no orders yet, the invitation card above is the next step.
  const dock = meal.closed
    ? orders.length ? { label: "Envoyer au restaurant", icon: <IconWhatsApp />, run: () => shareText(restaurantText(meal, orders), meal.title) } : null
    : orders.length ? { label: "Fermer les commandes", icon: <IconLock />, run: () => setClosed(true) } : null;

  return (
    <main className="page">
      <header className="topbar">
        <Link className="back" href="/gestion"><IconBack /> Vos repas</Link>
        <Link className="btn btn-sm" href={`/gestion/${id}/modifier`}><IconEdit size={18} /> Modifier</Link>
      </header>

      <div style={{ marginTop: 12 }}>
        <MealCard meal={meal} today={data.today} />
      </div>

      {!meal.closed && (
        <section className={"card share section" + (fresh && !orders.length ? " share-fresh" : "")} aria-label="Inviter">
          {fresh && !orders.length && <p className="share-hello"><IconCheck size={18} /> Le repas est prêt. Envoyez l&apos;invitation :</p>}
          <div className="spread" style={{ alignItems: "flex-start" }}>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2">Inviter les collègues</h2>
              <p className="muted small share-url">{url.replace(/^https?:\/\//, "")}</p>
            </div>
            <div className="share-code" aria-label={`Code ${meal.code.split("").join(" ")}`}>
              <span className="muted small">Code</span>
              <b className="num">{meal.code}</b>
            </div>
          </div>
          <button className="btn btn-primary btn-block" type="button" onClick={() => shareText(invite, meal.title)}><IconWhatsApp /> Envoyer l&apos;invitation</button>
          {confirmCode ? (
            <div className="confirm-box">
              <p style={{ margin: 0 }}>Créer un nouveau code ? L&apos;ancien ne marchera plus pour les nouveaux venus.</p>
              <div className="row">
                <button className="btn btn-sm btn-primary" type="button" onClick={newCode}>Oui, nouveau code</button>
                <button className="btn btn-sm" type="button" onClick={() => setConfirmCode(false)}>Annuler</button>
              </div>
            </div>
          ) : (
            <div className="share-tools">
              <button className="btn btn-sm" type="button" onClick={copyInvite}><IconCopy size={18} /> Copier le message</button>
              <button className="btn btn-sm btn-ghost" type="button" onClick={() => setConfirmCode(true)}><IconRefresh size={16} /> Changer le code</button>
            </div>
          )}
        </section>
      )}

      {!orders.length ? (
        <div className="card empty section">
          <h2 className="h2">Personne n&apos;a encore commandé</h2>
          <p className="muted">Dès qu&apos;un collègue valide, son choix apparaît ici tout seul.</p>
        </div>
      ) : (
        <div className="stack section" style={{ gap: 14 }}>
          <div className="tiles">
            <div className="tile main"><b className="num">{formatPrice(total)}</b><span>au total</span></div>
            <div className="tile"><b className="num">{people.length}</b><span>personne{people.length > 1 ? "s" : ""}</span></div>
            <div className="tile"><b className="num">{items}</b><span>article{items > 1 ? "s" : ""}</span></div>
          </div>

          <div className="seg" role="group" aria-label="Affichage">
            <button type="button" aria-pressed={tab === "resto"} onClick={() => setTab("resto")}>Pour le restaurant</button>
            <button type="button" aria-pressed={tab === "personnes"} onClick={() => setTab("personnes")}>Par personne</button>
          </div>

          {tab === "resto" ? (
            <section aria-label="Commande groupée pour le restaurant">
              <div className="list">
                {dishes.map((d) => (
                  <div className="li" key={d.name + d.price}>
                    <span className="li-qty num">{d.qty}</span>
                    <div className="li-main"><b>{d.name}</b><small className="num">{formatPrice(d.price)} l&apos;unité</small></div>
                    <span className="li-amount num">{formatPrice(d.amount)}</span>
                  </div>
                ))}
              </div>
              <button className="btn btn-block" style={{ marginTop: 10 }} type="button" onClick={() => shareText(restaurantText(meal, orders), meal.title)}><IconWhatsApp /> Envoyer cette commande</button>
            </section>
          ) : (
            <section aria-label="Par personne">
              <div className="list">
                {people.map((o) => (
                  <div className={"li" + (paid.has(o.id) ? " handed" : "")} key={o.id}>
                    <button className="check" type="button" role="checkbox" aria-checked={paid.has(o.id)} aria-label={`${o.name} a payé`} onClick={() => paid.toggle(o.id)}>
                      <i>{paid.has(o.id) && <IconCheck size={16} />}</i>
                    </button>
                    <div className="li-main">
                      <b>{o.name}</b>
                      <small>{linesLabel(o)}</small>
                      {o.note && <small className="note">« {o.note} »</small>}
                      <span className="li-actions">
                        <button className="link-btn small" type="button" onClick={() => { setConfirmDel(null); setEditing(o); }}>Modifier</button>
                        {confirmDel === o.id ? (
                          <>
                            <button className="link-btn small" style={{ color: "var(--danger)" }} type="button" onClick={() => removeOrder(o)}>Oui, retirer</button>
                            <button className="link-btn small" style={{ color: "var(--muted)" }} type="button" onClick={() => setConfirmDel(null)}>Non</button>
                          </>
                        ) : (
                          <button className="link-btn small" style={{ color: "var(--muted)" }} type="button" onClick={() => setConfirmDel(o.id)}>Retirer</button>
                        )}
                      </span>
                    </div>
                    <span className="li-amount num">{formatPrice(o.total)}</span>
                  </div>
                ))}
              </div>
              <p className="muted small">Cochez quand la personne a payé · {paidCount}/{people.length} payé{paidCount > 1 ? "s" : ""}</p>
              <button className="btn btn-block" type="button" onClick={() => shareText(detailText(meal, orders), meal.title)}><IconWhatsApp /> Envoyer la liste par personne</button>
            </section>
          )}
        </div>
      )}

      <div className="actions-grid section">
        <button className="btn btn-tool" type="button" onClick={() => setEditing("new")}><IconPlus /> Ajouter</button>
        <button className="btn btn-tool" type="button" onClick={() => window.print()} disabled={!orders.length}><IconPrint /> Imprimer</button>
        <a className={"btn btn-tool" + (orders.length ? "" : " is-disabled")} href={orders.length ? `/api/meals/${id}/export` : undefined} aria-disabled={!orders.length}><IconDownload /> Excel</a>
        <button className="btn btn-tool" type="button" onClick={() => setClosed(!meal.closed)}><IconLock /> {meal.closed ? "Rouvrir" : "Fermer"}</button>
      </div>

      <div className="danger-zone section">
        {confirmMeal ? (
          <div className="stack" style={{ gap: 8 }}>
            <p style={{ margin: 0, fontWeight: 600 }}>Supprimer « {meal.title} » et ses {orders.length} commande{orders.length > 1 ? "s" : ""} ? C&apos;est définitif.</p>
            <div className="row">
              <button className="btn btn-sm btn-danger" type="button" onClick={removeMeal}>Oui, supprimer</button>
              <button className="btn btn-sm" type="button" onClick={() => setConfirmMeal(false)}>Annuler</button>
            </div>
          </div>
        ) : (
          <button className="link-btn small" style={{ color: "var(--muted)" }} type="button" onClick={() => setConfirmMeal(true)}>Supprimer ce repas</button>
        )}
      </div>

      <PrintSheet data={data} />

      {dock && (
        <div className="dock">
          <div className="dock-inner">
            <button className="btn btn-primary btn-lg btn-block" type="button" onClick={dock.run}>{dock.icon} {dock.label}</button>
          </div>
        </div>
      )}

      {editing && <OrderDialog data={data} order={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </main>
  );
}

function PrintSheet({ data }: { data: AdminMealPayload }) {
  const { dishes, people, total } = summarize(data.orders);
  return (
    <div className="print-only">
      <h2>{data.meal.title} · {longDate(data.meal.date)}</h2>
      <p>{data.meal.restaurant}</p>
      <h3>Commande groupée</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {dishes.map((d) => <tr key={d.name + d.price}><td style={{ padding: 4, width: 40 }}><b>{d.qty}×</b></td><td>{d.name}</td><td style={{ textAlign: "right" }}>{formatPrice(d.amount)}</td></tr>)}
      </tbody></table>
      <h3>Par personne</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {people.map((o) => <tr key={o.id} style={{ borderBottom: "1px dotted #999" }}><td style={{ padding: 4 }}>☐ <b>{o.name}</b></td><td>{linesLabel(o)}{o.note ? ` (${o.note})` : ""}</td><td style={{ textAlign: "right" }}>{formatPrice(o.total)}</td></tr>)}
      </tbody></table>
      <h3 style={{ textAlign: "right" }}>Total : {formatPrice(total)}</h3>
    </div>
  );
}

function OrderDialog({ data, order, onClose, onSaved }: { data: AdminMealPayload; order: Order | null; onClose: () => void; onSaved: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(order?.name ?? "");
  const [note, setNote] = useState(order?.note ?? "");
  const [cart, setCart] = useState<Cart>(() => Object.fromEntries((order?.lines ?? []).map((l) => [l.dishId, l.qty])));
  const [saving, setSaving] = useState(false);
  const { total, items } = cartTotal(data.dishes, cart);

  useEffect(() => { ref.current?.showModal(); }, []);

  async function save() {
    if (name.trim().length < 2) {
      toast("Écrivez d'abord le prénom et le nom");
      nameRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await api(`/api/meals/${data.meal.id}/orders`, {
        method: "PUT",
        json: { personId: order?.personId, name: name.trim(), note: note.trim(), items: Object.entries(cart).map(([dishId, qty]) => ({ dishId, qty })) },
      });
      toast(items ? `Commande de ${name.trim()} enregistrée` : "Commande retirée");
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
        <DishPicker dishes={data.dishes} cart={cart} onChange={setCart} />
        <label className="field">
          Précision
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Facultatif" />
        </label>
        <div className="sheet-foot">
          <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving || (!items && !order)} onClick={save}>
            {saving ? "Enregistrement…" : items ? <><span>Enregistrer <span className="num">({items})</span></span><span className="btn-pill num">{formatPrice(total)}</span></> : "Retirer la commande"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
