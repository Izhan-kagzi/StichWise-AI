// Accounts kept in this browser only. Passwords are salted and hashed, but this is
// NOT server security: replace with a real backend before going public.
import { useSyncExternalStore } from "react";
import { readJSON, readText, writeJSON, writeText, remove, KEYS } from "./storage.js";
const USERS = "stitchwise.users", SESSION = "stitchwise.session";
const bus = new EventTarget();
const users = () => readJSON(USERS, []);
const changed = () => bus.dispatchEvent(new Event("c"));
export const sessionId = () => readText(SESSION, "");
export const useAuth = () => {
  const id = useSyncExternalStore((f) => { bus.addEventListener("c", f); return () => bus.removeEventListener("c", f); }, sessionId);
  return users().find((u) => u.id === id) || null;
};
async function hash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
export async function register(name, email, password) {
  email = email.trim().toLowerCase();
  if (users().some((u) => u.email === email)) throw new Error("That email already has an account. Log in instead.");
  const id = crypto.randomUUID(), first = !users().length;
  const user = { id, name: name.trim(), email, salt: id, hash: await hash(password, id), role: first ? "admin" : "user" };
  if (!writeJSON(USERS, [...users(), user])) throw new Error("This browser is blocking storage, so the account can't be saved.");
  // the first account takes over what was saved before accounts existed
  if (first) [KEYS.saved, KEYS.history, KEYS.favourites].forEach((k) => { const v = readText(k); if (v) writeText(k + ":" + id, v); });
  writeText(SESSION, id); changed();
}
export async function login(email, password) {
  const u = users().find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.hash !== (await hash(password, u.salt))) throw new Error("Email or password is incorrect.");
  writeText(SESSION, u.id); changed();
}
export function logout() { remove(SESSION); changed(); }
