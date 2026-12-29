"""Reference methods around the model: tailor baselines, chart lookup, design allowances.

One answer is built from separate, visible parts (nothing is combined invisibly):

  base estimate        model OR provisional chart (whichever train_model.py found closer to held-out chart rows)
  design allowance     sum of the ticked design items            (config/allowances.json)
  pattern allowance    sum of the ticked pattern items
  lining               sum of the ticked lining items
  cutting contingency  tailor's safety margin                    (config/allowances.json)
  recommended purchase base + all of the above, rounded up to 5 cm

All allowance numbers are the tailor's rules of thumb and are unverified. The browser app
(src/engine.js) implements the same steps; tests compare the two.
"""
import json
import math
from pathlib import Path

import charts as C
import inference as I
import schema as S

ROOT = Path(__file__).parent
STATUS_TEXT = "Preliminary estimate: requires validation against actual tailoring records."
LENGTH_NEED_NOTE = "Your length differs from the chart row"


def load_config():
    return (json.loads((ROOT / "config" / "baselines.json").read_text()),
            json.loads((ROOT / "config" / "allowances.json").read_text()))


def export_for_web():
    base, allow = load_config()
    return {"baselines": base, "allowances": allow, "chart": C.compact(), "status_text": STATUS_TEXT}


def pick(rule, low, high):
    return {"low": low, "high": high}.get(rule, (low + high) / 2)


def baseline_estimate(style, width, baselines=None):
    baselines = baselines or load_config()[0]
    b = baselines["garments"].get(style, {}).get("meters")
    return None if b is None else b * baselines["reference_width_in"] / width


def chart_keys(style, rec):
    """(size, second) used to look the garment up in its chart."""
    size_key, second_key = C.AXES[style]
    size = rec[size_key]
    if second_key is None:
        return size, None
    if second_key == "height":
        h = rec.get("height")
        inferred = h is None
        if inferred:
            h = rec["length"] / S.GARMENTS["upper"]["styles"][style]["ratio"]
        return size, (h, inferred)
    return size, rec["length"]


def base_estimate(model, kind, rec):
    """Model value, chart value, baseline rule, and which one becomes the base estimate."""
    style, width = rec["style"], rec["fabric_width"]
    g = model[kind]
    import numpy as np
    x = np.array([S.encode_row(kind, rec)])
    model_m = float(I.predict_matrix(g, x)[0])
    out = {"model_m": model_m, "chart_m": None, "chart_method": None, "chart_rows": [], "baseline_m": None,
           "warnings": [], "base_m": model_m, "method": "model"}
    if style in C.AXES:
        size, second = chart_keys(style, rec)
        inferred = False
        if isinstance(second, tuple):
            second, inferred = second
        res = C.lookup(style, size, second, width)
        out["chart_m"], out["chart_method"], out["chart_rows"] = res["value"], res["method"], res["rows"]
        out["warnings"] += res["warnings"]
        if inferred:
            out["warnings"].append("height was inferred from the garment length")
        gap = any(w.startswith("your length/height differs") for w in res["warnings"])
        if res["value"] is not None and g.get("primary", {}).get(style) == "chart" and not gap:
            out["base_m"], out["method"] = res["value"], "chart"
        if res["value"] is not None and abs(res["value"] - model_m) / res["value"] > 0.10:
            out["warnings"].append(f"model ({model_m:.2f} m) and chart ({res['value']:.2f} m) differ by more than 10%")
    out["baseline_m"] = baseline_estimate(style, width)
    if out["method"] == "model" and style in C.AXES and out["chart_m"] is None:
        out["warnings"].append("outside the chart range: the model estimate is used")
    if width not in C.WIDTHS and not (36 <= width <= 58):
        out["warnings"].append(f"{width:g} in has no validation data; estimate is provisional")
    return out


def allowance_items(style, rec, selected, allowances=None):
    allowances = allowances or load_config()[1]
    defs = {d["key"]: d for d in allowances["garments"].get(style, [])}
    chosen = []
    for k in selected:
        d = defs.get(k)
        if d is None:
            raise ValueError(f"unknown allowance '{k}' for {style}")
        for opt, val in (d.get("hide_if") or {}).items():
            if rec.get(opt) == val:
                raise ValueError(f"'{k}' does not apply when {opt} is {val}")
        chosen.append(d)
    groups = [d["group"] for d in chosen if d.get("group")]
    if len(groups) != len(set(groups)):
        raise ValueError("only one item per design group can be chosen")
    keys = {d["key"] for d in chosen}
    for d in chosen:
        if keys & set(d.get("excludes", [])):
            raise ValueError(f"'{d['key']}' cannot be combined with {sorted(keys & set(d['excludes']))}")
    return chosen


def recommend(model, kind, rec, selected=(), allowances=None):
    allowances = allowances or load_config()[1]
    b = base_estimate(model, kind, rec)
    rule = allowances["rule"]
    items = allowance_items(rec["style"], rec, selected, allowances)
    parts = {"design": 0.0, "pattern": 0.0, "lining": 0.0}
    for d in items:
        parts[d["category"]] += pick(rule, d["low"], d["high"])
    lo, hi = allowances["contingency_m"]
    contingency = pick(rule, lo, hi)
    total = b["base_m"] + sum(parts.values()) + contingency
    purchase = I.round_up(total)
    return {**b, "design_m": parts["design"], "pattern_m": parts["pattern"], "lining_m": parts["lining"],
            "contingency_m": contingency, "purchase_m": purchase, "items": [d["key"] for d in items],
            "status": STATUS_TEXT}


def combine(parts):
    """Combined outfit: every garment is calculated on its own cloth and the results are added.
    parts: list of recommend() results. Nothing is added twice."""
    return {"estimate_m": sum(p["base_m"] for p in parts), "purchase_m": sum(p["purchase_m"] for p in parts)}
