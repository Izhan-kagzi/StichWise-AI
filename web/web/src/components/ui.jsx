import Icon from "./Icon.jsx";
import { Link } from "../router.jsx";
import { E, fmtM } from "../lib/calc.js";

export function PageHeader({ eyebrow, title, children }) {
  return (
    <header className="page-head">
      <div className="container">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {children && <p className="lead">{children}</p>}
      </div>
    </header>
  );
}

export function Section({ id, eyebrow, title, intro, children, tone, className = "" }) {
  return (
    <section id={id} className={"section " + (tone ? "section-" + tone + " " : "") + className}>
      <div className="container">
        {(eyebrow || title) && (
          <div className="section-head">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h2>{title}</h2>}
            {intro && <p className="lead">{intro}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Faq({ items }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q} className="faq-item">
          <summary>{f.q}<Icon name="chevronDown" size={20} className="chev" /></summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Callout({ tone = "info", title, children }) {
  return (
    <div className={"callout callout-" + tone} role={tone === "warn" ? "note" : undefined}>
      <Icon name={tone === "warn" ? "alert" : "info"} size={20} />
      <div>{title && <strong>{title}</strong>}<div>{children}</div></div>
    </div>
  );
}

export function CtaBand({ title, text, to = "/calculator", label = "Calculate Fabric" }) {
  return (
    <section className="section">
      <div className="container">
        <div className="cta-band">
          <div><h2>{title}</h2><p>{text}</p></div>
          <Link to={to} className="btn btn-accent btn-lg">{label} <Icon name="arrowRight" size={18} /></Link>
        </div>
      </div>
    </section>
  );
}

// Facts about an outfit, read from the same engine the calculator uses.
export function outfitFacts(o) {
  const kinds = [["upper", o.upper], ["lower", o.lower]].filter((x) => x[1]);
  return kinds.map(([kind, style]) => {
    const info = E.styleInfo(kind, style);
    const F = E.FABRICS[info.fabric];
    return {
      kind, style, label: info.label,
      measures: E.MEASURE[kind].map((f) => E.FIELDS[f].label).concat(["Length"]),
      fabric: F.label, widths: F.widths, dflt: F.dflt,
      options: E.optionList(kind, style).map((op) => ({ label: op.label, choices: op.choices.map((c) => c[1]) })),
      range: info.len,
    };
  });
}
export { fmtM };
