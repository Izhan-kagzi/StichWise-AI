#!/usr/bin/env python3
"""Command-line prediction from model.json (inches in, meters out).

Examples
  python predict.py upper --style kurta --kurta-length normal --collar-type chinese --daman round \
      --fabric shirting --width 44 --fit 1 --collar 15.5 --neck 15 --shoulder 17.5 --bicep 13 \
      --arm 25 --chest 40 --stomach 38 --waist 36 --length 40
  python predict.py lower --style pant --cut bell --fabric suiting --width 58 --fit 1 \
      --waist 36 --hips 40 --thigh 24 --knee 16 --hem 20 --jhola 11.5 --length 40
  python predict.py upper --style shirt --sleeve half --sleeve-len 10 ...

Prints the estimate, the allowance and the recommended purchase separately.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import schema as S
import inference as I
import reference as R

MODEL_PATH = Path(__file__).parent / "model.json"


def build_parser():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("kind", choices=["upper", "lower"])
    ap.add_argument("--model", default=str(MODEL_PATH))
    ap.add_argument("--style", required=True)
    ap.add_argument("--fabric", choices=S.FABRIC_ORDER, default=None)
    ap.add_argument("--width", type=float, required=True, help="cloth width in inches")
    ap.add_argument("--fit", type=int, default=1, choices=[0, 1, 2])
    ap.add_argument("--length", type=float, required=True, help="finished garment length (in)")
    ap.add_argument("--extras", default="", help="comma list of extra-fabric items, e.g. checks,turnup (see config/allowances.json)")
    ap.add_argument("--height", type=float, help="customer height (in); used for the Indo-Western chart")
    ap.add_argument("--sleeve-len", type=float, help="half-sleeve length (in), shirt with --sleeve half")
    for o in S.OPTIONS:
        ap.add_argument("--" + o.replace("_", "-"), choices=[c for c, _ in S.OPTIONS[o]["choices"]])
    for f in sorted({f for k in S.MEASURE_FIELDS for f in S.MEASURE_FIELDS[k]}):
        ap.add_argument("--" + f, type=float)
    return ap


def main(argv=None):
    a = build_parser().parse_args(argv)
    if a.style not in S.styles(a.kind):
        raise SystemExit(f"'{a.style}' is not a {a.kind} style; choose from {S.styles(a.kind)}")
    info = S.GARMENTS[a.kind]["styles"][a.style]
    rec = {"style": a.style, "fabric": a.fabric or info["fabric"], "fit": a.fit, "fabric_width": a.width,
           "length": a.length, "sleeve_len": a.sleeve_len, "height": a.height}
    for o in S.OPTIONS:
        rec[o] = getattr(a, o)
    missing = []
    for f in S.MEASURE_FIELDS[a.kind]:
        v = getattr(a, f)
        if v is None:
            missing.append("--" + f)
        rec[f] = v
    if a.style == "shirt" and (a.sleeve == "half") and a.sleeve_len is None:
        missing.append("--sleeve-len (needed for a half sleeve; a standard one is about 10)")
    if missing:
        raise SystemExit("Missing: " + ", ".join(missing))
    rng = S.load_validation()["fields"]
    bad = [f"{f}={rec[f]} outside {rng[f]['min']}-{rng[f]['max']} in" for f in S.MEASURE_FIELDS[a.kind]
           if not rng[f]["min"] <= rec[f] <= rng[f]["max"]]
    if not info["len"][0] <= a.length <= info["len"][1]:
        bad.append(f"length {a.length} outside {info['len'][0]}-{info['len'][1]} in for a {a.style}")
    if not rng["fabric_width"]["min"] <= a.width <= rng["fabric_width"]["max"]:
        bad.append(f"width {a.width} outside {rng['fabric_width']['min']}-{rng['fabric_width']['max']} in")
    if bad:
        raise SystemExit("Invalid input: " + "; ".join(bad))
    model = I.load_model(a.model)
    extras = [x for x in a.extras.split(",") if x]
    try:
        out = R.recommend(model, a.kind, rec, extras)
    except ValueError as e:
        raise SystemExit(f"Invalid extras: {e}")
    print(f"{a.style.upper()}  ({rec['fabric']}, {a.width:g} in wide)")
    print(f"  Estimated base consumption : {out['base_m']:.2f} m   [{'provisional chart' if out['method'] == 'chart' else 'model'}]")
    print(f"  Design allowance           : +{out['design_m']:.2f} m")
    print(f"  Pattern-matching allowance : +{out['pattern_m']:.2f} m")
    print(f"  Lining                     : +{out['lining_m']:.2f} m")
    print(f"  Cutting contingency        : +{out['contingency_m']:.2f} m")
    print(f"  Recommended purchase       : {out['purchase_m']:.2f} m")
    print(f"  Model {out['model_m']:.2f} m | chart {out['chart_m'] if out['chart_m'] is None else round(out['chart_m'], 2)} | baseline "
          f"{out['baseline_m'] if out['baseline_m'] is None else round(out['baseline_m'], 2)}")
    for w in out["warnings"]:
        print(f"  Warning: {w}")
    print(f"  {R.STATUS_TEXT}")
    return out


if __name__ == "__main__":
    main()
