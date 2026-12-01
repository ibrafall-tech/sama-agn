"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { orderLabel } from "@/lib/day";
import { longDate } from "@/lib/time";
import type { DayOrder, Plat, TodayPayload } from "@/lib/types";
import { api, usePoll, vibrate } from "./api";
import { IconCheck, IconX } from "./icons";
import { Brand, ErrorCard, ExtrasChoice, LoadingList, PlatChoice } from "./parts";
import { closeOnBackdrop, InstallBanner } from "./shell";
import { toast } from "./toast";

/** The whole app for a colleague: a name the first time, then today's dish and Valider. */
export function Home() {
  const { data, error, online, reload } = usePoll<TodayPayload>("/api/today", 10000);
  const first = data?.me?.name.split(" ")[0];

  return (
    <main className="page">
      <header className="topbar">
        <Brand />
        {data?.me && <NameChip name={data.me.name} onChanged={reload} />}
      </header>

      <div className="hello">
        <h1 className="h1">{first ? <>Bonjour <em>{first}</em></> : "Bienvenue"}</h1>
        {data && <p className="muted cap" style={{ margin: "6px 0 0" }}>{longDate(data.today)}</p>}
      </div>

      {!data ? (
        error ? <ErrorCard message={error.message} action={<button className="btn btn-primary" type="button" onClick={reload}>Réessayer</button>} /> : <LoadingList />
      ) : !data.me ? (
        <NameStep onDone={reload} />
      ) : !data.menu ? (
        <div className="card empty">
          <div className="empty-art" aria-hidden><i /></div>
          <h2 className="h2">Pas de repas aujourd&apos;hui</h2>
          <p className="muted">Revenez un jour de semaine : le menu du jour s&apos;affichera ici.</p>
        </div>
      ) : (
        <>
          {!online && <div className="banner" style={{ marginBottom: 12 }}>Pas de connexion internet. Reconnectez-vous pour envoyer votre choix.</div>}
          <OrderForm data={data} reload={reload} />
        </>
      )}

      <p className="footer-link">
        <Link href={data?.me?.admin ? "/gestion" : "/organisateur"}>{data?.me?.admin ? "Espace organisateur" : "Je suis l'organisateur"}</Link>
      </p>
    </main>
  );
}

/* ---------- the very first time: first and last name, nothing else ---------- */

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
      <h2 className="h2">Comment vous appelez-vous&nbsp;?</h2>
      <p className="muted" style={{ margin: 0 }}>Une seule fois. Ensuite, vous n&apos;aurez plus qu&apos;à choisir votre plat.</p>
      <label className="field">
        Prénom et nom
        <input className="input input-xl" autoFocus autoComplete="name" autoCapitalize="words" enterKeyHint="done" maxLength={60}
          placeholder="Ex. Awa Diop" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy || name.trim().length < 2}>
        {busy ? "Un instant…" : "Continuer"}
      </button>
    </form>
  );
}

/* ---------- today's choice ---------- */

const idsOf = (o: DayOrder | null, data: TodayPayload) => data.extras.filter((e) => o?.extras.includes(e.name)).map((e) => e.id);

function OrderForm({ data, reload }: { data: TodayPayload; reload: () => void }) {
  const mine = data.myOrder;
  const [plat, setPlat] = useState<Plat | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  // Follow what is saved until the person starts changing it.
  useEffect(() => {
    if (touched) return;
    setPlat(mine?.plat ?? null);
    setExtras(idsOf(mine, data));
    setNote(mine?.note ?? "");
    if (mine?.note) setShowNote(true);
  }, [mine, data, touched]);

  const savedExtras = idsOf(mine, data);
  const dirty = touched && (plat !== (mine?.plat ?? null) || note.trim() !== (mine?.note ?? "") ||
    extras.length !== savedExtras.length || extras.some((x) => !savedExtras.includes(x)));
  const first = data.me?.name.split(" ")[0] ?? "";
  const touch = () => setTouched(true);

  async function send(remove = false) {
    setSaving(true);
    try {
      if (remove) await api("/api/today/order", { method: "DELETE" });
      else await api("/api/today/order", { method: "PUT", json: { plat, extras, note: note.trim() } });
      vibrate(30);
      toast(remove ? "Commande retirée" : "C'est envoyé !");
      setTouched(false);
      await reload();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (data.closed) {
    return mine ? (
      <div className="card done-card">
        <span className="done-icon big"><IconCheck size={26} /></span>
        <div>
          <h2 className="h2">Votre commande est passée</h2>
          <p className="done-what">{orderLabel(mine)}</p>
          {mine.note && <p className="muted" style={{ margin: "2px 0 0" }}>« {mine.note} »</p>}
        </div>
      </div>
    ) : (
      <ErrorCard message="Les commandes sont fermées pour aujourd'hui. Si vous vouliez manger, voyez directement avec l'organisateur." />
    );
  }

  return (
    <>
      {mine && !dirty && (
        <div className="card done-card" style={{ marginBottom: 24 }}>
          <span className="done-icon big"><IconCheck size={26} /></span>
          <div style={{ minWidth: 0 }}>
            <h2 className="h2">C&apos;est noté, {first}&nbsp;!</h2>
            <p className="done-what">{orderLabel(mine)}</p>
            {mine.note && <p className="muted" style={{ margin: "2px 0 0" }}>« {mine.note} »</p>}
            <p className="muted small" style={{ margin: "6px 0 0" }}>Vous pouvez changer d&apos;avis tant que les commandes sont ouvertes.</p>
          </div>
        </div>
      )}

      <h2 className="section-title">{mine ? "Changer mon plat" : "Votre plat du jour"}</h2>
      <PlatChoice menu={data.menu!} value={plat} onChange={(p) => { touch(); setPlat(p); }} />

      {data.extras.length > 0 && (
        <div className="section">
          <h2 className="section-title">En plus, si vous voulez</h2>
          <ExtrasChoice extras={data.extras} value={extras} onChange={(v) => { touch(); setExtras(v); }} />
        </div>
      )}

      <div className="section">
        {showNote ? (
          <label className="field">
            Une précision&nbsp;?
            <textarea className="input" rows={2} maxLength={200} placeholder="Sans piment, sauce à part…" value={note}
              onChange={(e) => { touch(); setNote(e.target.value); }} />
          </label>
        ) : (
          <button className="link-btn" type="button" onClick={() => setShowNote(true)}>+ Une précision (sans piment…)</button>
        )}
      </div>

      {mine && !dirty && (
        <p style={{ margin: "8px 0 0" }}>
          <button className="link-btn" style={{ color: "var(--muted)" }} type="button" disabled={saving} onClick={() => send(true)}>Je ne mange pas aujourd&apos;hui</button>
        </p>
      )}

      <div style={{ marginTop: 20 }}><InstallBanner /></div>

      {(mine ? dirty : plat !== null) && (
        <div className="dock">
          <div className="dock-inner">
            <button className="btn btn-primary btn-lg btn-block" type="button" disabled={saving || !plat} onClick={() => send()}>
              {saving ? "Envoi…" : mine ? "Mettre à jour" : "Valider"}
            </button>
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
        </form>
      </dialog>
    </>
  );
}
