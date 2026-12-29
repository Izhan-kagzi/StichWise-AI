import { PageHeader, Section, CtaBand, Callout } from "../components/ui.jsx";
import { Link, usePageTitle } from "../router.jsx";
import { E, REF, MODEL, fmtM } from "../lib/calc.js";
import { exampleState } from "../lib/calcState.js";

export function TailoringGuide() {
  usePageTitle("Tailoring Guide");
  const terms = [
    ["Daman", "The lower hem of a kurta. It can be straight (normal) or curved (round)."],
    ["Stand patti (Chinese collar)", "A short, upright band collar without a fold-over, used on kurtas, shirts and Jodhpuri jackets."],
    ["Jhola", "The crotch depth, from the waist down to the crotch. It affects how a trouser sits and how much cloth the seat needs."],
    ["Shirting and suiting", "Shirting is lighter cloth, usually 44 in wide. Suiting is heavier cloth, usually 58 in wide."],
    ["Selvedge", "The finished edge of the cloth. Fabric width is measured from one selvedge to the other."],
    ["Pattern matching", "Lining up stripes, checks or prints across seams. It uses extra cloth."],
  ];
  const garments = [
    ...E.GARMENTS.upper.order.map((k) => ["upper", k]),
    ...E.GARMENTS.lower.order.map((k) => ["lower", k]),
  ].map(([kind, k]) => [E.GARMENTS[kind].styles[k].label, E.GARMENTS[kind].styles[k].sub]);
  return (
    <>
      <PageHeader eyebrow="Resources" title="Tailoring guide">A few things worth sorting out before you buy cloth or visit your tailor.</PageHeader>
      <Section>
        <div className="prose">
          <h2>Before you go to the tailor</h2>
          <ul className="ticks">
            <li>Decide the garment, the style details (collar, sleeve, length, cut) and the fit.</li>
            <li>Take your measurements twice, using the <Link to="/measurements">measurement guide</Link>.</li>
            <li>Know the cloth: type, width and whether it has a pattern that must be matched.</li>
            <li>Mention extras that use more cloth: lining, pleats, pockets, panels or embroidery.</li>
            <li>Bring the estimate. A PDF or a printout gives your tailor real numbers to react to.</li>
          </ul>
          <h2>Garments in the calculator</h2>
          <dl className="glossary">{garments.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          <h2>Terms you will meet</h2>
          <dl className="glossary">{terms.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          <Callout title="Ask your tailor">Practices differ from one tailor to another, and from one region to another. If your tailor suggests a different amount, ask what they are allowing for.</Callout>
        </div>
      </Section>
      <CtaBand title="Ready to estimate?" text="Choose your outfit and follow the four steps." />
    </>
  );
}

export function FabricGuide() {
  usePageTitle("Fabric Estimation Guide");
  const ex = exampleState();
  ex.generated = true;
  const a = E.computeAll(ex, MODEL);
  const [lo, hi] = REF.allowances.contingency_m;
  return (
    <>
      <PageHeader eyebrow="Resources" title="Fabric estimation guide">What goes into a cloth estimate, and how to read the one StitchWise AI gives you.</PageHeader>
      <Section>
        <div className="prose">
          <h2>Why fabric width matters</h2>
          <p>Cloth is sold by the meter, but a meter of narrow cloth holds less area than a meter of wide cloth. A garment cut from 36 in cloth usually needs more meters than the same garment from 58 in cloth. The calculator shows the recommended purchase for each width so you can compare.</p>
          <h2>What is in the estimate</h2>
          <ul className="ticks">
            <li><strong>Base consumption:</strong> the cloth for the garment itself, from your measurements, style and fit.</li>
            <li><strong>Design allowance:</strong> optional extra cloth for details such as pleats, pockets or a turn-up.</li>
            <li><strong>Pattern-matching allowance:</strong> optional extra cloth when checks or stripes must line up.</li>
            <li><strong>Lining:</strong> cloth for the lining of a jacket, where relevant.</li>
            <li><strong>Cutting contingency:</strong> {fmtM(lo)} to {fmtM(hi)} m for cutting waste. It is always added.</li>
            <li><strong>Rounding:</strong> the total is rounded up to the next 5 cm.</li>
          </ul>
          <h2>A worked example</h2>
          <p>These figures are produced by the calculator itself for the sample measurements (a normal kurta with Chinese collar and round daman in 44 in shirting, and a straight pant in 58 in suiting, regular fit).</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Garment</th><th>Base</th><th>Extras</th><th>Buy</th></tr></thead>
              <tbody>
                {a.kinds.map((k) => { const r = a.results[k]; return <tr key={k}><td>{E.styleLabel(k, ex[k].style)}</td><td>{fmtM(r.estimate)} m</td><td>{fmtM(r.design + r.pattern + r.lining + r.contingency)} m</td><td><strong>{fmtM(r.purchase)} m</strong></td></tr>; })}
                <tr><td><strong>Total</strong></td><td>{fmtM(a.totals.estimate)} m</td><td></td><td><strong>{fmtM(a.totals.purchase)} m</strong></td></tr>
              </tbody>
            </table>
          </div>
          <h2>What is not included</h2>
          <ul className="ticks">
            <li>Shrinkage. If your cloth may shrink when washed, ask your tailor about pre-washing or buying a little extra.</li>
            <li>Mistakes and changes after cutting.</li>
            <li>Large prints that need careful placement, unless you add the pattern-matching allowance.</li>
          </ul>
          <Callout tone="warn" title="Always confirm">The figures are estimates from a prototype that has not been verified on real tailoring records. Confirm with your tailor before you buy.</Callout>
        </div>
      </Section>
      <CtaBand title="Get an estimate for your own garment" text="Enter your measurements and compare cloth widths." />
    </>
  );
}
