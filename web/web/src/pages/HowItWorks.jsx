import { PageHeader, Section, CtaBand, Callout } from "../components/ui.jsx";
import { MethodFlow } from "../components/Methodology.jsx";
import { Link, usePageTitle } from "../router.jsx";

const STEPS = [
  ["Select an outfit", "Choose an upper garment, a bottom garment, or one of each. Then choose the style details, such as sleeve, collar, length style or pant cut."],
  ["Enter garment measurements", "Type the measurements the chosen garments need, in inches or centimetres. A fit assistant asks short questions if something looks missing or unusual."],
  ["Choose the fabric width and options", "Pick shirting or suiting, the cloth width, the fit and any optional extra fabric items such as checks, pleats or lining."],
  ["View the estimated fabric", "See the base estimate, the allowances, the cutting contingency and the recommended purchase for each garment, plus a shopping list. Download, print or save it."],
];

export default function HowItWorks() {
  usePageTitle("How It Works");
  return (
    <>
      <PageHeader eyebrow="How it works" title="From measurements to a shopping list">
        The calculator is four steps. Behind the last one is a short, fixed sequence of calculations.
      </PageHeader>
      <Section>
        <ol className="steps4 steps4-wide">
          {STEPS.map(([t, d], i) => <li key={t}><span className="steps4-n">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </Section>
      <Section tone="soft" eyebrow="Behind the scenes" title="How the estimate is built">
        <MethodFlow />
        <p className="center-link"><Link to="/methodology" className="btn btn-ghost">Accuracy and methodology</Link></p>
      </Section>
      <Section>
        <Callout tone="warn" title="Always an estimate">The result depends on garment design, cutting layout, fabric width and tailoring practice. Use it to plan your purchase, and confirm with your tailor.</Callout>
      </Section>
      <CtaBand title="Try it with your own measurements" text="Start with an outfit and the calculator guides you." />
    </>
  );
}
