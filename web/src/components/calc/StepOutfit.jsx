import Icon from "../Icon.jsx";
import GarmentIcon from "../GarmentIcon.jsx";
import { E } from "../../lib/calc.js";
import { pickStyle, setOpt, exampleState } from "../../lib/calcState.js";
import { useOutfits } from "../../lib/outfitsStore.js";

function StyleGroup({ kind, title, state, act }) {
  const G = E.GARMENTS[kind];
  return (
    <div className="pick-group">
      <h3 id={"gl-" + kind}>{title}</h3>
      <div className="styles" role="group" aria-labelledby={"gl-" + kind}>
        {G.order.map((key) => {
          const s = G.styles[key], on = state[kind].style === key;
          return (
            <button key={key} type="button" className={"style-card" + (on ? " on" : "")} aria-pressed={on} onClick={() => act((st) => pickStyle(st, kind, key))}>
              <span className="tick"><Icon name="check" size={13} strokeWidth={2.6} /></span>
              <GarmentIcon name={key} size={44} />
              <span className="nm">{s.label}</span>
              <span className="sb">{s.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Options({ kind, state, act }) {
  const s = state[kind];
  if (!s.style) return null;
  const opts = E.optionList(kind, s.style);
  if (!opts.length) return null;
  return (
    <div className="opt-block">
      <h3>{E.styleLabel(kind, s.style)} details</h3>
      <div className="optgroups">
        {opts.map((o) => (
          <div className="optgroup" key={o.key}>
            <div className="group-label">{o.label}</div>
            <div className="chips" role="group" aria-label={o.label}>
              {o.choices.map((c) => {
                const on = E.optValue(s, kind, o.key) === c[0];
                return <button key={c[0]} type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => act((st) => setOpt(st, kind, o.key, c[0]))}>{c[1]}</button>;
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StepOutfit({ state, act, replace, onPreset }) {
  const OUTFITS = useOutfits();
  return (
    <div className="step-body">
      <div className="step-intro">
        <h2>Select an outfit</h2>
        <p>Pick an upper garment, a bottom garment, or one of each. Tap a selected garment again to remove it.</p>
      </div>
      <div className="quick">
        <span className="group-label">Quick start</span>
        <div className="chips">
          {OUTFITS.slice(0, 7).filter((o) => o.upper && o.lower).map((o) => (
            <button key={o.slug} type="button" className="chip" onClick={() => onPreset(o.upper, o.lower)}>{o.name}</button>
          ))}
          <button type="button" className="chip chip-ghost" onClick={() => replace(exampleState())}><Icon name="sparkle" size={15} /> Try an example</button>
        </div>
      </div>
      <StyleGroup kind="upper" title="Upper wear" state={state} act={act} />
      <StyleGroup kind="lower" title="Bottom wear" state={state} act={act} />
      <Options kind="upper" state={state} act={act} />
      <Options kind="lower" state={state} act={act} />
    </div>
  );
}
