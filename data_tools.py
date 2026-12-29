"""Loading, checking and splitting tailoring records (synthetic or real).

A record is one finished garment. Columns (all lengths in INCHES, `meters` is
the cloth really used):

  customer_id, order_id     who and which order (kurta + pajama of one order
                            share order_id; one person's orders share customer_id)
  style                     see schema.py (shirt, kurta, ... / pant, pajama, ...)
  fabric                    shirting | suiting
  fit                       0 slim, 1 regular, 2 relaxed
  sleeve, collar_type, kurta_length, daman, cut
                            style options; leave blank when they do not apply
  <measurements>            upper: collar neck shoulder bicep arm chest stomach waist
                            lower: waist hips thigh knee hem jhola
  length                    finished garment length
  sleeve_len                finished sleeve length (only needed for half sleeve)
  fabric_width              cloth width
  meters                    actual fabric consumption (the label)

Nothing is deleted silently. Every skipped or suspicious row is listed in the
data-quality report with its row number and the reason.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

import schema as S

OPTION_COLS = ["sleeve", "collar_type", "kurta_length", "daman", "cut"]


def columns(kind):
    meas = S.MEASURE_FIELDS[kind]
    cols = ["customer_id", "order_id", "style", "fabric", "fit"] + OPTION_COLS + meas
    for extra in ("length", "sleeve_len", "fabric_width", "meters"):
        if extra not in cols:
            cols.append(extra)
    return cols


def read_csv(path):
    return pd.read_csv(path, dtype=str, keep_default_na=False).apply(lambda s: s.str.strip())


def check_records(df, kind, validation=None):
    """Validate a DataFrame of raw (string) records.

    Returns (clean_df, report). clean_df has numeric columns and only rows that
    are usable. report lists everything that was skipped or flagged."""
    validation = validation or S.load_validation()
    rng = validation["fields"]
    styles = S.styles(kind)
    report = {"kind": kind, "rows_in": int(len(df)), "errors": [], "skipped": [], "flagged": [],
              "duplicates": [], "notes": []}
    need = ["style", "fabric", "fit", "meters"] + [c for c in S.CONT_FEATURES[kind] if c != "sleeve_len"]
    missing_cols = [c for c in need if c not in df.columns]
    if missing_cols:
        report["errors"].append(f"missing columns: {missing_cols}")
        return df.iloc[0:0], report
    df = df.copy()
    df.insert(0, "row", np.arange(2, len(df) + 2))        # spreadsheet row number (header is row 1)
    for c in ("customer_id", "order_id") + tuple(OPTION_COLS) + ("sleeve_len",):
        if c not in df.columns:
            df[c] = ""

    num_cols = [c for c in S.CONT_FEATURES[kind] if c in df.columns] + ["fit", "meters"]
    for c in num_cols:
        df[c + "_raw"] = df[c]
        df[c] = pd.to_numeric(df[c].replace("", np.nan), errors="coerce")

    skip = {}

    def mark(rows, reason):
        for r in rows:
            skip.setdefault(int(r), []).append(reason)

    # missing / non-numeric values
    for c in [c for c in num_cols if c != "sleeve_len"]:
        bad = df[df[c].isna()]
        for _, r in bad.iterrows():
            mark([r["row"]], f"{c} is missing or not a number ({r[c + '_raw']!r})")
    # style / fabric / fit / options
    mark(df[~df["style"].isin(styles)]["row"], f"style not one of {styles}")
    mark(df[~df["fabric"].str.lower().isin(S.FABRIC_ORDER)]["row"], "fabric must be shirting or suiting")
    mark(df[~df["fit"].isin([0, 1, 2])]["row"], "fit must be 0, 1 or 2")
    for opt in OPTION_COLS:
        allowed = [c for c, _ in S.OPTIONS[opt]["choices"]] + [""]
        mark(df[~df[opt].isin(allowed)]["row"], f"{opt} must be one of {allowed[:-1]} or blank")
    half = (df["style"] == "shirt") & (df["sleeve"] == "half")
    mark(df[half & df["sleeve_len"].isna()]["row"], "half sleeve needs sleeve_len")

    # impossible values (hard limits)
    for c in S.CONT_FEATURES[kind]:
        if c not in df.columns or c not in rng:
            continue
        lo, hi = rng[c]["min"], rng[c]["max"]
        sel = df[c].notna() & ((df[c] < lo) | (df[c] > hi))
        if c == "sleeve_len":
            sel = sel & half
        for _, r in df[sel].iterrows():
            mark([r["row"]], f"{c}={r[c]} is outside {lo}-{hi} in (impossible, or the file is not in inches)")
    # unit sanity: a whole column that looks like centimetres
    meas = [c for c in S.MEASURE_FIELDS[kind] if c in df.columns]
    big = [c for c in meas if df[c].notna().any() and df[c].median() > rng[c]["max"]]
    if len(big) >= 3:
        report["errors"].append(f"columns {big} look like centimetres; convert every length to inches")
    # label sanity
    for _, r in df[df["meters"].notna() & (df["meters"] <= 0)].iterrows():
        mark([r["row"]], "meters must be positive")
    short = df[df["meters"].notna() & df["length"].notna() & (df["meters"] < df["length"] * S.IN_TO_M * 0.95)]
    for _, r in short.iterrows():
        mark([r["row"]], f"meters={r['meters']} is less than the garment length itself ({r['length']} in)")

    # exact duplicates and repeated order ids
    key_cols = [c for c in df.columns if c not in ("row",) and not c.endswith("_raw")]
    dup = df.duplicated(subset=key_cols, keep="first")
    for _, r in df[dup].iterrows():
        report["duplicates"].append({"row": int(r["row"]), "reason": "exact duplicate of an earlier row"})
        mark([r["row"]], "exact duplicate (kept once)")
    if df["order_id"].ne("").any():
        rep = df[(df["order_id"] != "") & df.duplicated(subset=["order_id", "style"], keep="first") & ~dup]
        for _, r in rep.iterrows():
            report["flagged"].append({"row": int(r["row"]), "reason": f"order_id {r['order_id']} repeats the same style"})

    # unusual but possible: kept, listed for a human to look at
    keep_mask = ~df["row"].isin(skip.keys())
    for c in S.CONT_FEATURES[kind]:
        if c not in rng or c not in df.columns:
            continue
        t_lo, t_hi = rng[c]["typ_min"], rng[c]["typ_max"]
        sel = keep_mask & df[c].notna() & ((df[c] < t_lo) | (df[c] > t_hi))
        if c == "sleeve_len":
            sel = sel & half
        for _, r in df[sel].iterrows():
            report["flagged"].append({"row": int(r["row"]), "reason": f"{c}={r[c]} is outside the typical {t_lo}-{t_hi} in; kept"})
    # consumption outliers within comparable jobs (style x cloth width band)
    ok = df[keep_mask & df["meters"].notna() & df["length"].notna()].copy()
    if len(ok) >= 20:
        ok["band"] = (ok["fabric_width"] // 6).astype(int)
        ok["ratio"] = ok["meters"] / (ok["length"] * S.IN_TO_M)
        for _, g in ok.groupby(["style", "band"]):
            if len(g) < 8:
                continue
            med = g["ratio"].median()
            mad = (g["ratio"] - med).abs().median() or 1e-9
            z = (g["ratio"] - med).abs() / (1.4826 * mad)
            for _, r in g[z > 4].iterrows():
                report["flagged"].append({"row": int(r["row"]), "reason": (
                    f"cloth used is {r['ratio']:.1f} x the garment length, similar jobs use about {med:.1f} x; "
                    "kept, please check the label")})

    for r, reasons in sorted(skip.items()):
        report["skipped"].append({"row": r, "reasons": reasons})
    clean = df[~df["row"].isin(skip.keys())].copy()
    clean = clean.drop(columns=[c for c in clean.columns if c.endswith("_raw")])
    clean["fabric"] = clean["fabric"].str.lower()
    clean["source"] = "real"
    if "customer_id" in clean and clean["customer_id"].eq("").all():
        report["notes"].append("no customer_id column values: every row is treated as a separate customer, so "
                               "one person's repeat orders could end up in both training and test data")
        clean["customer_id"] = [f"R{i}" for i in range(len(clean))]
    clean.loc[clean["customer_id"] == "", "customer_id"] = [f"R{i}" for i in clean.index[clean["customer_id"] == ""]]
    report["rows_used"] = int(len(clean))
    return clean.drop(columns=["row"]), report


def to_matrix(df, kind):
    """Encode a clean DataFrame as (X, y) in schema feature order."""
    rows = df.to_dict("records")
    X = np.array([S.encode_row(kind, r) for r in rows], dtype=np.float64)
    return X, df["meters"].to_numpy(dtype=np.float64)


def group_split(df, fractions, seed):
    """Split rows into parts by customer so one person is never in two parts.
    fractions: e.g. (0.7, 0.15, 0.15). Returns a list of index arrays."""
    groups = df["customer_id"].to_numpy()
    idx = np.arange(len(df))
    if len(set(groups)) < len(fractions) * 2:
        raise ValueError("too few customers to split")
    first = GroupShuffleSplit(n_splits=1, train_size=fractions[0], random_state=seed)
    train, rest = next(first.split(idx, groups=groups))
    parts = [train]
    remaining = rest
    left = fractions[1:]
    while len(left) > 1:
        share = left[0] / sum(left)
        gs = GroupShuffleSplit(n_splits=1, train_size=share, random_state=seed + len(left))
        a, b = next(gs.split(remaining, groups=groups[remaining]))
        parts.append(remaining[a])
        remaining = remaining[b]
        left = left[1:]
    parts.append(remaining)
    return parts


def write_report(report, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(report, indent=2))
