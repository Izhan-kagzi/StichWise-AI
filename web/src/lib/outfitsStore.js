import { useEffect, useState } from "react";
import { OUTFITS } from "../data/outfits.js";

const KEY = "stitchwise.outfits.custom.v1";
const bus = new EventTarget();

function readOverrides() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function getOutfits() {
  const overrides = readOverrides();
  const byId = new Map(overrides.map((o) => [o.slug, o]));
  const builtIn = OUTFITS.map((o) => byId.get(o.slug) || o);
  const builtInSlugs = new Set(OUTFITS.map((o) => o.slug));
  return [...builtIn, ...overrides.filter((o) => !builtInSlugs.has(o.slug))];
}

export function saveOutfit(outfit) {
  const current = readOverrides();
  const next = [...current.filter((o) => o.slug !== outfit.slug), outfit];
  localStorage.setItem(KEY, JSON.stringify(next));
  bus.dispatchEvent(new Event("change"));
}

export function removeCustomOutfit(slug) {
  if (OUTFITS.some((o) => o.slug === slug)) {
    throw new Error("Built-in outfits cannot be deleted.");
  }
  localStorage.setItem(KEY, JSON.stringify(readOverrides().filter((o) => o.slug !== slug)));
  bus.dispatchEvent(new Event("change"));
}

export function useOutfits() {
  const [outfits, setOutfits] = useState(getOutfits);
  useEffect(() => {
    const refresh = () => setOutfits(getOutfits());
    bus.addEventListener("change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      bus.removeEventListener("change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return outfits;
}
