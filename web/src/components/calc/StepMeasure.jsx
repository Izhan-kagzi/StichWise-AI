import InfoTip from "../InfoTip.jsx";
import { E } from "../../lib/calc.js";
import { setValue, setUnit, toggleHeight } from "../../lib/calcState.js";

const MKEY = { arm: "arm" };

function Field({ id, dataKey, label, hint, value, unit, onChange, error, tip, measureKey, placeholder = "0" }) {
  const empty = String(value == null ? "" : value).trim() === "";
  return (
    <div className={"field" + (error ? " bad" : "") + (empty ? " empty" : "")}>
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        <InfoTip label={label} text={tip || hint} measureKey={measureKey} />
      </div>
      <div className="inp">
        <input id={id} data-key={dataKey} inputMode="decimal" autoComplete="off" placeholder={placeholder} value={value == null ? "" : value} aria-invalid={!!error} aria-describedby={id + "-h"} onChange={(e) => onChange(e.target.value)} />
        <span className="u">{unit}</span>
      </div>
      <p className="hint" id={id + "-h"}>{hint}</p>
      {error && <p className="ferr" role="alert">{error}</p>}
    </div>
  );
}

function tipFor(k, unit) {
  const f = E.FIELDS[k];
  return f.hint + ". Typical range: " + E.fmtLen(f.typ_min, unit) + " to " + E.fmtLen(f.typ_max, unit) + ".";
}

function Block({ kind, state, act, a }) {
  const s = state[kind], unit = state.unit;
  const both = !!(state.upper.style && state.lower.style);
  const title = E.styleLabel(kind, s.style) + " measurements";
  const fields = E.MEASURE[kind].filter((k) => !(kind === "lower" && k === "waist" && both));
  const halfShown = kind === "upper" && s.style === "shirt" && E.optValue(s, "upper", "sleeve") === "half";
  const est = s.useHeight && a.estimatedLength[kind] != null && a.kinds.indexOf(kind) >= 0 ? a.estimatedLength[kind] : null;
  return (
    <section className="card step-card" aria-labelledby={"mh-" + kind}>
      <h3 id={"mh-" + kind}>{title}</h3>
      {kind === "upper" && <p className="sub">Measure over thin clothing, with the tape snug but not tight.</p>}
      <div className="grid">
        {fields.map((k) => {
          let hint = E.FIELDS[k].hint;
          if (k === "waist") hint += both || kind === "upper" ? ". The same waist is used for bottom wear" : ". The same waist is used for upper wear";
          return <Field key={k} id={"in-" + kind + "-" + k} dataKey={k} label={E.FIELDS[k].label} hint={hint} tip={tipFor(k, unit)} measureKey={MKEY[k] || k}
            value={state.values[k]} unit={unit} error={a.errors[k]} onChange={(v) => act((st) => setValue(st, k, v))} />;
        })}
      </div>
      <div className="len-row">
        <div className="row-between">
          {!s.useHeight && (
            <Field id={"in-len-" + kind} dataKey={kind + ".length"} label={E.styleLabel(kind, s.style) + " length"}
              hint={kind === "upper" ? "From the top of the shoulder to the hem." : "From the waist to the hem."}
              tip={(kind === "upper" ? "From the top of the shoulder to the hem." : "From the waist to the hem.") + " The calculator accepts " + E.fmtLen(E.styleInfo(kind, s.style).len[0], unit) + " to " + E.fmtLen(E.styleInfo(kind, s.style).len[1], unit) + "."}
              measureKey={kind === "upper" ? "lengthUpper" : "lengthLower"}
              value={s.length} unit={unit} error={a.errors[kind + ".length"]} onChange={(v) => act((st) => setValue(st, kind + ".length", v))} />
          )}
          <button type="button" className="linkbtn" onClick={() => act((st) => toggleHeight(st, kind))}>{s.useHeight ? "Type the length instead" : "Estimate from my height"}</button>
        </div>
        {est != null && <div className="est"><span>Estimated length</span><strong>{E.fmtLen(est, unit)}</strong></div>}
        {halfShown && (
          <div className="half">
            <Field id="in-halflen" dataKey="upper.halfLen" label="Half-sleeve length" hint="From the shoulder seam down the sleeve. A standard half sleeve is about 10 in." measureKey="halfSleeve"
              value={state.upper.halfLen} unit={unit} placeholder="10" error={a.errors["upper.halfLen"]} onChange={(v) => act((st) => setValue(st, "upper.halfLen", v))} />
          </div>
        )}
      </div>
    </section>
  );
}

export default function StepMeasure({ state, act, a }) {
  const unit = state.unit;
  const anyHeight = (state.upper.style && state.upper.useHeight) || (state.lower.style && state.lower.useHeight);
  return (
    <div className="step-body">
      <div className="step-intro">
        <h2>Enter measurements</h2>
        <p>Only the measurements your chosen garments need are shown. Use the <span className="inline-i">i</span> buttons if you are unsure how to take one.</p>
      </div>
      <div className="unit-row">
        <span className="group-label" id="unit-label">Measurement unit</span>
        <div className="seg" role="group" aria-labelledby="unit-label">
          {["in", "cm"].map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => act((st) => setUnit(st, u))}>{u === "in" ? "inches" : "centimetres"}</button>
          ))}
        </div>
      </div>
      {!state.upper.style && !state.lower.style && <p className="empty">Choose a garment in step 1 first.</p>}
      {state.upper.style && <Block kind="upper" state={state} act={act} a={a} />}
      {state.lower.style && <Block kind="lower" state={state} act={act} a={a} />}
      {anyHeight && (
        <section className="card step-card">
          <Field id="in-height" dataKey="height" label="Your height" hint="Used only to estimate garment length." tip="Standing height, without shoes. Used only to estimate the garment length."
            value={state.height} unit={unit} placeholder={unit === "cm" ? "e.g. 170" : "5'7\" or 67"} error={a.errors.height} onChange={(v) => act((st) => setValue(st, "height", v))} />
        </section>
      )}
    </div>
  );
}
