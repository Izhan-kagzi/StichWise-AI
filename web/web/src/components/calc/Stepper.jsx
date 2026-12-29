import Icon from "../Icon.jsx";

const NAMES = ["Outfit", "Measurements", "Fabric", "Results"];

export default function Stepper({ step, setStep, done, enabled }) {
  return (
    <ol className="stepper no-print" aria-label="Calculator steps">
      {NAMES.map((n, i) => {
        const id = i + 1;
        const cls = "stepper-item" + (step === id ? " current" : "") + (done[i] ? " done" : "");
        return (
          <li key={n} className={cls}>
            <button type="button" disabled={!enabled[i]} aria-current={step === id ? "step" : undefined} onClick={() => setStep(id)}>
              <span className="stepper-dot">{done[i] && step !== id ? <Icon name="check" size={16} strokeWidth={2.4} /> : id}</span>
              <span className="stepper-name">{n}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
