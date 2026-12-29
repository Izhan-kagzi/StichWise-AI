import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "../components/ui.jsx";
import Stepper from "../components/calc/Stepper.jsx";
import Assistant from "../components/calc/Assistant.jsx";
import StepOutfit from "../components/calc/StepOutfit.jsx";
import StepMeasure from "../components/calc/StepMeasure.jsx";
import StepFabric, { Review } from "../components/calc/StepFabric.jsx";
import StepResults from "../components/calc/StepResults.jsx";
import Icon from "../components/Icon.jsx";
import { Callout } from "../components/ui.jsx";
import { useCalculator } from "../hooks/useCalculator.js";
import { useHistory } from "../hooks/useLocalStore.js";
import { useNavigate, usePageTitle, useSearchParams } from "../router.jsx";
import { E, MODEL, MODEL_PROBLEMS } from "../lib/calc.js";
import { blankState, clearAll, clone, hasAnyGarment, presetState } from "../lib/calcState.js";
import { buildReport } from "../lib/report.js";

export default function Calculator() {
  usePageTitle("Fabric Calculator");
  const { state, analysis: a, act, replace } = useCalculator();
  const history = useHistory();
  const params = useSearchParams();
  const navigate = useNavigate();
  const topRef = useRef(null);
  const [calculating, setCalculating] = useState(false);
  const hasAny = hasAnyGarment(state);
  const [step, setStepRaw] = useState(() => (state.generated && hasAny ? 4 : hasAny ? 2 : 1));

  const setStep = useCallback((n) => {
    setStepRaw(n);
    const el = topRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);

  // keep what the person already typed when they pick a different outfit
  const applyPreset = useCallback((upper, lower) => {
    const n = presetState(state.unit, upper, lower);
    n.values = clone(state.values); n.height = state.height; n.fit = state.fit;
    replace(n);
    setStep(2);
  }, [state, replace, setStep]);

  // /calculator?upper=kurta&lower=pajama comes from the outfit cards
  useEffect(() => {
    const u = params.get("upper"), l = params.get("lower");
    if (!u && !l) return;
    applyPreset(E.GARMENTS.upper.styles[u] ? u : null, E.GARMENTS.lower.styles[l] ? l : null);
    navigate("/calculator", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  if (MODEL_PROBLEMS.length) {
    return (
      <div className="container section">
        <Callout tone="warn" title="The model file does not match this app">No estimate is shown. {MODEL_PROBLEMS.join(" ")}</Callout>
      </div>
    );
  }

  const kinds = a.kinds;
  const allReady = kinds.length > 0 && kinds.every((k) => a.ready[k]);
  const measured = kinds.length > 0 && kinds.every((k) => a.missing[k].filter((f) => f !== "width").length === 0);
  const done = [hasAny, measured, allReady, state.generated && allReady];
  const enabled = [true, hasAny, hasAny, hasAny && state.generated];

  function calculate() {
    if (!allReady || calculating) return;
    setCalculating(true);
    setTimeout(() => {
      const next = clone(state);
      next.generated = true; next.isExample = false;
      replace(next);
      history.push(buildReport(next, E.computeAll(next, MODEL)), next);
      setCalculating(false);
      setStep(4);
    }, 450);
  }
  const reset = () => { replace(blankState(state.unit)); setStepRaw(1); };
  const why = a.none ? "Choose a garment first." : "Finish the items marked Missing and answer the assistant's questions.";

  return (
    <>
      <PageHeader eyebrow="Fabric Calculator" title="Estimate your fabric">Four short steps: pick the outfit, enter measurements, choose the cloth, and see how many meters to buy.</PageHeader>
      <div className="container calc" ref={topRef}>
        <Stepper step={step} setStep={setStep} done={done} enabled={enabled} />

        {state.isExample && step < 4 && (
          <div className="notice no-print">
            <span>Sample measurements are loaded so you can see how it works. Type over them with your own details.</span>
            <button type="button" className="linkbtn" onClick={() => { act((s) => { clearAll(s); }); setStep(2); }}>Start with a blank form</button>
          </div>
        )}

        <div className="calc-layout">
          <div className="calc-main">
            {step === 1 && <StepOutfit state={state} act={act} replace={replace} onPreset={applyPreset} />}
            {step === 2 && <StepMeasure state={state} act={act} a={a} />}
            {step === 3 && (
              <>
                <StepFabric state={state} act={act} a={a} />
                <Review state={state} a={a} />
              </>
            )}
            {step === 4 && <StepResults state={state} a={a} act={act} onAgain={() => setStep(2)} onReset={reset} />}

            {step < 4 && (
              <div className="step-nav no-print">
                {step > 1 ? <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}><Icon name="arrowLeft" size={18} /> Back</button> : <span />}
                {step < 3 && <button type="button" className="btn btn-primary" disabled={!hasAny} onClick={() => setStep(step + 1)}>Next <Icon name="arrowRight" size={18} /></button>}
                {step === 3 && (
                  <button type="button" className="btn btn-primary btn-lg" disabled={!allReady || calculating} onClick={calculate}>
                    {calculating ? <><span className="spinner" aria-hidden="true" /> Calculating</> : <><Icon name="calculator" size={18} /> {state.generated ? "Update estimate" : "Calculate fabric"}</>}
                  </button>
                )}
              </div>
            )}
            {step === 3 && !allReady && <p className="hint step-why no-print">{why}</p>}
            {step === 1 && !hasAny && <p className="hint step-why no-print">Choose a garment to continue.</p>}
          </div>

          {step < 4 && (
            <aside className="calc-side no-print" aria-label="Fit assistant">
              <Assistant a={a} state={state} act={act} />
              <div className="card-lite recap">
                <h2>Your selection</h2>
                {kinds.length ? kinds.map((k) => {
                  const s = state[k], v = a.inputs[k];
                  return <p key={k}><strong>{E.styleLabel(k, s.style)}</strong><span>{E.FABRICS[s.fabric || E.styleInfo(k, s.style).fabric].label}{v && v.fabric_width ? ", " + v.fabric_width + "″" : ""}</span></p>;
                }) : <p className="muted">Nothing selected yet.</p>}
                <p className="fine">Prototype v{MODEL.version}. Estimates are not yet verified on real tailoring records.</p>
              </div>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}
