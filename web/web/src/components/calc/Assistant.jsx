import { useState } from "react";
import { E } from "../../lib/calc.js";
import { applyPatch, setValue } from "../../lib/calcState.js";
import { useToast } from "../../hooks/useToast.jsx";

// The fit assistant: asks only for what is still needed, using the engine's own questions.
export default function Assistant({ a, state, act }) {
  const toast = useToast();
  const [heightText, setHeightText] = useState("");
  const blocking = a.questions.filter((q) => q.blocking);
  const anyReady = a.kinds.some((k) => a.ready[k]);
  let status;
  if (a.none) status = "Waiting for you to choose a garment";
  else if (!a.questions.length) status = anyReady ? "Everything looks good" : "Waiting for your measurements";
  else if (blocking.length) status = blocking.length === 1 ? "One question before I can estimate" : blocking.length + " questions before I can estimate";
  else status = "Please confirm a detail";
  const shown = a.questions.slice(0, 2);

  function answer(o) {
    if (o.patch) act((s) => applyPatch(s, o.patch));
    if (o.focus) {
      const f = o.focus;
      const inp = document.querySelector('input[data-key="' + f + '"]');
      if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); inp.focus(); }
    }
  }
  function submitHeight(e) {
    e.preventDefault();
    if (isNaN(E.parseHeight(heightText, state.unit))) { toast("Enter a height like 5'7\" or 67."); return; }
    act((s) => setValue(s, "height", heightText));
    setHeightText("");
  }

  return (
    <section className="assistant card-lite" aria-live="polite" aria-labelledby="assistant-h">
      <div className="assistant-head">
        <span className="avatar" aria-hidden="true">S</span>
        <div><h2 id="assistant-h">Fit assistant</h2><p>{status}</p></div>
      </div>
      <div className="bubbles">
        {shown.map((q) => (
          <div className="bubble" key={q.id}>
            <span className={"tag" + (q.blocking ? "" : " tag-soft")}>{q.blocking ? "Needed" : q.info ? "Heads up" : "Please check"}</span>
            <p>{q.text}</p>
            {q.kind === "number" ? (
              <form className="qform" onSubmit={submitHeight}>
                <input aria-label="Your height" placeholder={q.placeholder || ""} autoComplete="off" value={heightText} onChange={(e) => setHeightText(e.target.value)} />
                <button type="submit" className="btn btn-primary btn-sm">Use this</button>
              </form>
            ) : (
              <div className="chips">{q.options.map((o) => <button key={o.label} type="button" className="chip" onClick={() => answer(o)}>{o.label}</button>)}</div>
            )}
          </div>
        ))}
        {a.questions.length > shown.length && <p className="more">+ {a.questions.length - shown.length} more after these</p>}
        {!a.questions.length && (
          <div className="bubble">
            <span className="tag">{a.none ? "Start here" : "All set"}</span>
            <p>{a.none ? "Choose a garment in step 1. I will then ask only for what I still need." : anyReady ? "I have everything I need. Review your details, then calculate." : "Enter your measurements and I will ask only for what is missing."}</p>
          </div>
        )}
      </div>
    </section>
  );
}
