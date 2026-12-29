// Turns the calculator state plus the engine's analysis into a plain "report"
// object. The PDF, the print view, saved calculations and the copied shopping
// list all use this one object, so they always show the same real numbers.
import { E, MODEL, STATUS_TEXT, DISCLAIMER, fmtM } from "./calc.js";
import { optSummary, extraLabels } from "./calcState.js";

export function buildReport(state, a) {
  const unit = state.unit;
  const items = [];
  a.kinds.forEach((k) => {
    if (!a.ready[k]) return;
    const s = state[k], v = a.inputs[k], r = a.results[k];
    const F = E.FABRICS[v.fabric];
    const meas = [];
    meas.push(["Length", E.fmtLen(v.length, unit) + (s.useHeight ? " (from height)" : "")]);
    E.MEASURE[k].forEach((f) => {
      const n = E.parseNum(state.values[f]);
      if (!isNaN(n)) meas.push([E.FIELDS[f].label, E.fmtLen(E.toIn(n, unit), unit)]);
    });
    const warnings = r.warnings.slice();
    if (v.style === "indowestern" || v.style === "jodhpuri") {
      warnings.push("The chart scope (jacket only or jacket + trousers) is not confirmed. This value is treated as the jacket only; add a pant separately for trousers.");
    }
    items.push({
      kind: k,
      title: E.styleLabel(k, v.style),
      options: optSummary(k, s, unit),
      extras: extraLabels(s),
      fabric: F.label,
      width: v.fabric_width,
      measurements: meas,
      estimate: r.estimate, design: r.design, pattern: r.pattern, lining: r.lining, contingency: r.contingency, purchase: r.purchase,
      method: r.method === "chart" ? "Provisional tailor chart (" + r.chartMethod + ")" : "Machine-learning model",
      chart: r.chart, model: r.model,
      warnings,
    });
  });
  const totals = items.length > 1
    ? { estimate: items.reduce((t, i) => t + i.estimate, 0), purchase: items.reduce((t, i) => t + i.purchase, 0) }
    : null;
  return {
    createdAt: new Date().toISOString(),
    unit,
    fit: state.fit == null ? "" : E.FIT_NAMES[state.fit],
    items, totals,
    status: STATUS_TEXT, disclaimer: DISCLAIMER,
    modelVersion: MODEL.version,
  };
}

export function reportTitle(rep) {
  return rep.items.map((i) => i.title).join(" + ") || "Fabric estimate";
}

export function reportText(rep) {
  const lines = ["Fabric estimate" + (rep.fit ? " (" + rep.fit.toLowerCase() + " fit)" : "") + " - StitchWise AI"];
  rep.items.forEach((i) => {
    lines.push(i.title.toUpperCase() + (i.options.length ? " (" + i.options.join(", ") + ")" : ""));
    lines.push("  Estimated base consumption: " + fmtM(i.estimate) + " m");
    lines.push("  Design +" + fmtM(i.design) + " m, pattern matching +" + fmtM(i.pattern) + " m, lining +" + fmtM(i.lining) + " m, cutting contingency +" + fmtM(i.contingency) + " m");
    lines.push("  Recommended purchase: " + fmtM(i.purchase) + " m of " + i.fabric.toLowerCase() + ", " + i.width + "\" wide");
  });
  if (rep.totals) {
    lines.push("TOTAL ESTIMATED CONSUMPTION: " + fmtM(rep.totals.estimate) + " m");
    lines.push("RECOMMENDED PURCHASE: " + fmtM(rep.totals.purchase) + " m");
  }
  lines.push(rep.status);
  lines.push(rep.disclaimer);
  return lines.join("\n");
}
