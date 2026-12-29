import { MODEL, REF, E, fmtM } from "../lib/calc.js";
import Icon from "./Icon.jsx";

// What is rule-based and what is machine learning, in plain words.
export function MethodSplit() {
  return (
    <div className="split">
      <div className="split-card">
        <span className="tag tag-ml">Machine learning</span>
        <h3>The base estimate</h3>
        <p>A gradient-boosted decision-tree model, one per garment style, predicts the base cloth needed from your measurements, style options, fit and fabric width. It runs entirely in your browser.</p>
        <p>The model has the basic rules of cutting built in: a bigger measurement, a longer garment, a looser fit, full sleeves or a bell cut never needs less cloth, and wider cloth never needs more. Training is rejected if any check breaks these rules.</p>
        <p>It was trained on <strong>simulated cutting data</strong> and on rows taken from the <strong>provisional tailor charts</strong>. It has not been trained or tested on real tailoring records yet.</p>
      </div>
      <div className="split-card">
        <span className="tag tag-rule">Rule-based</span>
        <h3>Everything around it</h3>
        <ul className="ticks">
          <li>Chart lookup and interpolation between chart sizes (no values outside the chart).</li>
          <li>Tailor baselines and a rough 58/width rule for other cloth widths.</li>
          <li>Design, pattern-matching and lining allowances (tailor rules of thumb, unverified).</li>
          <li>A cutting contingency of {fmtM(REF.allowances.contingency_m[0])} to {fmtM(REF.allowances.contingency_m[1])} m, then rounding up to the next 5 cm.</li>
          <li>Unit conversion, input checks and the questions the assistant asks.</li>
        </ul>
      </div>
    </div>
  );
}

export function MethodFlow() {
  const steps = [
    ["Base estimate", "For each garment the app uses either the model or the chart interpolation, whichever agreed better with held-out chart rows. The result card tells you which one was used."],
    ["Allowances", "Optional design, pattern-matching and lining allowances are added. They are only offered where the model does not already see that information, so nothing is counted twice."],
    ["Cutting contingency", "A small safety margin is added for cutting."],
    ["Rounding", "The total is rounded up to the next 5 cm to give the recommended purchase."],
  ];
  return (
    <ol className="flow">
      {steps.map(([t, d], i) => (
        <li key={t}><span className="flow-n">{i + 1}</span><div><strong>{t}</strong><p>{d}</p></div></li>
      ))}
    </ol>
  );
}

export function ModelFacts() {
  const d = MODEL.data, mu = MODEL.upper.metrics, ml = MODEL.lower.metrics;
  const rows = [
    ["Model version", MODEL.version],
    ["Trained", MODEL.created_at.slice(0, 10)],
    ["Simulated jobs used", d.synthetic_orders.upper.toLocaleString() + " upper, " + d.synthetic_orders.lower.toLocaleString() + " bottom wear"],
    ["Real tailoring records used", String(d.real_records)],
    ["Held-out simulated error", "about " + mu.test_synthetic.mae_cm.toFixed(0) + " cm (upper), " + ml.test_synthetic.mae_cm.toFixed(0) + " cm (bottom wear)"],
    ["Accuracy on real garments", "Not yet measured"],
  ];
  return (
    <dl className="facts">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

export function Honesty() {
  return (
    <div className="callout callout-warn">
      <Icon name="alert" size={20} />
      <div>
        <strong>Prototype, not yet verified</strong>
        <div>{MODEL.status.label}. The error figure above is measured on simulated jobs, which already contain about {MODEL.upper.metrics.noise_floor_cm.toFixed(0)} cm of unavoidable noise, so it says little about real garments. Treat every result as an estimate and confirm it with your tailor.</div>
      </div>
    </div>
  );
}
export const supportedCount = () => Object.keys(E.GARMENTS.upper.styles).length + Object.keys(E.GARMENTS.lower.styles).length;
