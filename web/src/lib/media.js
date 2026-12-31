// Item photos and videos, stored as files in IndexedDB on this device.
import { useEffect, useState } from "react";
const bus = new EventTarget();
const DB = "stitchwise-media", STORE = "media", VERSION = 2;
let db;

const open = () => db || (db = new Promise((res, rej) => {
  if (typeof indexedDB === "undefined") return rej(new Error("This browser does not support media storage."));
  const r = indexedDB.open(DB, VERSION);
  r.onupgradeneeded = () => {
    const d = r.result;
    const store = d.objectStoreNames.contains(STORE)
      ? r.transaction.objectStore(STORE)
      : d.createObjectStore(STORE, { keyPath: "id" });
    if (!store.indexNames.contains("slug")) store.createIndex("slug", "slug", { unique: false });
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error || new Error("Could not open media storage."));
  r.onblocked = () => rej(new Error("Media storage is blocked by another tab."));
}));

async function run(mode, fn) {
  const tx = (await open()).transaction(STORE, mode), req = fn(tx.objectStore(STORE));
  return new Promise((res, rej) => {
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error || req?.error || new Error("Could not save media."));
    tx.onabort = () => rej(tx.error || new Error("Media storage was aborted."));
  });
}

const changed = () => bus.dispatchEvent(new Event("c"));

function normalize(m) {
  if (!m || !(m.blob instanceof Blob)) throw new Error("Invalid file: nothing to save.");
  return {
    ...m,
    slug: String(m.slug || ""),
    name: String(m.name || "Untitled"),
    type: m.type || m.blob.type || "application/octet-stream",
    at: Number.isFinite(m.at) ? m.at : Date.now(),
    blob: m.blob,
  };
}

export const putMedia = async (m) => {
  const record = normalize(m);
  await run("readwrite", (s) => s.put(record));
  changed();
  return record;
};

export const deleteMedia = async (id) => {
  await run("readwrite", (s) => s.delete(id));
  changed();
};

// Replaces the cover (first image) for an outfit in a single transaction.
export const saveCover = async (slug, file) => {
  if (!slug) throw new Error("Save the outfit before uploading its cover.");
  const record = normalize({
    id: crypto.randomUUID(), slug, at: 0, cover: true,
    name: file.name || "Cover", type: file.type, blob: file,
  });
  await run("readwrite", (s) => {
    const req = s.index("slug").getAll(slug);
    req.onsuccess = () => {
      for (const old of req.result || []) {
        if (old.cover || old.at === 0) s.delete(old.id);
      }
      s.put(record);
    };
  });
  changed();
  return record;
};

const sorted = (all, slug) => all
  .filter((m) => m.slug === slug && m.blob instanceof Blob)
  .sort((a, b) => (a.at - b.at) || String(a.id).localeCompare(String(b.id)));

export const getMediaForSlug = async (slug) => sorted(await run("readonly", (s) => s.getAll()), slug);

export function useMedia(slug) {
  const [list, setList] = useState([]);
  useEffect(() => {
    let urls = [], live = true;
    const load = async () => {
      try {
        const mine = await getMediaForSlug(slug);
        if (!live) return;
        urls.forEach(URL.revokeObjectURL);
        const next = mine.map((m) => ({ ...m, url: URL.createObjectURL(m.blob) }));
        urls = next.map((m) => m.url); setList(next);
      } catch (e) { /* storage blocked: keep the illustrations */ }
    };
    load(); bus.addEventListener("c", load);
    return () => { live = false; bus.removeEventListener("c", load); urls.forEach(URL.revokeObjectURL); };
  }, [slug]);
  return list;
}
