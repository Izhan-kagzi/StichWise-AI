import { useEffect, useState } from "react";
import { PageHeader, Section, CtaBand, Callout } from "../components/ui.jsx";
import BodyDiagram from "../components/BodyDiagram.jsx";
import Icon from "../components/Icon.jsx";
import { usePageTitle, useSearchParams } from "../router.jsx";
import { M, UPPER_ORDER, LOWER_ORDER, DIAGRAM_KEY, GENERAL_TIPS, GARMENT_NOTES } from "../data/measurements.js";
import { E } from "../lib/calc.js";

function Cards({ order, active, setActive }) {
  return (
    <ol className="mcards">
      {order.map((k, i) => {
        const m = M[k], on = active === k;
        return (
          <li key={k} id={"m-" + k} className={"mcard" + (on ? " on" : "")}>
            <button type="button" className="mcard-head" aria-expanded={on} onClick={() => setActive(on ? null : k)}>
              <span className="mcard-n">{i + 1}</span>
              <span className="mcard-title">{m.label}</span>
              <Icon name="chevronDown" size={20} className="chev" />
            </button>
            <div className="mcard-body" hidden={!on}>
              <dl>
                <div><dt>Where to place the tape</dt><dd>{m.where}</dd></div>
                <div><dt>How to measure</dt><dd>{m.how}</dd></div>
                <div><dt>Unit</dt><dd>{m.unit}</dd></div>
                <div className="mistake"><dt>Common mistake</dt><dd>{m.mistake}</dd></div>
              </dl>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function GarmentNotes({ id, title, kind, style }) {
  const info = E.styleInfo(kind, style);
  return (
    <div id={id} className="note-card">
      <h3>{title}</h3>
      <ul className="ticks">
        {GARMENT_NOTES[style].map((t) => <li key={t}>{t}</li>)}
        <li>The calculator accepts a length from {info.len[0]} to {info.len[1]} in.</li>
      </ul>
    </div>
  );
}

export default function MeasurementGuide() {
  usePageTitle("Measurement Guide");
  const params = useSearchParams();
  const want = params.get("m");
  const [upper, setUpper] = useState(null);
  const [lower, setLower] = useState(null);

  useEffect(() => {
    if (!want) return;
    const key = M[want] ? want : null;
    if (!key) return;
    if (UPPER_ORDER.includes(key) && key !== "waist") setUpper(key);
    else if (LOWER_ORDER.includes(key) && key !== "waist") setLower(key);
    else setUpper(key);
    const t = setTimeout(() => { const el = document.getElementById("m-" + key); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 80);
    return () => clearTimeout(t);
  }, [want]);

  return (
    <>
      <PageHeader eyebrow="Measurement Guide" title="How to take your measurements">
        Good numbers make a good estimate. Tap a measurement for where to place the tape, how to take it, the unit to use and the mistakes to avoid.
      </PageHeader>

      <Section>
        <div className="tips-row">
          <div className="tips-card">
            <h2><Icon name="ruler" size={22} /> Before you start</h2>
            <ul className="ticks">{GENERAL_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      </Section>

      <Section id="upper" tone="soft" eyebrow="Upper-body measurements" title="Neck to hem">
        <div className="mguide">
          <div className="mguide-fig"><BodyDiagram view="upper" active={upper ? DIAGRAM_KEY[upper] : null} /><p className="fine">The highlighted line shows the measurement you have open.</p></div>
          <Cards order={UPPER_ORDER} active={upper} setActive={setUpper} />
        </div>
      </Section>

      <Section id="lower" eyebrow="Lower-body measurements" title="Waist to hem">
        <div className="mguide">
          <div className="mguide-fig"><BodyDiagram view="lower" active={lower ? DIAGRAM_KEY[lower] : null} /><p className="fine">The highlighted line shows the measurement you have open.</p></div>
          <Cards order={LOWER_ORDER} active={lower} setActive={setLower} />
        </div>
      </Section>

      <Section id="garments" tone="soft" eyebrow="By garment" title="Kurta, Jodhpuri Suit and Indo-Western">
        <p className="lead-sm">These garments use the same upper-body measurements. What changes is the length and the details your tailor adds.</p>
        <div className="notes-grid">
          <GarmentNotes id="kurta" title="Kurta measurements" kind="upper" style="kurta" />
          <GarmentNotes id="jodhpuri" title="Jodhpuri Suit measurements" kind="upper" style="jodhpuri" />
          <GarmentNotes id="indowestern" title="Indo-Western measurements" kind="upper" style="indowestern" />
        </div>
        <Callout title="Not sure about a number?">Ask your tailor how they take it. The calculator warns you when a value looks unusual and can estimate a garment length from your height.</Callout>
      </Section>

      <CtaBand title="Got your numbers?" text="Enter them in the calculator. Each box has an info button that brings you back here." />
    </>
  );
}
