"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: init?.json !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Pas de connexion internet. Réessayez dans un instant.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error || "Un problème est survenu. Réessayez.", res.status);
  return data as T;
}

/** Fetch `url`, then refresh every `everyMs` while the screen is visible, and on reconnect. */
export function usePoll<T>(url: string | null, everyMs = 6000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [online, setOnline] = useState(true);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const n = ++seq.current;
    try {
      const d = await api<T>(url);
      if (n === seq.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (n === seq.current) setError(e as ApiError);
    }
  }, [url]);

  useEffect(() => {
    load();
    const tick = () => document.visibilityState === "visible" && load();
    const timer = setInterval(tick, everyMs);
    const up = () => { setOnline(true); load(); };
    const down = () => setOnline(false);
    setOnline(navigator.onLine);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, [load, everyMs]);

  return { data, error, online, reload: load, setData };
}

export function vibrate(ms = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

/** Share through the phone's share sheet, falling back to WhatsApp. */
export async function shareText(text: string, title = "Sama Agn") {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
