// Browser-only demo authentication. Use a server-side auth provider for production.
import { useSyncExternalStore } from "react";
import { readJSON, readText, writeJSON, writeText, remove } from "./storage.js";

const USERS = "stitchwise.users";
const SESSION = "stitchwise.session";
const ADMIN_EMAIL = "admin@stichwise.com";
const ADMIN_PASSWORD = "Admin@izhan";
const bus = new EventTarget();
const users = () => readJSON(USERS, []).map((u) => ({
  ...u,
  role: u.email?.toLowerCase() === ADMIN_EMAIL ? "admin" : "user",
}));
const changed = () => bus.dispatchEvent(new Event("c"));

export const sessionId = () => readText(SESSION, "");
export const useAuth = () => {
  const id = useSyncExternalStore(
    (f) => { bus.addEventListener("c", f); return () => bus.removeEventListener("c", f); },
    sessionId
  );
  return users().find((u) => u.id === id) || null;
};

async function hash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 },
    key, 256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export async function register(name, email, password) {
  email = email.trim().toLowerCase();
  if (email === ADMIN_EMAIL) throw new Error("This email is reserved for the administrator.");
  const existing = users();
  if (existing.some((u) => u.email === email)) throw new Error("That email already has an account. Log in instead.");
  const id = crypto.randomUUID();
  const user = { id, name: name.trim(), email, salt: id, hash: await hash(password, id), role: "user" };
  if (!writeJSON(USERS, [...existing, user])) throw new Error("This browser is blocking storage, so the account can't be saved.");
  writeText(SESSION, id);
  changed();
}

export async function login(email, password) {
  email = email.trim().toLowerCase();
  const existing = users();

  if (email === ADMIN_EMAIL) {
    if (password !== ADMIN_PASSWORD) throw new Error("Email or password is incorrect.");
    let admin = existing.find((u) => u.email === ADMIN_EMAIL);
    if (!admin) {
      const id = crypto.randomUUID();
      admin = {
        id, name: "Administrator", email: ADMIN_EMAIL,
        salt: id, hash: await hash(ADMIN_PASSWORD, id), role: "admin",
      };
      existing.push(admin);
    }
    if (!writeJSON(USERS, existing)) throw new Error("Unable to save administrator account.");
    writeText(SESSION, admin.id);
    changed();
    return;
  }

  const user = existing.find((u) => u.email === email);
  if (!user || user.hash !== (await hash(password, user.salt))) {
    throw new Error("Email or password is incorrect.");
  }
  writeText(SESSION, user.id);
  changed();
}

export function logout() {
  remove(SESSION);
  changed();
}
