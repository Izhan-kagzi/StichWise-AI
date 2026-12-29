import { E, REF, fmtM } from "../lib/calc.js";

// Answers are written from what the app actually does (see Methodology).
export function getFaq() {
  const g = REF.baselines.garments;
  const k = g.kurta && g.kurta.meters != null ? fmtM(g.kurta.meters) : null;
  const p = g.pant && g.pant.meters != null ? fmtM(g.pant.meters) : null;
  const upper = E.GARMENTS.upper.order.map((s) => E.GARMENTS.upper.styles[s].label).join(", ");
  const lower = E.GARMENTS.lower.order.map((s) => E.GARMENTS.lower.styles[s].label).join(", ");
  return [
    { q: "How much fabric is required for a Kurta Pajama?",
      a: "It depends on your measurements, the kurta length and style, and the cloth width. The app estimates the kurta and the pajama separately, because they are cut from separate cloths, then adds them on the shopping list." +
        (k ? " For orientation, the tailor-supplied starting value for a normal kurta is about " + k + " m at 58-inch cloth (unverified); your own numbers move the result up or down." : "") },
    { q: "Does fabric width affect fabric consumption?",
      a: "Yes. Wider cloth usually needs fewer meters. The app compares the widths it supports for your chosen cloth (shirting 36, 44 and 58 in; suiting 54, 58 and 60 in) and lets you enter another width from 24 to 70 in. Where no chart value exists for a width, a rough 58/width rule is used and the result says so." },
    { q: "Which measurements are required?",
      a: "For upper wear: collar, neck, shoulder, bicep, sleeve length, chest, stomach and waist, plus the garment length. For bottom wear: waist, hips, thigh, knee, pant hem opening and jhola (crotch depth), plus the garment length. If you do not know the length, the calculator can estimate it from your height. The waist is shared when you choose both." },
    { q: "Are the calculations exact?",
      a: "No. The result is an estimate, not a cutting plan. It is a prototype trained on simulated cutting data and provisional tailor charts, and it has not yet been checked against real tailoring records. Pleats, pockets, waistbands and patterned cloth that must be matched can change the amount, so confirm the figure with your tailor before buying." },
    { q: "Which outfits are supported?",
      a: "Upper wear: " + upper + ". Bottom wear: " + lower + ". You can estimate one garment or one of each, for example a kurta with a pajama or a blazer with a pant." },
    { q: "Can I download the results?",
      a: "Yes. On the results page you can download a PDF report (made in your browser), print the report, copy the shopping list, or save the calculation in this browser. Saved calculations stay in this browser only, so they will not appear on another device." },
    { q: "Is my information stored anywhere?",
      a: "There is no account and no server. Anything you save is kept in your own browser's local storage, and you can delete it from the Saved page at any time." },
  ];
}
