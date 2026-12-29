import { useState } from "react";
import { PageHeader, Section, Callout } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";
import { Link, usePageTitle } from "../router.jsx";
import { copyText } from "../components/calc/StepResults.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { MODEL } from "../lib/calc.js";

const SITE = "https://izhankagzi.vercel.app";

function DevLink({ label = "Visit the developer's website" }) {
  return <a className="btn btn-secondary" href={SITE} target="_blank" rel="noopener noreferrer">{label} <Icon name="external" size={16} /></a>;
}

export function Contact() {
  usePageTitle("Contact");
  return (
    <>
      <PageHeader eyebrow="Contact" title="Get in touch">StitchWise AI is a frontend-only project, so there is no support inbox, phone number or chat on this site.</PageHeader>
      <Section>
        <div className="prose">
          <p>The developer's website is the way to reach the person who built it. Contact options there are the developer's own.</p>
          <p><DevLink /></p>
          <p>If you have found something wrong, the <Link to="/report-issue">Report an Issue</Link> page helps you describe it clearly, and the <Link to="/feedback">Feedback</Link> page helps you write down ideas.</p>
        </div>
      </Section>
    </>
  );
}

function Composer({ title, lead, fields, kind, intro }) {
  usePageTitle(title);
  const toast = useToast();
  const [vals, setVals] = useState(() => Object.fromEntries(fields.map((f) => [f.id, f.initial ? f.initial() : ""])));
  const text = () => fields.map((f) => f.label + ":\n" + (vals[f.id] || "(not provided)")).join("\n\n") + "\n\nApp: StitchWise AI, model v" + MODEL.version;
  async function copy() { toast((await copyText(text())) ? kind + " copied. Paste it wherever you send it." : "Could not copy. Select the text by hand."); }
  return (
    <>
      <PageHeader eyebrow={kind} title={title}>{lead}</PageHeader>
      <Section>
        <div className="form-card">
          <Callout title="Nothing is sent from this page">{intro}</Callout>
          {fields.map((f) => (
            <div className="field" key={f.id}>
              <div className="field-label"><label htmlFor={"f-" + f.id}>{f.label}</label></div>
              {f.rows ? (
                <textarea id={"f-" + f.id} rows={f.rows} className="textarea" value={vals[f.id]} placeholder={f.placeholder} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })} />
              ) : (
                <div className="inp"><input id={"f-" + f.id} className="plain" value={vals[f.id]} placeholder={f.placeholder} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })} /></div>
              )}
            </div>
          ))}
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={copy}><Icon name="copy" size={18} /> Copy {kind.toLowerCase()}</button>
            <DevLink label="Open the developer's website" />
          </div>
        </div>
      </Section>
    </>
  );
}

export function Feedback() {
  return (
    <Composer kind="Feedback" title="Share your feedback" lead="Tell us what worked, what confused you and what you would like to see."
      intro="There is no server behind this app, so your words stay on your device. Write your feedback here, copy it, and send it through the developer's website."
      fields={[
        { id: "like", label: "What worked well?", rows: 3, placeholder: "For example: the outfit cards, the fabric width comparison" },
        { id: "improve", label: "What could be better or is missing?", rows: 4, placeholder: "For example: a garment, a measurement, a feature" },
        { id: "who", label: "Are you a customer or a tailor? (optional)", placeholder: "Customer, tailor, student..." },
      ]} />
  );
}

export function ReportIssue() {
  return (
    <Composer kind="Report" title="Report an issue" lead="Describe what went wrong so it can be found and fixed."
      intro="There is no server behind this app, so nothing is sent from here. Fill in the details, copy the report, and send it through the developer's website."
      fields={[
        { id: "what", label: "What happened?", rows: 3, placeholder: "Describe the problem" },
        { id: "expected", label: "What did you expect?", rows: 2, placeholder: "What should have happened" },
        { id: "steps", label: "Steps to reproduce", rows: 4, placeholder: "1. Choose a kurta\n2. Enter chest 40\n3. ..." },
        { id: "device", label: "Device and browser", initial: () => (typeof navigator !== "undefined" ? navigator.userAgent : ""), placeholder: "Phone, tablet or computer, and the browser" },
      ]} />
  );
}

export function CustomerCare() {
  usePageTitle("Customer care");
  const cards = [
    ["Something looks wrong", "Report an issue", "/report-issue", "Describe a wrong result or a broken screen so it can be reproduced and fixed.", "alert"],
    ["Ideas and requests", "Send feedback", "/feedback", "Suggest an outfit, a measurement or a clearer explanation.", "heart"],
    ["Measuring help", "Measurement guide", "/measurements", "Where to place the tape for every measurement the calculator asks for.", "tape"],
    ["Understanding the result", "How the estimate is made", "/methodology", "What is calculated, what is a rule of thumb, and what is not yet verified.", "shield"],
    ["Your saved work", "Saved calculations", "/saved", "Reopen, copy or delete calculations kept in this browser.", "bookmark"],
    ["Common questions", "FAQ", "/faq", "Short answers about fabric width, allowances and accuracy.", "info"],
  ];
  return (
    <>
      <PageHeader eyebrow="Customer care" title="Help with your estimate">
        There is no phone line or live chat. Most questions are answered by the pages below, and the report and feedback pages help you write a message that can be acted on.
      </PageHeader>
      <Section>
        <div className="care-grid">
          {cards.map(([k, t, to, d, ic]) => (
            <Link key={to} to={to} className="care-card">
              <span className="care-ico"><Icon name={ic} size={24} /></span>
              <small>{k}</small><strong>{t}</strong><p>{d}</p>
            </Link>
          ))}
        </div>
        <Callout>Estimates are not verified on real tailoring records. Confirm the quantity with your tailor before buying cloth.</Callout>
      </Section>
    </>
  );
}
