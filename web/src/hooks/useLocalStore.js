// Saved calculations, recent history, favourite outfits and the preferred unit.
// All of it lives in this browser's localStorage only (no account, no server).
import { useCallback, useEffect, useState } from "react";
import { useAuth, sessionId } from "../lib/auth.js";
import { KEYS, readJSON, readText, writeJSON, writeText } from "../lib/storage.js";

const MAX_SAVED = 50, MAX_HISTORY = 10;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const bus = new EventTarget();
const scoped = (k) => (sessionId() ? k + ":" + sessionId() : k);

function useStored(base, fallback) {
  useAuth();
  const key = scoped(base);
  const [v, setV] = useState(() => readJSON(key, fallback));
  useEffect(() => {
    setV(readJSON(key, fallback));
    const on = () => setV(readJSON(key, fallback));
    bus.addEventListener(key, on);
    window.addEventListener("storage", on);
    return () => { bus.removeEventListener(key, on); window.removeEventListener("storage", on); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback((next) => { writeJSON(key, next); bus.dispatchEvent(new Event(key)); }, [key]);
  return [v, set];
}

export function useSaved() {
  const [saved, set] = useStored(KEYS.saved, []);
  const add = (report, state, name) => {
    const entry = { id: uid(), savedAt: new Date().toISOString(), name: name || "", report, state };
    return writeJSON(scoped(KEYS.saved), [entry, ...readJSON(scoped(KEYS.saved), [])].slice(0, MAX_SAVED)) && (bus.dispatchEvent(new Event(scoped(KEYS.saved))), entry.id);
  };
  const remove = (id) => set(readJSON(scoped(KEYS.saved), []).filter((e) => e.id !== id));
  const clear = () => set([]);
  return { saved, add, remove, clear };
}

export function useHistory() {
  const [history, set] = useStored(KEYS.history, []);
  const push = (report, state) => {
    const sig = JSON.stringify(report.items.map((i) => [i.title, i.options, i.fabric, i.width, i.purchase.toFixed(2)]));
    const list = readJSON(scoped(KEYS.history), []).filter((e) => e.sig !== sig);
    set([{ id: uid(), sig, savedAt: new Date().toISOString(), report, state }, ...list].slice(0, MAX_HISTORY));
  };
  const remove = (id) => set(readJSON(scoped(KEYS.history), []).filter((e) => e.id !== id));
  const clear = () => set([]);
  return { history, push, remove, clear };
}

export function useFavourites() {
  const [fav, set] = useStored(KEYS.favourites, []);
  const toggle = (slug) => { const cur = readJSON(scoped(KEYS.favourites), []); set(cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug]); };
  const clear = () => set([]);
  return { fav, toggle, clear, has: (s) => fav.includes(s) };
}

export const getPreferredUnit = () => (readText(KEYS.unit) === "cm" ? "cm" : "in");
export const setPreferredUnit = (u) => writeText(KEYS.unit, u === "cm" ? "cm" : "in");

export function useCollections() {
  const [collections, set] = useStored("stitchwise.collections.v1", []);
  return { collections, set };
}
