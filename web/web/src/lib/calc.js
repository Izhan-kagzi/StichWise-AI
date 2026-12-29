// One place that wires the calculation engine to the trained model and the
// reference data (charts, baselines, allowances). Nothing here recalculates
// anything: every number shown in the app comes from E.computeAll().
import E from "./engine.js";
import MODEL from "../data/model.json";
import REF from "../data/ref.json";

E.setup(MODEL, REF);

export { E, MODEL, REF };
export const MODEL_PROBLEMS = E.checkModel(MODEL);
export const STATUS_TEXT = (REF && REF.status_text) || "Preliminary estimate: requires validation against actual tailoring records.";
export const DISCLAIMER =
  "This is an estimate, not a tailor's cutting plan. The amount can vary with garment design, cutting layout, fabric width and tailoring practice. Details such as pleats, pockets, waistband and patterned cloth that must be matched are not measured and can change it.";

export const fmtM = (x) => (Math.round(x * 100) / 100).toFixed(2);
export const plusM = (x) => "+" + fmtM(x) + " m";
export const styleInfo = (kind, key) => E.styleInfo(kind, key);
