// Calculator state and the actions that change it. This is a direct port of the
// behaviour of the previous (plain JavaScript) app, so the same state shape,
// the same defaults and the same rules apply. All actions mutate a cloned copy.
import { E, MODEL } from "./calc.js";
import { KEYS, readJSON, writeJSON } from "./storage.js";

export const clone = (o) => JSON.parse(JSON.stringify(o));
const stdWidth = (fabric, w) => E.FABRICS[fabric].widths.indexOf(w) >= 0;
const info = (kind, key) => E.styleInfo(kind, key);

function side(kind, style, fabric, length, width, opts) {
  const s = {
    style, fabric, fabricManual: false, length: length || "", width: width == null ? null : width,
    widthAssumed: false, useHeight: false, extras: [], opts: style ? E.defaultOpts(kind, style) : {},
    halfLen: "", halfLenAssumed: false,
  };
  if (opts) Object.assign(s.opts, opts);
  return s;
}

export function blankState(unit = "in") {
  return { unit, fit: null, height: "", answers: {}, values: {}, generated: false, isExample: false, upper: side("upper", null, null), lower: side("lower", null, null) };
}

export function exampleState() {
  return {
    unit: "in", fit: 1, height: "5'8\"", answers: {}, generated: false, isExample: true,
    values: { collar: "15.5", neck: "15", shoulder: "17.5", bicep: "13", arm: "25", chest: "40", stomach: "38", waist: "36", hips: "40", thigh: "24", knee: "16", hem: "16", jhola: "11.5" },
    upper: side("upper", "kurta", "shirting", "40", 44, { kurta_length: "normal", collar_type: "chinese", daman: "round" }),
    lower: side("lower", "pant", "suiting", "40", 58, { cut: "straight" }),
  };
}

// A starting state for an outfit chosen from the Home or Outfit Guide pages.
export function presetState(unit, upper, lower) {
  const s = blankState(unit);
  if (upper && E.GARMENTS.upper.styles[upper]) pickStyle(s, "upper", upper);
  if (lower && E.GARMENTS.lower.styles[lower]) pickStyle(s, "lower", lower);
  return s;
}

// ---------- actions (each mutates the state it is given) ----------
export function setValue(s, path, v) {
  if (path === "height") s.height = v;
  else if (path.indexOf(".") > 0) {
    const p = path.split(".");
    s[p[0]][p[1]] = v;
    if (path === "upper.halfLen") s.upper.halfLenAssumed = false;
  } else s.values[path] = v;
  s.isExample = false;
}

export function pickStyle(s, kind, style) {
  const side_ = s[kind];
  s.isExample = false;
  if (side_.style === style) { side_.style = null; side_.opts = {}; side_.extras = []; return; }
  side_.style = style;
  side_.opts = E.defaultOpts(kind, style);
  side_.extras = [];
  side_.halfLen = ""; side_.halfLenAssumed = false;
  const rec = info(kind, style).fabric;
  if (!side_.fabric || !side_.fabricManual) side_.fabric = rec;
  if (side_.width != null && !stdWidth(side_.fabric, side_.width) && !side_.widthCustom) side_.width = E.FABRICS[side_.fabric].dflt;
  const si = info(kind, style), len = E.parseNum(side_.length); // a length typed for another garment may not suit this one
  if (!isNaN(len)) {
    const inch = E.toIn(len, s.unit);
    if (inch < si.len[0] || inch > si.len[1]) side_.length = "";
  }
}

export function setOpt(s, kind, key, choice) {
  const sk = s[kind];
  sk.opts[key] = choice;
  sk.extras = E.cleanExtras(sk.style, sk.opts, sk.extras);
  s.isExample = false;
}

export function toggleExtra(s, kind, key) {
  const se = s[kind], defs = E.allowanceDefs(se.style), d = defs.filter((x) => x.key === key)[0];
  se.extras = se.extras || [];
  if (se.extras.indexOf(key) >= 0) se.extras = se.extras.filter((k) => k !== key);
  else {
    se.extras = se.extras.filter((k) => {
      const o = defs.filter((x) => x.key === k)[0];
      return !(d.group && o.group === d.group) && (d.excludes || []).indexOf(k) < 0 && (o.excludes || []).indexOf(key) < 0;
    });
    se.extras.push(key);
  }
  s.isExample = false;
}

export function setFit(s, i) { s.fit = i; s.isExample = false; }

export function pickFabric(s, kind, fabric) {
  const sd = s[kind];
  sd.fabric = fabric; sd.fabricManual = true;
  if (sd.width == null || !stdWidth(fabric, sd.width)) {
    if (sd.width == null || !sd.widthCustom) { sd.width = E.FABRICS[fabric].dflt; sd.widthAssumed = false; }
  }
  s.isExample = false;
}

export function setWidth(s, kind, w) { s[kind].width = w; s[kind].widthAssumed = false; s[kind].widthCustom = false; s.isExample = false; }
export function setWidthOther(s, kind, text) {
  const v = E.parseNum(text);
  s[kind].width = isNaN(v) ? null : v; s[kind].widthAssumed = false; s[kind].widthCustom = true; s.isExample = false;
}
export function chooseCloth(s, kind, fabric, width) {
  s[kind].fabric = fabric; s[kind].fabricManual = true; s[kind].width = width; s[kind].widthAssumed = false; s[kind].widthCustom = false; s.isExample = false;
}
export function toggleHeight(s, kind) { s[kind].useHeight = !s[kind].useHeight; s.isExample = false; }

export function setUnit(s, to) {
  const from = s.unit;
  if (to === from) return;
  const f = to === "cm" ? E.CM : 1 / E.CM;
  const conv = (v) => { const n = E.parseNum(v); return isNaN(n) ? v : String(Math.round(n * f * (to === "cm" ? 1 : 10)) / (to === "cm" ? 1 : 10)); };
  Object.keys(s.values).forEach((k) => { s.values[k] = conv(s.values[k]); });
  s.upper.length = conv(s.upper.length); s.lower.length = conv(s.lower.length); s.upper.halfLen = conv(s.upper.halfLen);
  const h = E.parseHeight(s.height, from);
  s.height = isNaN(h) ? s.height : String(to === "cm" ? Math.round(h * E.CM) : E.r1(h));
  s.unit = to; delete s.answers.unit_cm; delete s.answers.unit_in;
}

function merge(t, p) {
  Object.keys(p).forEach((k) => {
    if (p[k] && typeof p[k] === "object" && !Array.isArray(p[k]) && t[k] && typeof t[k] === "object") merge(t[k], p[k]);
    else t[k] = p[k];
  });
}
// An answer to one of the assistant's questions.
export function applyPatch(s, patchIn) {
  const p = clone(patchIn);
  if (p.unit && p.unit !== s.unit) setUnit(s, p.unit);
  delete p.unit;
  merge(s, p);
  s.isExample = false;
}

export function clearAll(s) {
  const keep = { unit: s.unit, up: s.upper, lo: s.lower };
  const n = blankState(keep.unit);
  n.upper = side("upper", keep.up.style, keep.up.fabric, "", null, keep.up.opts);
  n.lower = side("lower", keep.lo.style, keep.lo.fabric, "", null, keep.lo.opts);
  n.upper.fabricManual = keep.up.fabricManual; n.lower.fabricManual = keep.lo.fabricManual;
  Object.keys(s).forEach((k) => delete s[k]);
  Object.assign(s, n);
}

// ---------- remembering the working state in this browser ----------
export function loadStored() {
  const d = readJSON(KEYS.state, null);
  const ok = d && d.s && d.s.values && d.s.upper && d.s.lower && d.s.upper.opts && d.s.lower.opts &&
    (!d.s.upper.style || E.GARMENTS.upper.styles[d.s.upper.style]) && (!d.s.lower.style || E.GARMENTS.lower.styles[d.s.lower.style]);
  if (!ok) return null;
  const s = d.s;
  if (typeof s.isExample !== "boolean") s.isExample = !!d.ex;
  return s;
}
export function storeState(s) { writeJSON(KEYS.state, { s, ex: !!s.isExample }); }

// ---------- readable summaries ----------
export function optSummary(kind, s, unit) {
  return E.optionList(kind, s.style).map((o) => {
    const v = E.optValue(s, kind, o.key);
    let lab = v;
    o.choices.forEach((c) => { if (c[0] === v) lab = c[1]; });
    if (o.key === "sleeve" && v === "half" && s.halfLen) lab += " (" + s.halfLen + " " + unit + ")";
    return lab;
  });
}
export function extraLabels(s) {
  return (s.extras || []).map((k) => {
    const d = E.allowanceDefs(s.style).filter((x) => x.key === k)[0];
    return d ? d.label : k;
  });
}
export function hasAnyGarment(s) { return !!(s.upper.style || s.lower.style); }
export { MODEL };
