// Item photos and videos, stored as files in IndexedDB on this device.
import { useEffect, useState } from "react";
const bus = new EventTarget();
let db;
const open = () => db || (db = new Promise((res, rej) => {
  const r = indexedDB.open("stitchwise-media", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("media", { keyPath: "id" });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
async function run(mode, fn) {
  const tx = (await open()).transaction("media", mode), req = fn(tx.objectStore("media"));
  return new Promise((res, rej) => { tx.oncomplete = () => res(req.result); tx.onerror = tx.onabort = () => rej(tx.error); });
}
const changed = () => bus.dispatchEvent(new Event("c"));
export const putMedia = async (m) => { await run("readwrite", (s) => s.put(m)); changed(); };
export const deleteMedia = async (id) => { await run("readwrite", (s) => s.delete(id)); changed(); };
export function useMedia(slug) {
  const [list, setList] = useState([]);
  useEffect(() => {
    let urls = [], live = true;
    const load = async () => {
      try {
        const all = await run("readonly", (s) => s.getAll());
        if (!live) return;
        urls.forEach(URL.revokeObjectURL);
        const mine = all.filter((m) => m.slug === slug).sort((a, b) => a.at - b.at).map((m) => ({ ...m, url: URL.createObjectURL(m.blob) }));
        urls = mine.map((m) => m.url); setList(mine);
      } catch (e) { /* storage blocked: keep the illustrations */ }
    };
    load(); bus.addEventListener("c", load);
    return () => { live = false; bus.removeEventListener("c", load); urls.forEach(URL.revokeObjectURL); };
  }, [slug]);
  return list;
}
