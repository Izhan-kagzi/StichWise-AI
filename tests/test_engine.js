// Run: node tests/test_engine.js   (needs python3 for the parity check)
const fs = require("fs"), path = require("path"), cp = require("child_process"), assert = require("assert");
const root = path.join(__dirname, "..");
const E = require(path.join(root, "src/engine.js"));
const model = JSON.parse(fs.readFileSync(path.join(root, "model.json"), "utf8"));
const refOut = cp.spawnSync("python3", ["-c", "import sys,json;sys.path.insert(0,sys.argv[1]);import reference;print(json.dumps(reference.export_for_web()))", root], { encoding: "utf8" });
assert.strictEqual(refOut.status, 0, refOut.stderr);
const refData = JSON.parse(refOut.stdout);
E.setup(model, refData);
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

const vals = { collar: "15.5", neck: "15", shoulder: "17.5", bicep: "13", arm: "25", chest: "40", stomach: "38", waist: "36",
  hips: "40", thigh: "24", knee: "16", hem: "16", jhola: "11.5" };
const mkState = (o) => Object.assign({ unit: "in", fit: 1, height: "", answers: {}, values: Object.assign({}, vals),
  upper: { style: null, opts: {}, length: "", width: null }, lower: { style: null, opts: {}, length: "", width: null } }, o);
const side = (kind, style, fabric, length, width, opts) => ({ style, fabric, length: String(length), width, opts: Object.assign(E.defaultOpts(kind, style), opts || {}), halfLen: "" });

// ---- Python parity over every style and option ----
const cases = [];
const base = { fit: 1, collar: 15.5, neck: 15, shoulder: 17.5, bicep: 13, arm: 25, chest: 40, stomach: 38, waist: 36, hips: 40, thigh: 24, knee: 16, hem: 16, jhola: 11.5 };
for (const kind of ["upper", "lower"]) for (const style of model.schema.garments[kind].order) {
  const info = model.schema.garments[kind].styles[style];
  const optNames = info.options;
  const combos = [{}];
  optNames.forEach(o => { const cur = combos.splice(0); model.schema.options[o].choices.forEach(c => cur.forEach(x => combos.push(Object.assign({}, x, { [o]: c[0] })))); });
  combos.forEach(opts => [["shirting", 44], ["suiting", 58], ["shirting", 36]].forEach(([fabric, w]) =>
    cases.push(Object.assign({ kind, style, fabric, fabric_width: w, length: (info.len[0] + info.len[1]) / 2, sleeve_len: 10, opts }, base))));
}
const py = cp.spawnSync("python3", ["-c", `
import sys, json
sys.path.insert(0, ${JSON.stringify(root)})
import inference as I
m = I.load_model(${JSON.stringify(path.join(root, "model.json"))})
out = []
for c in json.load(sys.stdin):
    rec = dict(c); rec.update(c["opts"])
    out.append(I.predict_record(m, c["kind"], rec)["estimate_m"])
print(json.dumps(out))`], { input: JSON.stringify(cases), encoding: "utf8" });
assert.strictEqual(py.status, 0, py.stderr);
const ref = JSON.parse(py.stdout);
t("JS matches Python for " + cases.length + " style/option/fabric cases", () => {
  cases.forEach((c, i) => { const js = E.predictMeters(model, c.kind, Object.assign({}, c)); assert.ok(Math.abs(js - ref[i]) < 1e-9, c.style + " " + JSON.stringify(c.opts) + " " + js + " vs " + ref[i]); });
});

t("model check passes; wrong schema fails", () => {
  assert.deepStrictEqual(E.checkModel(model), []);
  assert.ok(E.checkModel(Object.assign({}, model, { schema_version: 1 })).length > 0); E.setup(model);
});

t("complete input gives estimate, allowance, purchase; total is the sum", () => {
  const s = mkState({ upper: side("upper", "kurta", "shirting", 40, 44), lower: side("lower", "pant", "suiting", 40, 58), generated: true });
  const a = E.computeAll(s, model);
  assert.ok(a.ready.upper && a.ready.lower, JSON.stringify(a.questions.map(q => q.id)));
  ["upper", "lower"].forEach(k => { const r = a.results[k]; assert.ok(r.purchase >= r.estimate + r.contingency - 1e-9); assert.ok(Math.abs(r.purchase / 0.05 - Math.round(r.purchase / 0.05)) < 1e-6); });
  assert.ok(Math.abs(a.totals.estimate - (a.results.upper.estimate + a.results.lower.estimate)) < 1e-9);
});

t("waist is asked once even with both garments", () => {
  const s = mkState({ upper: side("upper", "shirt", "shirting", 30, 44), lower: side("lower", "pant", "suiting", 40, 58) }); delete s.values.waist;
  const a = E.analyze(s, model);
  assert.deepStrictEqual(a.missing.upper.filter(f => f === "waist").concat(a.missing.lower.filter(f => f === "waist")).length, 2); // flagged for both, one input
  assert.strictEqual(Object.keys(a.errors).length, 0);
});

t("missing jhola blocks bottom wear only", () => {
  const s = mkState({ upper: side("upper", "blazer", "suiting", 30, 58), lower: side("lower", "pant", "suiting", 40, 58) }); delete s.values.jhola;
  const a = E.analyze(s, model);
  assert.ok(a.ready.upper && !a.ready.lower && a.missing.lower.indexOf("jhola") >= 0);
});

t("half-sleeve shirt asks for sleeve length", () => {
  const s = mkState({ upper: side("upper", "shirt", "shirting", 30, 44, { sleeve: "half" }) });
  const a = E.analyze(s, model);
  assert.ok(a.questions.some(q => q.id === "halflen") && !a.ready.upper);
  s.upper.halfLen = "10"; assert.ok(E.analyze(s, model).ready.upper);
});

t("missing fit, width and length each trigger a question", () => {
  let a = E.analyze(mkState({ fit: null, upper: side("upper", "shirt", "shirting", 30, 44) }), model);
  assert.ok(a.questions.some(q => q.id === "fit"));
  a = E.analyze(mkState({ upper: { style: "shirt", fabric: "shirting", opts: E.defaultOpts("upper", "shirt"), length: "", width: null } }), model);
  assert.ok(a.questions.some(q => q.id === "width_upper") && a.questions.some(q => q.id === "length_upper"));
});

t("impossible values are errors; unusual ones ask for confirmation", () => {
  let s = mkState({ upper: side("upper", "shirt", "shirting", 30, 44) }); s.values.chest = "120";
  assert.ok(E.analyze(s, model).errors.chest);
  s = mkState({ upper: side("upper", "shirt", "shirting", 30, 44) }); s.values.chest = "52";
  const a = E.analyze(s, model); assert.ok(!a.errors.chest);
});

t("cm values typed while in inches trigger the unit question", () => {
  const s = mkState({ upper: side("upper", "shirt", "shirting", 30, 44) });
  Object.assign(s.values, { collar: "39", neck: "38", shoulder: "44", chest: "100", stomach: "96", waist: "92", bicep: "33", arm: "63" });
  assert.ok(E.analyze(s, model).questions.some(q => q.id === "unit_cm"));
});

t("straight cut with a bell-like hem prompts a cut change", () => {
  const s = mkState({ lower: side("lower", "pant", "suiting", 40, 58) }); s.values.hem = "20";
  assert.ok(E.analyze(s, model).questions.some(q => q.id === "cut_bell"));
});

t("height can estimate length; short kurta is shorter", () => {
  const s = mkState({ height: "5'8\"", upper: Object.assign(side("upper", "kurta", "shirting", "", 44), { useHeight: true }) });
  const a1 = E.analyze(s, model); const normal = a1.estimatedLength.upper;
  s.upper.opts.kurta_length = "short"; assert.ok(E.analyze(s, model).estimatedLength.upper < normal);
});

t("estimates fall as cloth gets wider", () => {
  const rec = Object.assign({ style: "shirt", fabric: "shirting", fabric_width: 36, length: 30, sleeve_len: 10, opts: {} }, base);
  const a = E.predictMeters(model, "upper", rec); rec.fabric_width = 58;
  assert.ok(E.predictMeters(model, "upper", rec) < a);
});

// ---- Python parity for chart lookup, baselines and the full recommendation ----
t("chart lookup in JS matches Python (exact, between sizes, between widths, wide, outside)", () => {
  const probes = [["shirt", 40, null, 58], ["shirt", 40.5, null, 50], ["shirt", 40, null, 60], ["pant", 36, 40, 44], ["pant", 50, 40, 44],
    ["blazer", 43.2, 28, 54], ["salwaar", 37, 38, 56], ["indowestern", 41, 67, 44], ["jodhpuri", 45, 29, 36], ["shirt", 40, null, 30]];
  const py2 = cp.spawnSync("python3", ["-c", `
import sys, json
sys.path.insert(0, ${JSON.stringify(root)})
import charts as C
print(json.dumps([C.lookup(*p)["value"] for p in json.load(sys.stdin)]))`], { input: JSON.stringify(probes), encoding: "utf8" });
  assert.strictEqual(py2.status, 0, py2.stderr);
  const want = JSON.parse(py2.stdout);
  probes.forEach((p, i) => { const js = E.chartLookup(p[0], p[1], p[2], p[3]).value; if (want[i] == null) assert.strictEqual(js, null, JSON.stringify(p)); else assert.ok(Math.abs(js - want[i]) < 1e-9, JSON.stringify(p) + " " + js + " vs " + want[i]); });
});

t("full recommendation (base, extras, contingency, purchase) matches Python", () => {
  const rows = [];
  const mkRec = (kind, style, fabric, w, length, extras, opts) => Object.assign({ kind, style, fabric, fabric_width: w, length, sleeve_len: 25, opts: opts || {}, extras }, base);
  rows.push(mkRec("upper", "shirt", "shirting", 44, 29, ["checks"]));
  rows.push(mkRec("upper", "blazer", "suiting", 58, 27, ["double", "pockets"]));
  rows.push(mkRec("upper", "jodhpuri", "suiting", 54, 28, ["lining", "buttons"]));
  rows.push(mkRec("upper", "indowestern", "suiting", 58, 37, ["asym"]));
  rows.push(mkRec("upper", "kurta", "shirting", 44, 40, [], { kurta_length: "normal", collar_type: "chinese", daman: "round" }));
  rows.push(mkRec("lower", "pant", "suiting", 58, 40, ["turnup", "wide"], { cut: "straight" }));
  rows.push(mkRec("lower", "salwaar", "shirting", 44, 38, ["patiala", "cuffs"]));
  rows.push(mkRec("lower", "pant", "suiting", 50, 40, []));
  const py3 = cp.spawnSync("python3", ["-c", `
import sys, json
sys.path.insert(0, ${JSON.stringify(root)})
import inference as I, reference as R
m = I.load_model(${JSON.stringify(path.join(root, "model.json"))})
out = []
for c in json.load(sys.stdin):
    rec = dict(c); rec.update(c["opts"]); rec["height"] = None
    r = R.recommend(m, c["kind"], rec, c["extras"])
    out.append([r["base_m"], r["purchase_m"], r["design_m"], r["pattern_m"], r["lining_m"], r["method"]])
print(json.dumps(out))`], { input: JSON.stringify(rows), encoding: "utf8" });
  assert.strictEqual(py3.status, 0, py3.stderr);
  const want = JSON.parse(py3.stdout);
  rows.forEach((c, i) => {
    const r = E.estimate(model, c.kind, Object.assign({}, c, { height: null }), c.extras);
    assert.ok(Math.abs(r.estimate - want[i][0]) < 1e-9, c.style + " base " + r.estimate + " vs " + want[i][0]);
    assert.ok(Math.abs(r.purchase - want[i][1]) < 1e-9, c.style + " purchase " + r.purchase + " vs " + want[i][1]);
    assert.ok(Math.abs(r.design - want[i][2]) < 1e-9 && Math.abs(r.pattern - want[i][3]) < 1e-9 && Math.abs(r.lining - want[i][4]) < 1e-9, c.style + " parts");
    assert.strictEqual(r.method, want[i][5]);
  });
});

t("extras that would double count are removed", () => {
  assert.deepStrictEqual(E.cleanExtras("salwaar", {}, ["patiala", "dhoti"]), ["patiala"]);
  assert.deepStrictEqual(E.cleanExtras("salwaar", {}, ["patiala", "gathers"]).sort(), ["patiala"]);
  assert.deepStrictEqual(E.cleanExtras("pant", { cut: "bell" }, ["wide", "turnup"]), ["turnup"]);
  assert.deepStrictEqual(E.cleanExtras("kurta", {}, ["checks"]), []);
});

t("totals add each garment once and keep parts separate", () => {
  const s = mkState({ upper: Object.assign(side("upper", "blazer", "suiting", 27, 58), { extras: ["checks"] }), lower: Object.assign(side("lower", "pant", "suiting", 40, 58), { extras: [] }), generated: true });
  const a = E.computeAll(s, model);
  assert.ok(Math.abs(a.totals.purchase - (a.results.upper.purchase + a.results.lower.purchase)) < 1e-9);
  assert.ok(Math.abs(a.totals.pattern - a.results.upper.pattern) < 1e-9 && a.results.upper.pattern > 0 && a.results.lower.pattern === 0);
});
t("final purchase never grows with wider cloth, for every style and three body sizes", () => {
  const body = (c) => ({ collar: String(13.5 + c * .05), neck: String(13 + c * .05), shoulder: String(15.5 + c * .05), bicep: String(11 + c * .06),
    arm: "25", chest: String(c), stomach: String(c - 2), waist: String(c - 4), hips: String(c), thigh: String(c * .6), knee: String(c * .4), hem: "16", jhola: "11.5" });
  const G = model.schema.garments;
  for (const kind of ["upper", "lower"]) for (const style of G[kind].order) for (const c of [36, 40, 44]) {
    const info = G[kind].styles[style]; let prev = Infinity;
    for (const [fab, w] of [["shirting", 36], ["shirting", 44], ["suiting", 54], ["suiting", 58], ["suiting", 60]]) {
      const sd = side(kind, style, fab, Math.round((info.len[0] + info.len[1]) / 2), w);
      const empty = { style: null, opts: {}, length: "", width: null };
      const s = mkState({ values: body(c), generated: true, upper: kind === "upper" ? sd : empty, lower: kind === "lower" ? sd : empty });
      const r = E.computeAll(s, model).results[kind];
      assert.ok(r, style + " not ready");
      assert.ok(r.purchase <= prev + 0.05 + 1e-9, `${style} chest/hips ${c}: ${w} in needs ${r.purchase} m, more than narrower cloth (${prev} m)`);
      prev = r.purchase;
    }
  }
});
console.log(n + " tests passed");
