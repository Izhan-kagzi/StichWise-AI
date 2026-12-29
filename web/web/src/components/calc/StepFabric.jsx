import { E, REF } from "../../lib/calc.js";
import { pickFabric, setWidth, setWidthOther, toggleExtra, setFit, extraLabels, optSummary } from "../../lib/calcState.js";

function Cloth({ kind, state, act, a }) {
  const s = state[kind], info = E.styleInfo(kind, s.style);
  const fabric = s.fabric || info.fabric;
  const widths = E.FABRICS[fabric].widths;
  const isStd = s.width != null && widths.indexOf(s.width) >= 0;
  const defs = E.allowanceDefs(s.style).filter((d) => E.itemAvailable(d, s.opts));
  return (
    <section className="card step-card">
      <h3>{info.label}: fabric and extras</h3>
      <div className="group-label" id={"fl-" + kind}>Choose your fabric</div>
      <div className="fabrics" role="group" aria-labelledby={"fl-" + kind}>
        {E.FABRIC_ORDER.map((f) => {
          const F = E.FABRICS[f], on = f === fabric;
          return (
            <button key={f} type="button" className={"fabric" + (on ? " on" : "")} aria-pressed={on} onClick={() => act((st) => pickFabric(st, kind, f))}>
              {f === info.fabric && <span className="rec">Suggested</span>}
              <span className="fn">{F.label}</span>
              <span className="fa">{F.about}</span>
              <span className="fw">{F.width_note}</span>
            </button>
          );
        })}
      </div>
      <div className="wrow">
        <span className="group-label">Fabric width</span>
        {widths.map((w) => {
          const on = s.width === w;
          return <button key={w} type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => act((st) => setWidth(st, kind, w))}>{w}&Prime;</button>;
        })}
        <input className="chip-other" inputMode="decimal" placeholder="Other" aria-label={"Other fabric width in inches for " + info.label}
          value={s.width != null && !isStd ? String(s.width) : ""} onChange={(e) => act((st) => setWidthOther(st, kind, e.target.value))} />
        <span className="unit-note">inches</span>
      </div>
      {a.errors[kind + ".width"] && <p className="ferr" role="alert">{a.errors[kind + ".width"]}</p>}
      {defs.length > 0 && (
        <div className="optgroup">
          <div className="group-label">Extra fabric for design details (optional)</div>
          <div className="chips" role="group" aria-label="Extra fabric items">
            {defs.map((d) => {
              const rng = d.low === d.high ? "+" + d.low.toFixed(2) : "+" + d.low.toFixed(2) + "–" + d.high.toFixed(2);
              const on = (s.extras || []).indexOf(d.key) >= 0;
              const blocked = (s.extras || []).some((k) => {
                const o = defs.filter((x) => x.key === k)[0];
                return o && k !== d.key && ((o.excludes || []).indexOf(d.key) >= 0 || (d.excludes || []).indexOf(k) >= 0);
              });
              return <button key={d.key} type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on} disabled={blocked} title={d.note || ""} onClick={() => act((st) => toggleExtra(st, kind, d.key))}>{d.label} ({rng} m)</button>;
            })}
          </div>
          <p className="hint">Tailor's rules of thumb, unverified. Length, sleeve, cut and kurta options are already part of the estimate, so they are not repeated here.</p>
        </div>
      )}
    </section>
  );
}

export default function StepFabric({ state, act, a }) {
  const kinds = ["upper", "lower"].filter((k) => state[k].style);
  const [lo, hi] = REF.allowances.contingency_m;
  return (
    <div className="step-body">
      <div className="step-intro">
        <h2>Select fabric details</h2>
        <p>Choose the cloth and its width for each garment. Width matters: wider cloth usually needs fewer meters.</p>
      </div>
      {!kinds.length && <p className="empty">Choose a garment in step 1 first.</p>}
      {kinds.map((k) => <Cloth key={k} kind={k} state={state} act={act} a={a} />)}
      {kinds.length > 0 && (
        <section className="card step-card">
          <h3>Fit and cutting allowance</h3>
          <div className="group-label" id="fit-label">Fit</div>
          <div className="chips" role="group" aria-labelledby="fit-label">
            {E.FIT_NAMES.map((n, i) => <button key={n} type="button" className={"chip" + (state.fit === i ? " on" : "")} aria-pressed={state.fit === i} onClick={() => act((st) => setFit(st, i))}>{n}</button>)}
          </div>
          <p className="hint">Slim sits close to the body, regular is the usual cut, relaxed is roomy.</p>
          <p className="note-line">A cutting contingency of {lo.toFixed(2)} to {hi.toFixed(2)} m is added to each garment automatically, then the total is rounded up to the next 5 cm.</p>
        </section>
      )}
    </div>
  );
}

export function Review({ state, a }) {
  if (!a.kinds.length) return null;
  const rows = (k) => {
    const s = state[k], rec = a.inputs[k], F = E.FABRICS[s.fabric || E.styleInfo(k, s.style).fabric];
    const out = [
      ["Style", optSummary(k, s, state.unit).join(" · ") || "Standard"],
      ["Fabric", F.label + (rec && rec.fabric_width ? " · " + rec.fabric_width + "″ wide" : "")],
      ["Extra fabric items", extraLabels(s).join(", ") || "None"],
      ["Fit", state.fit == null ? "Not chosen" : E.FIT_NAMES[state.fit]],
      ["Length", rec && !isNaN(rec.length) ? E.fmtLen(rec.length, state.unit) + (s.useHeight ? " (from height)" : "") : "Missing"],
    ];
    E.MEASURE[k].forEach((f) => {
      const v = E.parseNum(state.values[f]);
      out.push([E.FIELDS[f].label, isNaN(v) ? "Missing" : E.fmtLen(E.toIn(v, state.unit), state.unit)]);
    });
    return out;
  };
  return (
    <section className="card step-card">
      <h3>Review</h3>
      {a.kinds.map((k) => (
        <div className="rv" key={k}>
          <h4>{E.styleLabel(k, state[k].style)}</h4>
          <dl className="rv-list">
            {rows(k).map(([t, v]) => {
              const miss = v === "Missing" || v === "Not chosen";
              return <div key={t} className={miss ? "miss" : ""}><dt>{t}</dt><dd>{v}</dd></div>;
            })}
          </dl>
        </div>
      ))}
      {a.assumptions.length > 0 && <div className="assume">{a.assumptions.map((t) => <span key={t}>{t}</span>)}</div>}
    </section>
  );
}
