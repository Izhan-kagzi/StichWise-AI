import Tape from "../Tape.jsx";
import { E, REF, STATUS_TEXT, fmtM, plusM } from "../../lib/calc.js";
import { chooseCloth, optSummary } from "../../lib/calcState.js";

export default function ResultCard({ kind, state, a, item, act }) {
  const v = a.inputs[kind], r = a.results[kind];
  const info = E.styleInfo(kind, v.style), F = E.FABRICS[v.fabric];
  const details = optSummary(kind, state[kind], state.unit);
  const hasLining = E.allowanceDefs(v.style).some((d) => d.category === "lining");
  const bl = r.baseline;
  const methodText = r.method === "chart" ? "Provisional tailor chart (" + r.chartMethod + ")" : "Machine-learning model (trained on simulated cutting data and the provisional charts)";
  const chartText = r.chart != null ? fmtM(r.chart) + " m" + (r.chartRows.length ? " (rows: " + r.chartRows.join(", ") + ")" : "") : (REF.chart[v.style] ? "Not available for these inputs" : "No chart for this garment");
  const blText = bl != null
    ? fmtM(REF.baselines.garments[v.style].meters) + " m at 58″" + (v.fabric_width !== 58 ? ", about " + fmtM(bl) + " m at " + v.fabric_width + "″ (rough 58/width rule)" : "")
    : "None supplied for this garment";
  const parts = [
    ["Estimated base consumption", fmtM(r.estimate) + " m", "base"],
    ["Design allowance", plusM(r.design)],
    ["Pattern-matching allowance", plusM(r.pattern)],
  ];
  if (hasLining || r.lining > 0) parts.push(["Lining consumption", plusM(r.lining)]);
  parts.push(["Cutting contingency", plusM(r.contingency)]);

  return (
    <article className="res">
      <header className="res-head">
        <div>
          <h3>{info.label}</h3>
          <p>{details.concat([F.label + " · " + v.fabric_width + "″ wide", E.FIT_NAMES[state.fit] + " fit"]).join(" · ")}</p>
        </div>
        <div className="res-buy"><span>Recommended purchase</span><strong>{fmtM(r.purchase)} m</strong></div>
      </header>

      <div className="breakdown">
        {parts.map(([t, val, cls]) => <div key={t} className={"bd-row" + (cls ? " " + cls : "")}><span>{t}</span><strong>{val}</strong></div>)}
        <div className="bd-row total"><span>Recommended purchase</span><strong>{fmtM(r.purchase)} m</strong></div>
      </div>
      <Tape r={r} />

      <details className="how-box">
        <summary>Measurements entered</summary>
        <dl className="rv-list">{item.measurements.map(([t, val]) => <div key={t}><dt>{t}</dt><dd>{val}</dd></div>)}</dl>
      </details>
      <details className="how-box">
        <summary>How this was calculated</summary>
        <dl className="rv-list how">
          <div><dt>Prediction method</dt><dd>{methodText}</dd></div>
          <div><dt>Reference chart value</dt><dd>{chartText}</dd></div>
          <div><dt>Tailor baseline</dt><dd>{blText}</dd></div>
          <div><dt>Model estimate</dt><dd>{fmtM(r.model)} m</dd></div>
          <div><dt>Verification status</dt><dd>Unverified. {STATUS_TEXT}</dd></div>
        </dl>
      </details>
      {item.warnings.length > 0 && <div className="assume">{item.warnings.map((t) => <span key={t}>{t}</span>)}</div>}

      <div className="opts no-print">
        <div className="opts-title">Other cloth you could buy (recommended purchase)</div>
        {E.FABRIC_ORDER.map((fab) => (
          <div className="opt-row" key={fab}>
            <span className="fl">{E.FABRICS[fab].label}</span>
            {r.byFabric[fab].map((o) => {
              const on = fab === v.fabric && o.width === v.fabric_width;
              return (
                <button key={o.width} type="button" className={"opt" + (on ? " on" : "")} aria-pressed={on} onClick={() => act((st) => chooseCloth(st, kind, fab, o.width))}>
                  <span>{on ? "Selected · " + o.width + "″" : o.width + "″ wide"}</span>
                  <strong>{fmtM(o.purchase)} m</strong>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </article>
  );
}
