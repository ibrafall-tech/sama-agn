"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, linesLabel } from "@/lib/menu";
import type { GuestPayload, Order } from "@/lib/types";
import { api, usePoll, vibrate } from "./api";
import { IconCheck, IconX } from "./icons";
import { Brand, cartTotal, DishPicker, ErrorCard, LoadingList, MealCard, sameCart, type Cart } from "./parts";
import { closeOnBackdrop, InstallBanner } from "./shell";
import { toast } from "./toast";

const cartOf = (o: Order | null | undefined): Cart => Object.fromEntries((o?.lines ?? []).map((l) => [l.dishId, l.qty]));

export function GuestMeal({ slug }: { slug: string }) {
  const { data, error, online, reload } = usePoll<GuestPayload>(`/api/r/${slug}`, 8000);

  return (
    <main className="page guest">
      <header className="topbar">
        <Brand />
        {data?.me && <NameChip name={data.me.name} onChanged={reload} />}
      </header>

      {!data ? (
        error?.status === 404 ? (
          <ErrorCard message={error.message} />
        ) : error ? (
          <ErrorCard message={error.message} action={<button className="btn btn-primary" type="button" onClick={reload}>Réessayer</button>} />
        ) : (
          <div style={{ marginTop: 16 }}><LoadingList /></div>
        )
      ) : (
        <>
          {!online && <div className="banner" style={{ margin: "12px 0" }}>Pas de connexion internet. Reconnectez-vous pour envoyer votre choix.</div>}
          <div style={{ marginTop: 14 }}>
            <MealCard meal={data.meal} today={data.today}>
              {data.count > 0 && <p className="status-foot">{data.count} personne{data.count > 1 ? "s ont" : " a"} déjà commandé</p>}
            </MealCard>
          </div>

          {!data.me ? (
            <NameStep onDone={reload} />
          ) : !data.unlocked ? (
            <CodeStep slug={slug} name={data.me.name} onDone={reload} />
          ) : (
            <OrderStep data={data} slug={slug} reload={reload} />
          )}
        </>
      )}
    </main>
  );
}

/* ---------- step 1: first and last name, once ---------- */

function NameStep({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api("/api/me", { method: "POST", json: { name } });
      vibrate(20);
      onDone();
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="card step" onSubmit={submit}>
      <p className="step-count">Étape 1 sur 2</p>
      <h2 className="h2">Comment vous appelez-vous&nbsp;?</h2>
      <p className="muted" style={{ margin: 0 }}>Une seule fois. Ensuite, ce téléphone se souviendra de vous.</p>
      <label className="field">
        Prénom et nom
        <input
          className="input input-xl"
          autoFocus
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={60}
          placeholder="Ex. Awa Diop"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy || name.trim().length < 2}>
        {busy ? "Un instant…" : "Continuer"}
      </button>
    </form>
  );
}

/* ---------- step 2: the 4-digit code from the WhatsApp message ---------- */

function CodeStep({ slug, name, onDone }: { slug: string; name: string; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function check(value: string) {
    setErr("");
    setBusy(true);
    try {
      await api(`/api/r/${slug}/unlock`, { method: "POST", json: { code: value } });
      vibrate(25);
      onDone();
    } catch (e) {
      setErr((e as Error).message);
      setCode("");
      setShake(true);
      vibrate(60);
      setTimeout(() => setShake(false), 400);
      setBusy(false);
      ref.current?.focus();
    }
  }

  function change(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 4);
    setCode(digits);
    if (err) setErr("");
    if (digits.length === 4 && !busy) check(digits);
  }

  const first = name.split(" ")[0];
  return (
    <form className="card step" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) check(code); }}>
      <p className="step-count">Étape 2 sur 2</p>
      <h2 className="h2">Bonjour {first}, entrez le code</h2>
      <p className="muted" style={{ margin: 0 }}>Le code à 4 chiffres est dans le message de l&apos;organisateur, sous le lien.</p>
      <div className={"code" + (shake ? " shake" : "") + (busy ? " busy" : "")} onClick={() => ref.current?.focus()}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={"code-box" + (i === code.length && !busy ? " current" : "") + (code[i] ? " filled" : "")}>{code[i] ?? ""}</span>
        ))}
        <input
          ref={ref}
          className="code-input"
          aria-label="Code à 4 chiffres"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          autoFocus
          maxLength={4}
          value={code}
          disabled={busy}
          onChange={(e) => change(e.target.value)}
        />
      </div>
      {err ? <p className="err" role="alert" style={{ textAlign: "center" }}>{err}</p> : <p className="muted small" style={{ margin: 0, textAlign: "center" }}>{busy ? "Vérification…" : "Tapez les 4 chiffres, la suite s'ouvre toute seule."}</p>}
    </form>
  );
}

/* ---------- step 3: choose, validate, done ---------- */

function OrderStep({ data, slug, reload }: { data: GuestPayload; slug: string; reload: () => void }) {
  const [cart, setCart] = useState<Cart>({});
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const mine = data.myOrder;
  useEffect(() => {
    if (touched) return;
    setCart(cartOf(mine));
    setNote(mine?.note ?? "");
    if (mine?.note) setShowNote(true);
  }, [mine, touched]);

  const { total, items } = cartTotal(data.dishes, cart);
  const dirty = touched && (!sameCart(cart, cartOf(mine)) || note.trim() !== (mine?.note ?? ""));
  const closed = data.meal.closed || data.meal.date < data.today;
  const first = data.me?.name.split(" ")[0] ?? "";

  const change = (c: Cart) => { setTouched(true); setCart(c); };

  async function submit() {
    setSaving(true);
    try {
      await api(`/api/r/${slug}/order`, {
        method: "PUT",
        json: { note: note.trim(), items: Object.entries(cart).filter(([, q]) => q > 0).map(([dishId, qty]) => ({ dishId, qty })) },
      });
      vibrate(30);
      if (!items) toast("Commande retirée");
      setTouched(false);
      await reload();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const recap = useMemo(() => (mine ? linesLabel(mine) : ""), [mine]);

  if (closed) {
    return (
      <div className="section" ref={topRef}>
        {mine ? (
          <div className="card done-card">
            <span className="done-icon big"><IconCheck size={26} /></span>
            <div>
              <h2 className="h2">Votre commande est passée</h2>
              <p className="muted" style={{ margin: "4px 0 0" }}>{recap}{mine.note ? ` · « ${mine.note} »` : ""}</p>
              <p className="done-amount num">{formatPrice(mine.total)}</p>
            </div>
          </div>
        ) : (
          <ErrorCard message="Les commandes sont fermées. Si vous vouliez commander, voyez directement avec l'organisateur." />
        )}
        <div style={{ marginTop: 16 }}><InstallBanner /></div>
      </div>
    );
  }

  return (
    <>
      <div ref={topRef} />
      {mine && !dirty && (
        <div className="card done-card section">
          <span className="done-icon big"><IconCheck size={26} /></span>
          <div style={{ minWidth: 0 }}>
            <h2 className="h2">C&apos;est noté, {first}&nbsp;!</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>{recap}{mine.note ? ` · « ${mine.note} »` : ""}</p>
            <p className="done-amount num">{formatPrice(mine.total)}</p>
            <p className="muted small" style={{ margin: "6px 0 0" }}>Vous pouvez changer d&apos;avis tant que les commandes sont ouvertes.</p>
          </div>
        </div>
      )}

      <div className="section">
        <h2 className="h2" style={{ margin: "0 0 14px" }}>{mine ? "Changer ma commande" : "Touchez ce que vous voulez"}</h2>
        <DishPicker dishes={data.dishes} cart={cart} onChange={change} />
      </div>

      <div className="section">
        {showNote ? (
          <label className="field">
            Une précision pour le restaurant&nbsp;?
            <textarea className="input" rows={2} maxLength={200} placeholder="Sans piment, sauce à part…" value={note}
              onChange={(e) => { setTouched(true); setNote(e.target.value); }} />
          </label>
        ) : (
          <button className="link-btn" type="button" onClick={() => setShowNote(true)}>+ Ajouter une précision (sans piment…)</button>
        )}
      </div>

      <div style={{ marginTop: 20 }}><InstallBanner /></div>

      {(mine ? dirty : items > 0) && (
        <div className="dock">
          <div className="dock-inner">
            {items > 0 ? (
              <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving} onClick={submit}>
                {saving ? "Envoi…" : (
                  <>
                    <span>{mine ? "Mettre à jour" : "Valider"} <span className="num" aria-label={`${items} article${items > 1 ? "s" : ""}`}>({items})</span></span>
                    <span className="btn-pill num">{formatPrice(total)}</span>
                  </>
                )}
              </button>
            ) : (
              <button className="btn btn-lg btn-block btn-danger" type="button" disabled={saving} onClick={submit}>Retirer ma commande</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- "Ce n'est pas vous ?" ---------- */

function NameChip({ name, onChanged }: { name: string; onChanged: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(name), [name]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim() === name) return ref.current?.close();
    setBusy(true);
    try {
      await api("/api/me", { method: "POST", json: { name: value } });
      toast("Nom corrigé");
      ref.current?.close();
      onChanged();
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className="name-chip" type="button" onClick={() => ref.current?.showModal()} aria-label={`Vous êtes ${name}. Modifier`}>
        {name.split(" ")[0]}
      </button>
      <dialog ref={ref} className="sheet" aria-labelledby="nom-titre" onClick={closeOnBackdrop}>
        <form className="sheet-body" onSubmit={save}>
          <div className="sheet-grip" />
          <div className="sheet-head">
            <h2 className="h2" id="nom-titre">Votre nom</h2>
            <button className="icon-close" type="button" aria-label="Fermer" autoFocus onClick={() => ref.current?.close()}><IconX size={18} /></button>
          </div>
          <p className="muted" style={{ margin: 0 }}>C&apos;est le nom que l&apos;organisateur voit sur la liste.</p>
          <label className="field">
            Prénom et nom
            <input className="input input-xl" value={value} onChange={(e) => setValue(e.target.value)} maxLength={60} autoComplete="name" autoCapitalize="words" />
          </label>
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy || value.trim().length < 2}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
          <Link className="link-btn" style={{ textAlign: "center", color: "var(--muted)" }} href="/">Voir mes autres repas</Link>
        </form>
      </dialog>
    </>
  );
}
