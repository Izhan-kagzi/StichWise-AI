/* Gaj engine: model inference and the "ask me if you need more" logic.
   Pure functions, no DOM. Works in the browser and in Node (for tests).
   Everything about garments, options, features and valid ranges is read from
   model.json (call setup(model) once), so the app and the model cannot drift. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GajEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var EXPECTED_SCHEMA = 4;
  var CM = 2.54;
  var ROUND_STEP = 0.05;
  var api = { CM: CM, EXPECTED_SCHEMA: EXPECTED_SCHEMA };
  var M = null, SCHEMA = null, REF = null;

  function setRef(ref) { REF = ref; return api; }
  function setup(model, ref) {
    if (ref) REF = ref;
    M = model; SCHEMA = model.schema;
    api.FIELDS = model.validation.fields;
    api.FABRICS = SCHEMA.fabrics; api.FABRIC_ORDER = SCHEMA.fabric_order; api.FIT_NAMES = SCHEMA.fit_names;
    api.OPTIONS = SCHEMA.options; api.GARMENTS = SCHEMA.garments; api.MEASURE = SCHEMA.measure_fields;
    api.HALF_DEFAULT = SCHEMA.half_sleeve_default;
    return api;
  }

  // ---------- helpers ----------
  function parseNum(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    if (v == null) return NaN;
    var s = String(v).trim().replace(",", ".");
    if (!s) return NaN;
    var frac = { "½": " 1/2", "¼": " 1/4", "¾": " 3/4", "⅛": " 1/8" };
    s = s.replace(/[½¼¾⅛]/g, function (c) { return frac[c]; });
    var m = s.match(/^(\d+(?:\.\d+)?)?\s*(?:(\d+)\s*\/\s*(\d+))?$/);
    if (!m || (m[1] == null && m[2] == null)) return NaN;
    var whole = m[1] != null ? parseFloat(m[1]) : 0;
    var part = m[2] != null && +m[3] !== 0 ? +m[2] / +m[3] : 0;
    return whole + part;
  }
  function parseHeight(v, unit) {
    if (typeof v === "string") {
      var m = v.trim().match(/^(\d)\s*(?:'|ft|feet|′)\s*(\d{1,2}(?:\.\d+)?)?\s*(?:"|in|inch|inches|″)?$/i);
      if (m) return (+m[1] * 12 + (m[2] ? +m[2] : 0));
    }
    var n = parseNum(v);
    return isNaN(n) ? NaN : toIn(n, unit);
  }
  function toIn(v, unit) { return unit === "cm" ? v / CM : v; }
  function fromIn(v, unit) { return unit === "cm" ? v * CM : v; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function fmtLen(inches, unit) { return unit === "cm" ? Math.round(inches * CM) + " cm" : r1(inches) + " in"; }
  function inUnit(inches, unit) { return String(r1(fromIn(inches, unit))); }
  function ceilTo(x, step) { return Math.ceil(x / step - 1e-9) * step; }
  function styleInfo(kind, style) { return SCHEMA.garments[kind].styles[style]; }
  function styleLabel(kind, style) { return style ? styleInfo(kind, style).label : ""; }
  function fieldLabel(f) { var x = api.FIELDS[f]; return x ? x.label : f; }
  function defaultOpts(kind, style) {
    var out = {};
    if (!style) return out;
    styleInfo(kind, style).options.forEach(function (o) { out[o] = SCHEMA.options[o].default; });
    return out;
  }
  function optionList(kind, style) {
    if (!style) return [];
    return styleInfo(kind, style).options.map(function (o) { return Object.assign({ key: o }, SCHEMA.options[o]); });
  }
  function optValue(side, kind, o) {
    var v = side.opts && side.opts[o];
    return v || SCHEMA.options[o].default;
  }

  // ---------- model inference ----------
  function featureRow(model, kind, rec) {
    var g = model[kind], style = rec.style, opts = styleInfo(kind, style).options;
    return g.features.map(function (f) {
      if (f.indexOf("style_") === 0) {
        // Shackets use the trained jacket/blazer fit profile until we have enough
        // shacket orders to train a dedicated category.
        return f.slice(6) === style || (style === "shacket" && f.slice(6) === "blazer") ? 1 : 0;
      }
      if (f === "suiting") return rec.fabric === "suiting" ? 1 : 0;
      if (f.indexOf("opt_") === 0) {
        var name = Object.keys(SCHEMA.options).filter(function (o) { return f.indexOf("opt_" + o + "_") === 0; })
          .sort(function (a, b) { return b.length - a.length; })[0];
        if (!name) throw new Error("unknown feature " + f);
        var choice = f.slice(("opt_" + name + "_").length);
        var chosen = (rec.opts && rec.opts[name]) || SCHEMA.options[name].default;
        return opts.indexOf(name) >= 0 && chosen === choice ? 1 : 0;
      }
      if (f === "sleeve_len") return (style === "shirt" && rec.opts && rec.opts.sleeve === "half") ? rec.sleeve_len : rec.arm;
      var v = rec[f];
      if (v == null || isNaN(v)) throw new Error("missing value for " + f);
      return v;
    });
  }

  function treeValue(t, z) {
    var i = 0;
    while (t.f[i] >= 0) i = z[t.f[i]] <= t.t[i] ? i + 1 : t.r[i];
    return t.t[i];
  }
  function forwardNet(layers, x) {
    var h = x;
    for (var i = 0; i < layers.length; i++) {
      var W = layers[i].W, b = layers[i].b, out = new Array(b.length);
      for (var j = 0; j < b.length; j++) {
        var s = b[j];
        for (var k = 0; k < h.length; k++) s += h[k] * W[k][j];
        out[j] = i < layers.length - 1 ? Math.max(0, s) : s;
      }
      h = out;
    }
    return h[0];
  }
  function logPredict(g, row) {
    var z = row.map(function (x, i) { return i < g.n_cont ? Math.log(x) : x; });
    var m = g.model, s, i;
    if (m.type === "gbr") {
      s = m.init;
      for (i = 0; i < m.trees.length; i++) s += m.lr * treeValue(m.trees[i], z);
      return s;
    }
    if (m.type === "forest") {
      s = 0;
      for (i = 0; i < m.trees.length; i++) s += treeValue(m.trees[i], z);
      return s / m.trees.length;
    }
    var zs = z.map(function (x, j) { return (x - m.x_mean[j]) / m.x_std[j]; });
    s = 0;
    for (i = 0; i < m.nets.length; i++) s += forwardNet(m.nets[i], zs) * m.y_std + m.y_mean;
    return s / m.nets.length;
  }
  function predictMeters(model, kind, rec) {
    return Math.exp(logPredict(model[kind], featureRow(model, kind, rec)));
  }

  // ---------- reference chart lookup (same method as charts.py) ----------
  var CHART_WIDTHS = [36, 44, 54, 56, 58], REF_WIDTH = 58, LENGTH_WARN_IN = 2.0;
  var AXES = { shirt: ["chest", null], pant: ["waist", "length"], blazer: ["chest", "length"], salwaar: ["waist", "length"],
    indowestern: ["chest", "height"], jodhpuri: ["chest", "length"] };
  function chartLookup(garment, size, second, width) {
    var out = { value: null, method: null, rows: [], warnings: [] };
    var rows = REF && REF.chart && REF.chart[garment];
    if (!rows) { out.warnings.push("no chart for " + garment); return out; }
    var bySize = {};
    rows.forEach(function (r) {
      var cur = bySize[r.size];
      if (!cur || (second != null && r.second != null && Math.abs(r.second - second) < Math.abs(cur.second - second))) bySize[r.size] = r;
    });
    var sizes = Object.keys(bySize).map(Number).sort(function (a, b) { return a - b; });
    if (size < sizes[0] - 1e-9 || size > sizes[sizes.length - 1] + 1e-9) {
      out.warnings.push("size " + size + " is outside the chart range " + sizes[0] + "-" + sizes[sizes.length - 1]); return out;
    }
    var hi = sizes.filter(function (s) { return s >= size - 1e-9; })[0];
    var lo = sizes.filter(function (s) { return s <= size + 1e-9; }).pop();
    var rlo = bySize[lo], rhi = bySize[hi];
    out.rows = [rlo.id].concat(hi !== lo ? [rhi.id] : []);
    var vals = {};
    CHART_WIDTHS.forEach(function (w) {
      var a = rlo.v[w], b = rhi.v[w];
      if (a == null || b == null) return;
      vals[w] = hi === lo ? a : a + (b - a) * (size - lo) / (hi - lo);
    });
    if (second != null && rlo.second != null) {
      var gap = Math.max(Math.abs(rlo.second - second), Math.abs(rhi.second - second));
      if (gap > LENGTH_WARN_IN) out.warnings.push("your length/height differs from the chart row by " + r1(gap) + " in; chart value is not adjusted for it");
    }
    var ws = Object.keys(vals).map(Number).sort(function (a, b) { return a - b; });
    if (vals[width] != null) { out.value = vals[width]; out.method = hi === lo ? "exact chart row" : "interpolated between chart sizes"; }
    else if (width > REF_WIDTH) {
      out.value = vals[REF_WIDTH] * REF_WIDTH / width; out.method = "58 in chart value scaled by 58 / width (rough rule)";
      out.warnings.push(width + " in is wider than the chart; the rough 58/width rule was used");
    } else if (width < ws[0]) out.warnings.push(width + " in is narrower than the chart (36 in); no chart value");
    else {
      var wl = Math.max.apply(null, ws.filter(function (w) { return w < width; })), wh = Math.min.apply(null, ws.filter(function (w) { return w > width; }));
      out.value = vals[wl] + (vals[wh] - vals[wl]) * (width - wl) / (wh - wl); out.method = "interpolated between chart widths";
      out.warnings.push(width + " in is not a chart width; value interpolated, not verified");
    }
    return out;
  }
  function baselineEstimate(style, width) {
    var b = REF && REF.baselines.garments[style];
    return b && b.meters != null ? b.meters * REF.baselines.reference_width_in / width : null;
  }
  function pickRule(rule, lo, hi) { return rule === "low" ? lo : rule === "high" ? hi : (lo + hi) / 2; }
  function allowanceDefs(style) { return (REF && REF.allowances.garments[style]) || []; }
  function itemAvailable(d, opts) {
    var h = d.hide_if || {};
    return Object.keys(h).every(function (o) { return !opts || opts[o] !== h[o]; });
  }
  // keep only the ticked items that still apply (same rules as reference.allowance_items)
  function cleanExtras(style, opts, selected) {
    var defs = {}; allowanceDefs(style).forEach(function (d) { defs[d.key] = d; });
    var chosen = (selected || []).filter(function (k) { return defs[k] && itemAvailable(defs[k], opts); });
    var seen = {}, out = [];
    chosen.forEach(function (k) {
      var g = defs[k].group;
      if (g) { if (seen[g]) return; seen[g] = 1; }
      out.push(k);
    });
    return out.filter(function (k) { return !(defs[k].excludes || []).some(function (x) { return out.indexOf(x) >= 0; }); });
  }

  function chartKeys(style, rec) {
    var ax = AXES[style], size = rec[ax[0]], second = null, inferred = false;
    if (ax[1] === "length") second = rec.length;
    else if (ax[1] === "height") {
      second = rec.height;
      if (second == null || isNaN(second)) { second = rec.length / SCHEMA.garments.upper.styles[style].ratio; inferred = true; }
    }
    return { size: size, second: second, inferred: inferred };
  }

  function baseEstimate(model, kind, rec) {
    var style = rec.style, width = rec.fabric_width, g = model[kind];
    var modelM = predictMeters(model, kind, rec);
    var out = { model: modelM, chart: null, chartMethod: null, chartRows: [], baseline: null, warnings: [], base: modelM, method: "model" };
    if (REF && AXES[style]) {
      var k = chartKeys(style, rec), res = chartLookup(style, k.size, k.second, width);
      out.chart = res.value; out.chartMethod = res.method; out.chartRows = res.rows; out.warnings = out.warnings.concat(res.warnings);
      if (k.inferred) out.warnings.push("height was inferred from the garment length");
      var gap = res.warnings.some(function (w) { return w.indexOf("your length/height differs") === 0; });
      if (res.value != null && g.primary && g.primary[style] === "chart" && !gap) { out.base = res.value; out.method = "chart"; }
      if (res.value != null && Math.abs(res.value - modelM) / res.value > 0.10)
        out.warnings.push("model (" + modelM.toFixed(2) + " m) and chart (" + res.value.toFixed(2) + " m) differ by more than 10%");
    }
    if (REF) out.baseline = baselineEstimate(style, width);
    if (REF && out.method === "model" && AXES[style] && out.chart == null) out.warnings.push("outside the chart range: the model estimate is used");
    if (width < 36 || width > 58) { if (CHART_WIDTHS.indexOf(width) < 0) out.warnings.push(width + " in has no validation data; estimate is provisional"); }
    return out;
  }

  // The answer is built from separate, visible parts: base estimate, design / pattern / lining allowances, a cutting
  // contingency, and the recommended purchase (the sum, rounded up to 5 cm).
  function estimate(model, kind, rec, extras) {
    var b = baseEstimate(model, kind, rec);
    var rule = REF ? REF.allowances.rule : "mid";
    var defs = {}; allowanceDefs(rec.style).forEach(function (d) { defs[d.key] = d; });
    var items = cleanExtras(rec.style, rec.opts, extras);
    var parts = { design: 0, pattern: 0, lining: 0 };
    items.forEach(function (k) { parts[defs[k].category] += pickRule(rule, defs[k].low, defs[k].high); });
    var cont = REF ? pickRule(rule, REF.allowances.contingency_m[0], REF.allowances.contingency_m[1]) : 0;
    function purchaseOf(base) { return ceilTo(base + parts.design + parts.pattern + parts.lining + cont, ROUND_STEP); }
    var out = Object.assign(b, { estimate: b.base, design: parts.design, pattern: parts.pattern, lining: parts.lining, contingency: cont,
      items: items, purchase: purchaseOf(b.base), byFabric: {} });
    api.FABRIC_ORDER.forEach(function (fab) {
      var widths = SCHEMA.fabrics[fab].widths.slice();
      if (fab === rec.fabric && widths.indexOf(rec.fabric_width) < 0) { widths.push(rec.fabric_width); widths.sort(function (x, y) { return x - y; }); }
      out.byFabric[fab] = widths.map(function (w) {
        var alt = Object.assign({}, rec, { fabric: fab, fabric_width: w });
        return { width: w, purchase: purchaseOf(baseEstimate(model, kind, alt).base) };
      });
    });
    return out;
  }

  function estimateLength(kind, style, opts, heightIn) {
    var ratio = styleInfo(kind, style).ratio;
    if (kind === "upper" && style === "kurta" && opts && opts.kurta_length === "short") ratio = SCHEMA.kurta_short_ratio;
    return ratio * heightIn;
  }

  // ---------- model sanity (a model/app mismatch must fail loudly) ----------
  function checkModel(model) {
    var problems = [];
    try {
      if (!model || model.schema_version !== EXPECTED_SCHEMA) return ["The model file is from a different version (schema " + (model && model.schema_version) + ", expected " + EXPECTED_SCHEMA + ")."];
      setup(model);
      ["upper", "lower"].forEach(function (kind) {
        var g = model[kind];
        if (!g || !g.model || ["gbr", "forest", "mlp"].indexOf(g.model.type) < 0) { problems.push(kind + ": unsupported model type"); return; }
        var rec = { style: SCHEMA.garments[kind].order[0], fabric: "shirting", fit: 1, fabric_width: 44, length: 30, sleeve_len: 10, arm: 25, opts: {} };
        Object.keys(api.FIELDS).forEach(function (f) { rec[f] = (api.FIELDS[f].typ_min + api.FIELDS[f].typ_max) / 2; });
        rec.length = 30; rec.fabric_width = 44;
        try { var v = predictMeters(model, kind, rec); if (!isFinite(v) || v <= 0) problems.push(kind + ": test prediction is not a positive number"); }
        catch (e) { problems.push(kind + ": " + e.message); }
      });
    } catch (e) { problems.push(e.message); }
    return problems;
  }

  // ---------- the assistant: what do we still need to know? ----------
  function analyze(state, model) {
    if (M !== model) setup(model);
    var unit = state.unit;
    var kinds = ["upper", "lower"].filter(function (k) { return !!state[k].style; });
    var use = { upper: kinds.indexOf("upper") >= 0, lower: kinds.indexOf("lower") >= 0 };
    var FIELDS = api.FIELDS;

    var res = {
      kinds: kinds, questions: [], missing: { upper: [], lower: [] }, errors: {},
      ready: { upper: false, lower: false }, inputs: {}, assumptions: [], estimatedLength: {}, none: kinds.length === 0
    };
    function err(field, msg) { if (!res.errors[field]) res.errors[field] = msg; }
    function ask(q) { res.questions.push(q); }
    var blocked = { upper: false, lower: false };
    function block(q) {
      q.blocking = true; ask(q);
      (q.scope === "all" ? kinds : [q.scope]).forEach(function (k) { blocked[k] = true; });
    }
    function inch(k) { var v = parseNum(state.values[k]); return isNaN(v) ? NaN : toIn(v, unit); }
    function answered(id) { return !!(state.answers && state.answers[id]); }
    function patchOf(k, obj) { var p = {}; p[k] = obj; return p; }
    function keep(id) { var p = { answers: {} }; p.answers[id] = "ok"; return p; }
    function soft(q) { if (!answered(q.id)) { q.blocking = false; ask(q); } }
    function good(f) { return !isNaN(inch(f)) && !res.errors[f]; }
    function rangeText(f) { return fmtLen(FIELDS[f].min, unit) + " and " + fmtLen(FIELDS[f].max, unit); }

    // measurements each chosen garment needs (waist is shared, so it is asked once)
    var needed = {};
    kinds.forEach(function (k) { needed[k] = api.MEASURE[k].slice(); });
    var seen = {}, present = [];
    kinds.forEach(function (k) { needed[k].forEach(function (f) { if (!seen[f]) { seen[f] = 1; if (!isNaN(inch(f))) present.push(f); } }); });

    // 1) wrong-unit check
    var unitQuestion = false;
    if (unit === "in" && !answered("unit_cm")) {
      var tooBig = present.filter(function (f) { return inch(f) > FIELDS[f].max; });
      if (tooBig.length >= 3) {
        unitQuestion = true;
        block({ id: "unit_cm", scope: "all",
          text: "Several values look like centimetres (" + tooBig.slice(0, 3).map(function (f) { return FIELDS[f].label.toLowerCase(); }).join(", ") + "). Are your measurements in cm?",
          options: [{ label: "Yes, switch to cm", patch: { unit: "cm" } }, { label: "No, keep inches", patch: { answers: { unit_cm: "keep" } } }] });
      }
    }
    if (unit === "cm" && !answered("unit_in")) {
      var tooSmall = present.filter(function (f) { return inch(f) < FIELDS[f].min; });
      if (tooSmall.length >= 3) {
        unitQuestion = true;
        block({ id: "unit_in", scope: "all",
          text: "Several values look like inches (" + tooSmall.slice(0, 3).map(function (f) { return FIELDS[f].label.toLowerCase(); }).join(", ") + "). Are your measurements in inches?",
          options: [{ label: "Yes, switch to inches", patch: { unit: "in" } }, { label: "No, keep cm", patch: { answers: { unit_in: "keep" } } }] });
      }
    }

    // 2) missing or impossible measurements
    kinds.forEach(function (k) {
      needed[k].forEach(function (f) {
        var raw = state.values[f], v = inch(f);
        if (isNaN(v)) {
          if (raw != null && String(raw).trim() !== "") err(f, "Enter a number, for example 15.5 or 15 1/2.");
          if (res.missing[k].indexOf(f) < 0) res.missing[k].push(f);
        } else if (v <= 0) {
          err(f, FIELDS[f].label + " must be more than zero.");
        } else if (!unitQuestion && (v < FIELDS[f].min || v > FIELDS[f].max)) {
          err(f, FIELDS[f].label + " should be between " + rangeText(f) + ".");
        }
      });
    });

    // 3) height, only when a length is to be estimated from it
    var needHeight = kinds.some(function (k) { return state[k].useHeight; });
    var heightIn = parseHeight(state.height, unit);
    var hr = FIELDS.height;
    if (needHeight) {
      if (isNaN(heightIn)) {
        block({ id: "height", scope: "all", kind: "number", inputKey: "height",
          text: "What is your height? I will estimate the garment length from it.",
          placeholder: unit === "cm" ? "e.g. 170" : "e.g. 5'7\" or 67" });
        kinds.forEach(function (k) { if (state[k].useHeight) res.missing[k].push("length"); });
      } else if (heightIn < hr.min || heightIn > hr.max) {
        err("height", "Height should be between " + fmtLen(hr.min, unit) + " and " + fmtLen(hr.max, unit) + ".");
        kinds.forEach(function (k) { if (state[k].useHeight) blocked[k] = true; });
      }
    }

    // 4) per garment: length, half-sleeve length, cloth width
    var inputs = { upper: {}, lower: {} };
    kinds.forEach(function (k) {
      var side = state[k], style = side.style, info = styleInfo(k, style);
      var fabric = side.fabric || info.fabric, fab = SCHEMA.fabrics[fabric], name = info.noun;
      var opts = Object.assign(defaultOpts(k, style), side.opts || {});
      var len = NaN;
      if (side.useHeight) {
        if (!isNaN(heightIn) && heightIn >= hr.min && heightIn <= hr.max) {
          len = estimateLength(k, style, opts, heightIn);
          res.estimatedLength[k] = len;
          res.assumptions.push("The " + name + " length (" + fmtLen(len, unit) + ") is estimated from your height.");
        }
      } else {
        len = parseNum(side.length); len = isNaN(len) ? NaN : toIn(len, unit);
        if (isNaN(len)) {
          res.missing[k].push("length");
          block({ id: "length_" + k, scope: k,
            text: "How long should the " + name + " be, " + (k === "upper" ? "from the top of the shoulder to the hem" : "from the waist to the hem") + "? You can also let me estimate it from your height.",
            options: [{ label: "I will type the length", focus: k + ".length" }, { label: "Estimate from my height", patch: patchOf(k, { useHeight: true }) }] });
        } else if (len <= 0) {
          err(k + ".length", "Length must be more than zero.");
        } else if (len < info.len[0] || len > info.len[1]) {
          err(k + ".length", "A " + name + " length should be between " + fmtLen(info.len[0], unit) + " and " + fmtLen(info.len[1], unit) + ".");
        }
      }
      var sleeveLen = NaN;
      if (k === "upper" && style === "shirt" && opts.sleeve === "half") {
        sleeveLen = parseNum(side.halfLen); sleeveLen = isNaN(sleeveLen) ? NaN : toIn(sleeveLen, unit);
        var sr = FIELDS.sleeve_len;
        if (isNaN(sleeveLen)) {
          res.missing[k].push("halfLen");
          block({ id: "halflen", scope: k,
            text: "How long should the half sleeve be? A standard half sleeve is about " + fmtLen(api.HALF_DEFAULT, unit) + ".",
            options: [{ label: "Standard (" + fmtLen(api.HALF_DEFAULT, unit) + ")", patch: patchOf(k, { halfLen: inUnit(api.HALF_DEFAULT, unit), halfLenAssumed: true }) },
                      { label: "I will type it", focus: "upper.halfLen" }] });
        } else if (sleeveLen < sr.min || sleeveLen > sr.max) {
          err("upper.halfLen", "A half sleeve should be between " + fmtLen(sr.min, unit) + " and " + fmtLen(sr.max, unit) + ".");
        } else if (side.halfLenAssumed) {
          res.assumptions.push("A standard half-sleeve length of " + fmtLen(sleeveLen, unit) + " is assumed.");
        }
      }
      var w = side.width;
      if (w == null || isNaN(parseNum(w))) {
        res.missing[k].push("width");
        var wopts = fab.widths.map(function (x) { return { label: x + "″ wide", patch: patchOf(k, { width: x, widthAssumed: false }) }; });
        wopts.push({ label: "Not sure (use " + fab.dflt + "″)", patch: patchOf(k, { width: fab.dflt, widthAssumed: true }) });
        block({ id: "width_" + k, scope: k,
          text: "How wide is the " + fab.label.toLowerCase() + " for the " + name + "? " + fab.width_note + " Wider cloth needs fewer meters.", options: wopts });
      } else {
        w = parseNum(w);
        var wr = FIELDS.fabric_width;
        if (w < wr.min || w > wr.max) err(k + ".width", "Fabric width should be between " + wr.min + "″ and " + wr.max + "″.");
        else if (side.widthAssumed) res.assumptions.push("A " + w + "″ wide " + fab.label.toLowerCase() + " is assumed for the " + name + ".");
      }
      inputs[k] = { length: len, sleeve_len: sleeveLen, fabric_width: parseNum(w), fabric: fabric, style: style, opts: opts };
    });
    if (state.fit == null && kinds.length) {
      block({ id: "fit", scope: "all",
        text: "How should it fit? Slim sits close to the body, regular is the usual cut, relaxed is roomy.",
        options: api.FIT_NAMES.map(function (n, i) { return { label: n, patch: { fit: i } }; }) });
    }

    // 5) sanity checks that ask, but never block
    var lowStyle = state.lower.style, lowOpts = inputs.lower && inputs.lower.opts ? inputs.lower.opts : {};
    if (use.upper && good("collar") && good("neck")) {
      var d = inch("collar") - inch("neck");
      if (d < 0 || d > 2) {
        var fixed = {}; fixed.collar = inUnit(inch("neck") + 0.75, unit);
        soft({ id: "collar_neck", scope: "upper",
          text: "Your collar is " + fmtLen(inch("collar"), unit) + " and your neck is " + fmtLen(inch("neck"), unit) + ". A collar is normally neck plus ½–1 in. Which should I use?",
          options: [{ label: "Set collar to " + fmtLen(inch("neck") + 0.75, unit), patch: { values: fixed } }, { label: "Keep both as entered", patch: keep("collar_neck") }] });
      }
    }
    if (use.upper && good("stomach") && good("chest") && inch("stomach") > inch("chest") + 4) {
      soft({ id: "stomach_big", scope: "upper",
        text: "Your stomach (" + fmtLen(inch("stomach"), unit) + ") is much larger than your chest (" + fmtLen(inch("chest"), unit) + "). I will cut the body panels to the stomach. Is that right?",
        options: [{ label: "Yes, that is right", patch: keep("stomach_big") }, { label: "Let me recheck", focus: "stomach" }] });
    }
    if (use.upper && good("shoulder") && good("chest")) {
      var ratio = inch("shoulder") / inch("chest");
      if (ratio < 0.34 || ratio > 0.54) {
        soft({ id: "shoulder_ratio", scope: "upper",
          text: "A shoulder of " + fmtLen(inch("shoulder"), unit) + " is unusual next to a chest of " + fmtLen(inch("chest"), unit) + ". Did you measure around the shoulders instead of across the back?",
          options: [{ label: "It is correct", patch: keep("shoulder_ratio") }, { label: "Let me recheck", focus: "shoulder" }] });
      }
    }
    if (use.lower && good("waist") && good("hips") && inch("hips") < inch("waist")) {
      soft({ id: "hips_waist", scope: "lower",
        text: "Your hips (" + fmtLen(inch("hips"), unit) + ") are smaller than your waist (" + fmtLen(inch("waist"), unit) + "). That is possible, but often a swapped number. Is it right?",
        options: [{ label: "Yes, it is right", patch: keep("hips_waist") }, { label: "Let me recheck", focus: "hips" }] });
    }
    if (use.lower && good("thigh") && good("knee") && inch("knee") >= inch("thigh") * 0.9) {
      soft({ id: "knee_thigh", scope: "lower",
        text: "Your knee (" + fmtLen(inch("knee"), unit) + ") is almost as big as your thigh (" + fmtLen(inch("thigh"), unit) + "). The knee is usually about two thirds of the thigh. Is it right?",
        options: [{ label: "Yes, it is right", patch: keep("knee_thigh") }, { label: "Let me recheck", focus: "knee" }] });
    }
    if (use.lower && good("jhola") && inputs.lower.length > 0 && inch("jhola") > inputs.lower.length * 0.45) {
      soft({ id: "jhola_long", scope: "lower",
        text: "A jhola (crotch depth) of " + fmtLen(inch("jhola"), unit) + " is almost half of the " + fmtLen(inputs.lower.length, unit) + " length. Is it right?",
        options: [{ label: "Yes, it is right", patch: keep("jhola_long") }, { label: "Let me recheck", focus: "jhola" }] });
    }
    if (use.lower && good("knee") && good("hem")) {
      var hem = inch("hem"), knee = inch("knee"), cut = lowOpts.cut;
      if (lowStyle === "pant" && cut === "straight" && hem > knee + 2.5) {
        soft({ id: "cut_bell", scope: "lower",
          text: "The hem opening (" + fmtLen(hem, unit) + ") is much wider than the knee (" + fmtLen(knee, unit) + "), which looks like a bell bottom. The cut is set to straight stitch.",
          options: [{ label: "Change to bell bottom", patch: patchOf("lower", { opts: { cut: "bell" } }) }, { label: "Keep straight stitch", patch: keep("cut_bell") }] });
      } else if (lowStyle === "pant" && cut === "straight" && hem < knee * 0.82) {
        soft({ id: "cut_narrow", scope: "lower",
          text: "The hem opening (" + fmtLen(hem, unit) + ") is much narrower than the knee (" + fmtLen(knee, unit) + "), which looks like a narrow cut. The cut is set to straight stitch.",
          options: [{ label: "Change to narrow", patch: patchOf("lower", { opts: { cut: "narrow" } }) }, { label: "Keep straight stitch", patch: keep("cut_narrow") }] });
      } else if (lowStyle === "pant" && cut === "bell" && hem < knee * 1.1) {
        soft({ id: "bell_hem", scope: "lower",
          text: "A bell bottom is wider at the hem than at the knee. Your hem opening (" + fmtLen(hem, unit) + ") is about the same as the knee (" + fmtLen(knee, unit) + "). Is it right?",
          options: [{ label: "Yes, it is right", patch: keep("bell_hem") }, { label: "Let me recheck", focus: "hem" }] });
      } else if (lowStyle === "pant" && cut === "narrow" && hem > knee * 0.95) {
        soft({ id: "narrow_hem", scope: "lower",
          text: "A narrow pant tapers toward the hem. Your hem opening (" + fmtLen(hem, unit) + ") is about the same as the knee (" + fmtLen(knee, unit) + "). Is it right?",
          options: [{ label: "Yes, it is right", patch: keep("narrow_hem") }, { label: "Let me recheck", focus: "hem" }] });
      } else if (lowStyle === "aligarh" && hem > 14) {
        soft({ id: "hem_aligarh", scope: "lower",
          text: "An Aligarh pajama is fitted at the ankle, usually " + fmtLen(9, unit) + " to " + fmtLen(12, unit) + ". Your hem opening is " + fmtLen(hem, unit) + ". Is it right?",
          options: [{ label: "Yes, keep it", patch: keep("hem_aligarh") }, { label: "Let me recheck", focus: "hem" }] });
      } else if (lowStyle !== "aligarh" && cut !== "narrow" && hem < knee * 0.55) {
        soft({ id: "hem_narrow", scope: "lower",
          text: "The hem opening (" + fmtLen(hem, unit) + ") is very narrow. A foot usually needs at least " + fmtLen(13, unit) + " to pass through. Is it right?",
          options: [{ label: "Yes, it is right", patch: keep("hem_narrow") }, { label: "Let me recheck", focus: "hem" }] });
      }
    }

    // 6) assemble the record for each garment and decide if it is ready
    var fitVal = state.fit == null ? NaN : state.fit;
    kinds.forEach(function (k) {
      var inp = inputs[k], rec = { style: inp.style, fabric: inp.fabric, fit: fitVal, fabric_width: inp.fabric_width,
        length: inp.length, sleeve_len: inp.sleeve_len, opts: inp.opts, height: (!isNaN(heightIn) && heightIn >= hr.min && heightIn <= hr.max) ? heightIn : null };
      var complete = !isNaN(fitVal) && !isNaN(inp.length) && !isNaN(inp.fabric_width);
      needed[k].forEach(function (f) { var v = inch(f); rec[f] = v; if (isNaN(v)) complete = false; });
      if (k === "upper") rec.arm = inch("arm");
      if (k === "upper" && inp.style === "shirt" && inp.opts.sleeve === "half" && isNaN(inp.sleeve_len)) complete = false;
      var hasErr = needed[k].some(function (f) { return res.errors[f]; }) || !!res.errors[k + ".length"] || !!res.errors[k + ".width"] ||
        !!(k === "upper" && res.errors["upper.halfLen"]) || (state[k].useHeight && !!res.errors.height);
      res.ready[k] = complete && !hasErr && !blocked[k];
      res.inputs[k] = rec;

      // unusual but possible values: accepted after the person confirms them
      if (complete && !hasErr && !answered("unusual_" + k) && !unitQuestion) {
        var odd = [], g = model[k];
        needed[k].forEach(function (f) {
          var r = FIELDS[f], tr = g.ranges[f], v = rec[f];
          if (v < r.typ_min || v > r.typ_max || (tr && (v < tr[0] || v > tr[1]))) odd.push(f);
        });
        if (odd.length) {
          soft({ id: "unusual_" + k, scope: k, info: true,
            text: "These values are outside the usual range: " + odd.map(function (f) { return FIELDS[f].label.toLowerCase(); }).join(", ") +
              ". They are accepted, but the estimate is less reliable for unusual sizes. Please confirm they are correct.",
            options: [{ label: "They are correct", patch: keep("unusual_" + k) }, { label: "Let me recheck", focus: odd[0] }] });
        }
      }
    });

    res.questions.sort(function (a, b) { return (b.blocking ? 1 : 0) - (a.blocking ? 1 : 0); });
    return res;
  }

  function computeAll(state, model) {
    var a = analyze(state, model);
    a.results = {};
    a.kinds.forEach(function (k) { if (a.ready[k]) a.results[k] = estimate(model, k, a.inputs[k], state[k].extras); });
    a.totals = null;
    var done = a.kinds.filter(function (k) { return a.ready[k]; });
    if (done.length) {
      a.totals = done.reduce(function (t, k) {
        var r = a.results[k];
        t.estimate += r.estimate; t.purchase += r.purchase; t.design += r.design; t.pattern += r.pattern; t.lining += r.lining; t.contingency += r.contingency; return t;
      }, { estimate: 0, purchase: 0, design: 0, pattern: 0, lining: 0, contingency: 0 });
    }
    return a;
  }

  api.setup = setup; api.setRef = setRef; api.chartLookup = chartLookup; api.baselineEstimate = baselineEstimate; api.baseEstimate = baseEstimate;
  api.allowanceDefs = allowanceDefs; api.itemAvailable = itemAvailable; api.cleanExtras = cleanExtras; api.checkModel = checkModel;
  api.parseNum = parseNum; api.parseHeight = parseHeight; api.toIn = toIn; api.fromIn = fromIn;
  api.fmtLen = fmtLen; api.inUnit = inUnit; api.r1 = r1; api.ceilTo = ceilTo;
  api.styleLabel = styleLabel; api.styleInfo = styleInfo; api.defaultOpts = defaultOpts; api.optionList = optionList; api.optValue = optValue;
  api.featureRow = featureRow; api.predictMeters = predictMeters; api.estimate = estimate; api.estimateLength = estimateLength;
  api.analyze = analyze; api.computeAll = computeAll;
  return api;
});
