// Small, safe wrappers around localStorage. Storage can be blocked (private
// windows, strict settings), so every call is wrapped and the app works without it.
export const KEYS = {
  state: "stitchwise.state.v4",
  theme: "stitchwise.theme",
  unit: "stitchwise.unit",
  saved: "stitchwise.saved.v1",
  history: "stitchwise.history.v1",
  favourites: "stitchwise.favourites.v1",
};

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}
export function readText(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
export function writeText(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    return false;
  }
}
export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    /* ignore */
  }
}
