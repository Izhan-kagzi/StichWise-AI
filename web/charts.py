"""Reference charts (provisional, supplied by the shop owner) and their lookup.

The chart rows are NOT real tailoring measurements. Each cell carries its source and
verification status (data/charts/reference_charts.csv). This module:

  * looks up a chart value for a garment, size, secondary measurement and cloth width
    with a documented interpolation method and explicit warnings (no silent extrapolation);
  * turns chart rows into model training rows (clearly marked source="chart") and
    holds some rows out so the model can be compared with the chart on unseen rows.

Lookup method (same in src/engine.js, checked by tests):
  1. Per chart width, rows are keyed by size (chest or waist). Where several rows share a size,
     the one whose second measurement (length / height) is nearest is used.
  2. The size is linearly interpolated between the two neighbouring sizes. A size outside the
     chart range returns no value and a warning.
  3. For a cloth width not in the chart (36, 44, 54, 56, 58 in), values are linearly
     interpolated between neighbouring chart widths. Wider than 58 in uses the tailor's rough
     rule  value_58 * 58 / width  and says so. Narrower than 36 in returns no value.
  4. The chart is not adjusted for a length that differs from the chart row; a warning says so
     when the gap is more than 2 in.
"""
import csv
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).parent
CHART_PATH = ROOT / "data" / "charts" / "reference_charts.csv"
WIDTHS = [36, 44, 54, 56, 58]
REF_WIDTH = 58

# which measurement is the size axis, and which is the second axis, per chart
AXES = {"shirt": ("chest", None), "pant": ("waist", "length"), "blazer": ("chest", "length"),
        "salwaar": ("waist", "length"), "indowestern": ("chest", "height"), "jodhpuri": ("chest", "length")}
KIND = {"shirt": "upper", "blazer": "upper", "indowestern": "upper", "jodhpuri": "upper",
        "pant": "lower", "salwaar": "lower"}
LENGTH_WARN_IN = 2.0


@lru_cache(maxsize=1)
def load(path=None):
    rows = []
    with open(path or CHART_PATH, newline="") as f:
        for r in csv.DictReader(f):
            rows.append({"chart_id": r["chart_id"], "garment": r["garment"], "size": float(r["size"]),
                         "height": float(r["height"]) if r["height"] else None,
                         "length": float(r["length"]) if r["length"] else None,
                         "width": float(r["width_in"]), "meters": float(r["meters"]),
                         "use": r["use_for_training"] == "1", "source": r["source_type"],
                         "status": r["verification_status"], "notes": r["notes"]})
    return rows


def garments():
    return sorted({r["garment"] for r in load()})


def compact(path=None):
    """Chart as a small structure for the browser: garment -> list of rows with widths."""
    out = {}
    for r in load(path):
        if not r["use"]:
            continue
        g = out.setdefault(r["garment"], {})
        row = g.setdefault(r["chart_id"], {"id": r["chart_id"], "size": r["size"], "second": None, "v": {}})
        axis2 = AXES[r["garment"]][1]
        row["second"] = r[axis2] if axis2 else None
        row["v"][str(int(r["width"]))] = r["meters"]
    return {k: list(v.values()) for k, v in out.items()}


def _interp_size(rows, size, second):
    """rows: list of {size, second, v: {width: m}} for one garment; returns (values_by_width, ids, warn)."""
    by_size = {}
    for r in rows:
        cur = by_size.get(r["size"])
        if cur is None or (second is not None and r["second"] is not None and
                           abs(r["second"] - second) < abs(cur["second"] - second)):
            by_size[r["size"]] = r
    sizes = sorted(by_size)
    if size < sizes[0] - 1e-9 or size > sizes[-1] + 1e-9:
        return None, [], f"size {size:g} is outside the chart range {sizes[0]:g}-{sizes[-1]:g}"
    hi = next(s for s in sizes if s >= size - 1e-9)
    lo = max(s for s in sizes if s <= size + 1e-9)
    ids = [by_size[lo]["id"]] + ([by_size[hi]["id"]] if hi != lo else [])
    vals = {}
    for w in WIDTHS:
        w_key = str(w)
        if w_key not in by_size[lo]["v"] or w_key not in by_size[hi]["v"]:
            continue
        a, b = by_size[lo]["v"][w_key], by_size[hi]["v"][w_key]
        vals[w] = a if hi == lo else a + (b - a) * (size - lo) / (hi - lo)
    return vals, ids, None, by_size[lo], by_size[hi]


def lookup(garment, size, second=None, width=58.0, chart=None):
    """Returns dict(value, method, rows, warnings). value is None when the chart cannot answer."""
    chart = chart if chart is not None else compact()
    out = {"value": None, "method": None, "rows": [], "warnings": []}
    if garment not in chart:
        out["warnings"].append(f"no chart for {garment}")
        return out
    res = _interp_size(chart[garment], size, second)
    if res[0] is None:
        out["warnings"].append(res[2])
        return out
    vals, ids, _, rlo, rhi = res
    out["rows"] = ids
    if second is not None and rlo["second"] is not None:
        gap = max(abs(rlo["second"] - second), abs(rhi["second"] - second))
        if gap > LENGTH_WARN_IN:
            out["warnings"].append(f"your length/height differs from the chart row by {gap:g} in; chart value is not adjusted for it")
    exact_size = rlo["size"] == rhi["size"]
    ws = sorted(vals)
    if width in vals:
        out["value"] = vals[width]
        out["method"] = "exact chart row" if exact_size else "interpolated between chart sizes"
    elif width > REF_WIDTH:
        out["value"] = vals[REF_WIDTH] * REF_WIDTH / width
        out["method"] = "58 in chart value scaled by 58 / width (rough rule)"
        out["warnings"].append(f"{width:g} in is wider than the chart; the rough 58/width rule was used")
    elif width < ws[0]:
        out["warnings"].append(f"{width:g} in is narrower than the chart (36 in); no chart value")
    else:
        lo = max(w for w in ws if w < width)
        hi = min(w for w in ws if w > width)
        out["value"] = vals[lo] + (vals[hi] - vals[lo]) * (width - lo) / (hi - lo)
        out["method"] = "interpolated between chart widths"
        out["warnings"].append(f"{width:g} in is not a chart width; value interpolated, not verified")
    return out


# --------------------------------------------------------------------------
# Training rows from the charts
# --------------------------------------------------------------------------
TEST_EVERY = 4          # every 4th chart row (by order) is held out from training


def _body_upper(chest, ht, rng, jitter):
    j = (lambda s: rng.normal(0, s)) if jitter else (lambda s: 0.0)
    stomach = chest - 2.5 + j(1.2)
    neck = 0.375 * chest + j(0.4)
    return dict(height=ht, chest=chest, stomach=stomach, waist=stomach - 1.5 + j(0.6), neck=neck,
                collar=neck + 0.75 + j(0.2), shoulder=0.44 * chest + j(0.4), bicep=0.335 * chest + j(0.5),
                arm=0.365 * ht + j(0.5))


def _body_lower(waist, ht, rng, jitter):
    j = (lambda s: rng.normal(0, s)) if jitter else (lambda s: 0.0)
    hips = waist + 6 + j(1.2)
    return dict(height=ht, waist=waist, hips=hips, thigh=0.6 * hips + j(0.6), knee=0.4 * hips + j(0.5),
                jhola=0.165 * ht + 0.04 * (hips - 40) + j(0.4))


def chart_row_to_orders(ch_rows, rng, variants, jitter, S):
    """ch_rows: chart rows (all widths) for one chart_id. Returns a list of order dicts."""
    r0 = ch_rows[0]
    g = r0["garment"]
    kind = KIND[g]
    info = S.GARMENTS[kind]["styles"][g]
    out = []
    for v in range(variants):
        ht = 67.5 + (r0["size"] - (39.5 if kind == "upper" else 36)) * 0.35
        if r0["height"]:
            ht = r0["height"]
        ht = float(np.clip(ht + (rng.normal(0, 0.8) if jitter else 0), 58, 78))
        body = (_body_upper(r0["size"], ht, rng, jitter) if kind == "upper" else _body_lower(r0["size"], ht, rng, jitter))
        if r0["length"]:
            length = r0["length"]
        elif g == "shirt":
            length = 29 + 0.35 * (r0["size"] - 40)          # chart has no shirt length: assumed from chest
        else:
            length = info["ratio"] * ht
        for c in ch_rows:
            row = dict(body)
            row.update({"style": g, "fit": 1, "sleeve": "full" if g == "shirt" else "", "collar_type": "proper" if g == "shirt" else "",
                        "kurta_length": "", "daman": "", "cut": "straight" if g == "pant" else "",
                        "length": float(length), "sleeve_len": float(body.get("arm", 0) or 0), "fabric_width": c["width"],
                        "fabric": "suiting" if c["width"] >= 54 else "shirting", "meters": c["meters"],
                        "customer_id": f"CH-{c['chart_id']}-{v}", "order_id": f"{c['chart_id']}-{int(c['width'])}",
                        "source": "chart", "chart_id": c["chart_id"]})
            if g == "salwaar":
                row["hem"] = 18.0
            elif g == "pant":
                row["hem"] = float(row["knee"])
            out.append(row)
    return out


def split_chart_ids(kind):
    """(train_ids, test_ids): chart rows are split by row so held-out sizes are never trained on."""
    train, test = [], []
    for g in garments():
        if KIND[g] != kind:
            continue
        ids = []
        for r in load():
            if r["garment"] == g and r["use"] and r["chart_id"] not in ids:
                ids.append(r["chart_id"])
        for i, cid in enumerate(ids):
            (test if i % TEST_EVERY == TEST_EVERY - 2 else train).append(cid)
    return train, test


def training_rows(kind, S, rng, variants=12):
    """DataFrames (train, test) of chart-derived orders. Test rows use the typical body, one variant."""
    tr_ids, te_ids = split_chart_ids(kind)
    by_id = {}
    for r in load():
        if r["use"]:
            by_id.setdefault(r["chart_id"], []).append(r)
    tr = [o for cid in tr_ids for o in chart_row_to_orders(by_id[cid], rng, variants, True, S)]
    te = [o for cid in te_ids for o in chart_row_to_orders(by_id[cid], rng, 1, False, S)]
    return pd.DataFrame(tr), pd.DataFrame(te)
