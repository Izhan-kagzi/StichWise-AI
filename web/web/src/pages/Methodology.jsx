import { PageHeader, Section, CtaBand } from "../components/ui.jsx";
import { MethodSplit, MethodFlow, ModelFacts, Honesty } from "../components/Methodology.jsx";
import { REF } from "../lib/calc.js";
import { usePageTitle } from "../router.jsx";

export default function Methodology() {
  usePageTitle("Accuracy and Methodology");
  const charted = Object.keys(REF.chart).length;
  return (
    <>
      <PageHeader eyebrow="Accuracy and methodology" title="How StitchWise AI works out your cloth">
        A plain account of what is calculated by rules, what is predicted by a model, and what has and has not been checked.
      </PageHeader>
      <Section title="Two kinds of calculation"><MethodSplit /></Section>
      <Section tone="soft" title="The sequence for each garment"><MethodFlow /></Section>
      <Section title="The numbers behind the model">
        <ModelFacts />
        <Honesty />
      </Section>
      <Section tone="soft" title="Good to know">
        <div className="notes-grid">
          <div className="note-card"><h3>Provisional charts</h3><p>Tailor charts for {charted} garments were supplied as images and typed in. They are used as references and as training rows, and they are unverified. The result card shows the chart value next to the model value so you can compare.</p></div>
          <div className="note-card"><h3>Cloth widths</h3><p>Chart widths are 36, 44, 54, 56 and 58 in. Between them the value is interpolated. Wider than 58 in uses a rough rule (58 divided by the width), and narrower than 36 in has no chart value. Every such case is flagged on the result.</p></div>
          <div className="note-card"><h3>What is not included</h3><p>Pleats, pockets, waistband details, embroidery panels and matching of large prints are not measured. Only the optional extras you tick are added, as ranges supplied by a tailor.</p></div>
          <div className="note-card"><h3>Jacket scope</h3><p>For Indo-Western and Jodhpuri the chart value is assumed to be the jacket only. This is not confirmed, so add a pant for the trousers.</p></div>
        </div>
      </Section>
      <CtaBand title="See it on your own measurements" text="Each result shows how it was calculated." />
    </>
  );
}
