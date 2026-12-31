import { useMemo, useRef, useState } from "react";
import Icon from "../Icon.jsx";
import ResultCard from "./ResultCard.jsx";
import ClusteringInsights from "./ClusteringInsights.jsx";
import { Link } from "../../router.jsx";
import { E, fmtM } from "../../lib/calc.js";
import { buildReport, reportText } from "../../lib/report.js";
import { reportToPdfBytes, downloadBytes, pdfFileName } from "../../lib/pdf.js";
import { useSaved } from "../../hooks/useLocalStore.js";
import { useToast } from "../../hooks/useToast.jsx";

export async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) { /* fall through */ }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

export default function StepResults({ state, a, act, onAgain, onReset }) {
  const toast = useToast();
  const { add } = useSaved();
  const rep = useMemo(() => buildReport(state, a), [state, a]);
  const [busy, setBusy] = useState(false);
  const [savedSig, setSavedSig] = useState("");
  const [confirm, setConfirm] = useState(false);
  const timer = useRef(0);
  const sig = JSON.stringify(rep.items.map((i) => [i.title, i.options, i.fabric, i.width, i.purchase]));
  const saved = savedSig === sig;
  const any = rep.items.length > 0;

  async function pdf() {
    setBusy(true);
    try { downloadBytes(await reportToPdfBytes(rep), pdfFileName(rep)); toast("PDF report downloaded"); }
    catch (e) { toast("Could not create the PDF. Try Print instead."); }
    setBusy(false);
  }
  function print() {
    // open the "how this was calculated" sections so they appear on paper
    document.querySelectorAll(".report details").forEach((d) => { d.open = true; });
    window.print();
  }
  function save() {
    if (!any) return;
    const id = add(rep, state);
    if (id) { setSavedSig(sig); toast("Saved in this browser. Find it under Saved."); }
    else toast("Could not save. Your browser may be blocking local storage.");
  }
  async function copy() { toast((await copyText(reportText(rep))) ? "Shopping list copied" : "Could not copy. Select the numbers by hand."); }
  function reset() {
    if (!confirm) { setConfirm(true); clearTimeout(timer.current); timer.current = setTimeout(() => setConfirm(false), 3500); return; }
    setConfirm(false); onReset();
  }

  return (
    <div className="step-body report">
      <div className="print-only print-head">
        <strong>StitchWise AI</strong> fabric estimate report
        <span>{new Date(rep.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
      </div>
      <div className="step-intro">
        <h2>Your fabric estimate</h2>
        <p>{rep.fit ? rep.fit + " fit. " : ""}Estimates update live if you change your cloth below.</p>
      </div>

      <div className="estimate-note"><Icon name="alert" size={18} /><span><strong>Estimate only.</strong> {rep.status} The amount can vary with garment design, cutting layout, fabric width and tailoring practice.</span></div>

      <div className="actions no-print" role="group" aria-label="Report actions">
        <button type="button" className="btn btn-primary" onClick={pdf} disabled={!any || busy}>{busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="download" size={18} />} {busy ? "Creating PDF" : "Download PDF"}</button>
        <button type="button" className="btn btn-secondary" onClick={print} disabled={!any}><Icon name="printer" size={18} /> Print report</button>
        <button type="button" className="btn btn-secondary" onClick={save} disabled={!any || saved}><Icon name={saved ? "check" : "save"} size={18} /> {saved ? "Saved" : "Save calculation"}</button>
        <button type="button" className="btn btn-ghost" onClick={copy} disabled={!any}><Icon name="copy" size={18} /> Copy list</button>
      </div>

      <div className="res-list">
        {a.kinds.map((k) => {
          if (a.ready[k]) return <ResultCard key={k} kind={k} state={state} a={a} act={act} item={rep.items.find((i) => i.kind === k)} />;
          const miss = a.missing[k].filter((m) => m !== "length" && m !== "width" && m !== "halfLen").map((m) => E.FIELDS[m].label.toLowerCase());
          const why = miss.length ? "Still needed: " + miss.join(", ") + "." :
            a.questions.some((q) => q.blocking && (q.scope === k || q.scope === "all")) ? "Answer the question in the fit assistant to see this estimate." : "Go back and fix the highlighted values to see this estimate.";
          return <article key={k} className="res pending"><h3>{E.styleLabel(k, state[k].style)}</h3><p>{why}</p></article>;
        })}
      </div>

      <ClusteringInsights state={state} a={a} onComplete={onAgain} />

      {any && (
        <section className="res shopping">
          <header className="res-head">
            <div><h3>Shopping list</h3><p>{rep.items.length === 2 ? "Two separate cloths, so these are two purchases. Each garment is counted once." : "One cloth to buy."}</p></div>
          </header>
          <div className="list">
            {rep.items.map((i) => (
              <div className="list-row" key={i.kind}>
                <span>{i.title}<small>{i.fabric} {"·"} {i.width}&Prime; wide {"·"} base {fmtM(i.estimate)} m + extras {fmtM(i.design + i.pattern + i.lining + i.contingency)} m</small></span>
                <strong>{fmtM(i.purchase)} m</strong>
              </div>
            ))}
          </div>
          {rep.totals && (
            <div className="kv">
              <div><span>Total estimated consumption</span><strong>{fmtM(rep.totals.estimate)} m</strong></div>
              <div className="hi"><span>Recommended purchase</span><strong>{fmtM(rep.totals.purchase)} m</strong></div>
            </div>
          )}
          <p className="res-sub">{rep.disclaimer}</p>
        </section>
      )}

      <div className="actions after no-print">
        <button type="button" className="btn btn-secondary" onClick={onAgain}><Icon name="edit" size={18} /> Calculate again</button>
        <button type="button" className={"btn btn-ghost" + (confirm ? " danger" : "")} onClick={reset}><Icon name="refresh" size={18} /> {confirm ? "Click again to clear everything" : "Reset"}</button>
        <Link to="/saved" className="btn btn-ghost"><Icon name="bookmark" size={18} /> Saved calculations</Link>
      </div>
      <p className="fine no-print">Saved calculations and recent history stay in this browser only. They will not appear on another device.</p>
    </div>
  );
}
