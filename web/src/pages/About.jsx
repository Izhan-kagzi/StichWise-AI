import { PageHeader, Section, CtaBand, Callout } from "../components/ui.jsx";
import { Link, usePageTitle } from "../router.jsx";
import { E, MODEL } from "../lib/calc.js";
import Icon from "../components/Icon.jsx";

export default function About() {
  usePageTitle("About the Project");
  const upper = E.GARMENTS.upper.order.map((s) => E.GARMENTS.upper.styles[s].label);
  const lower = E.GARMENTS.lower.order.map((s) => E.GARMENTS.lower.styles[s].label);
  return (
    <>
      <PageHeader eyebrow="About the project" title="Fabric estimation for Indian tailoring">
        StitchWise AI helps customers and tailors estimate how much cloth a garment needs, before anyone buys or cuts.
      </PageHeader>
      <Section>
        <div className="prose">
          <h2>Why it exists</h2>
          <p>Buying cloth for a kurta, a Jodhpuri jacket or a sherwani often comes down to a guess, or to a number from memory. Too little cloth is a problem, and too much is a waste. StitchWise AI turns your measurements, the cloth width and the style into a number you can take to the shop.</p>
          <h2>What it covers</h2>
          <p><strong>Upper wear:</strong> {upper.join(", ")}.</p>
          <p><strong>Bottom wear:</strong> {lower.join(", ")}.</p>
          <p>Cloth can be shirting (36, 44 or 58 in wide) or suiting (54, 58 or 60 in), or any width from 24 to 70 in that you enter.</p>
          <h2>How it is built</h2>
          <p>It is a frontend-only React app: it has no server, no account and no database. The calculation runs in your browser, using a small machine-learning model together with tailor charts and fixed rules. <Link to="/methodology">Read the methodology</Link> for the details.</p>
          <Callout tone="warn" title="Where it stands today">This is a prototype (model v{MODEL.version}). It was trained on simulated cutting data and provisional tailor charts, and it has not yet been verified against real tailoring records. Use it to plan, and confirm with your tailor.</Callout>
          <h2>Designed and developed by</h2>
          <p>StitchWise AI is designed and developed by Izhan Kagzi.</p>
          <p><a className="btn btn-secondary" href="https://izhankagzi.vercel.app" target="_blank" rel="noopener noreferrer">Visit izhankagzi.vercel.app <Icon name="external" size={16} /></a></p>
        </div>
      </Section>
      <CtaBand title="Try it with your own measurements" text="No sign-up needed." />
    </>
  );
}
