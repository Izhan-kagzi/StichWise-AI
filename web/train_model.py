#!/usr/bin/env python3
"""Train, compare, evaluate and export the fabric-consumption models.

    python train_model.py                       # synthetic data only (prototype)
    python train_model.py --real-upper real_upper.csv --real-lower real_lower.csv
    python train_model.py --quick               # small and fast, for tests

What it does, in order
  1. Builds the data. Synthetic orders come from simulator.py. Real records
     (optional CSV) are checked by data_tools.py; nothing is deleted silently.
  2. Splits BY CUSTOMER into train / validation / test, so one person's repeat
     orders can never sit on both sides of a split.
  3. Compares several regression algorithms with group-aware cross-validation
     on the training split only: a style-average baseline, linear regression,
     random forest, extra trees, gradient boosting, shape-constrained gradient
     boosting and a neural network.
  4. Refits the best model that is guaranteed to behave like cloth (more body,
     length or sleeve never needs less fabric; wider cloth never needs more) on
     the whole training split. Unconstrained models are compared, not shipped.
  5. Calibrates the purchase allowance on the validation split (split-conformal
     quantiles, per garment style). The test split is NOT used for this.
  6. Scores once on the held-out test split, using the exported model, which is
     exactly what the web app runs.
  7. Writes reports/evaluation.md and, only if every check passes, replaces
     model.json atomically. A failed run never overwrites a working model.
  8. Fits normalized K-Means measurement and consumption clusters from training
     customers/orders, exports aggregate centroids, and writes diagnostic plots.

All lengths are inches, all consumption is meters.
"""
import argparse
import datetime
import json
import math
import os
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import sklearn
from sklearn.base import BaseEstimator, RegressorMixin
from sklearn.compose import TransformedTargetRegressor
from sklearn.ensemble import (ExtraTreesRegressor, GradientBoostingRegressor, HistGradientBoostingRegressor,
                              RandomForestRegressor)
from sklearn.linear_model import Ridge
from sklearn.model_selection import GroupKFold
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

import data_tools as D
import inference as I
import schema as S
import charts as C
import simulator as sim
import clustering as U

ROOT = Path(__file__).parent
MODEL_VERSION = "3.2.0"
DEPLOYABLE = ("gbr", "forest", "mlp")     # model types in model.json; "hgb" and "hgb_style" export as "gbr"


# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------
def log(msg):
    print(msg, flush=True)


def metrics(y, p):
    err = p - y
    ae = np.abs(err)
    ss_res, ss_tot = float(np.sum(err ** 2)), float(np.sum((y - y.mean()) ** 2))
    return {"n": int(len(y)), "mae_m": float(ae.mean()), "mae_cm": float(ae.mean() * 100),
            "rmse_m": float(np.sqrt(np.mean(err ** 2))), "mape_pct": float(np.mean(ae / y) * 100),
            "r2": 1 - ss_res / ss_tot if ss_tot > 0 else float("nan"),
            "median_ae_cm": float(np.median(ae) * 100), "p90_ae_cm": float(np.quantile(ae, 0.9) * 100),
            "p95_ae_cm": float(np.quantile(ae, 0.95) * 100), "bias_cm": float(err.mean() * 100)}


def preprocess(X, n_cont):
    Z = np.asarray(X, dtype=np.float64).copy()
    Z[:, :n_cont] = np.log(Z[:, :n_cont])
    return Z


class StyleMean(BaseEstimator, RegressorMixin):
    """Baseline: the average log-consumption of the garment style, nothing else."""

    def __init__(self, style_cols=None):
        self.style_cols = style_cols

    def fit(self, X, y, sample_weight=None):
        s = X[:, self.style_cols].argmax(1)
        self.means_ = np.array([y[s == i].mean() if np.any(s == i) else y.mean() for i in range(len(self.style_cols))])
        return self

    def predict(self, X):
        return self.means_[X[:, self.style_cols].argmax(1)]


# --------------------------------------------------------------------------
# Physical shape rules
# --------------------------------------------------------------------------
# +1: more of this never needs less cloth. -1: more of this never needs more cloth. 0: no rule.
SHAPE_RULES = {
    "fabric_width": -1, "fit": +1,
    "opt_sleeve_half": -1, "opt_kurta_length_short": -1, "opt_cut_bell": +1, "opt_cut_narrow": -1,
}


def shape_rules(kind):
    """Monotonic constraint for every model feature, in model order."""
    names, n_cont = S.feature_names(kind)
    return [SHAPE_RULES.get(f, +1 if i < n_cont else 0) for i, f in enumerate(names)]


class PerStyleMonotonic(BaseEstimator, RegressorMixin):
    """One shape-constrained gradient-boosting model per garment style.

    A single constrained model has to cover garments as different as a pajama and a fitted pant,
    and scikit-learn enforces the shape rules conservatively across those interactions, which
    costs accuracy. Fitting each style separately keeps every rule and fits each style better.
    For export the per-style trees are merged into one ensemble: each tree is gated on its style
    column, so the browser engine runs it unchanged."""

    def __init__(self, style_cols=None, cst=None, max_iter=250, learning_rate=0.12, max_leaf_nodes=16,
                 min_samples_leaf=20, seed=7):
        self.style_cols, self.cst, self.max_iter, self.learning_rate = style_cols, cst, max_iter, learning_rate
        self.max_leaf_nodes, self.min_samples_leaf, self.seed = max_leaf_nodes, min_samples_leaf, seed

    def fit(self, X, y, sample_weight=None):
        w = np.ones(len(y)) if sample_weight is None else np.asarray(sample_weight, float)
        self.models_ = {}
        for c in self.style_cols:
            m = X[:, c] == 1
            if not m.any():
                continue
            self.models_[c] = HistGradientBoostingRegressor(
                max_iter=self.max_iter, learning_rate=self.learning_rate, max_leaf_nodes=self.max_leaf_nodes,
                min_samples_leaf=self.min_samples_leaf, l2_regularization=1.0, monotonic_cst=self.cst,
                early_stopping=False, random_state=self.seed).fit(X[m], y[m], sample_weight=w[m])
        self.fallback_ = float(np.average(y, weights=w))
        return self

    def predict(self, X):
        out = np.full(len(X), self.fallback_)
        for c, est in self.models_.items():
            m = X[:, c] == 1
            if m.any():
                out[m] = est.predict(X[m])
        return out


def _gate(col, tree):
    """Wrap an exported tree so it only counts when feature `col` is 1 (left = 0 when the column is 0)."""
    f = [col, -1] + tree["f"]
    t = [0.5, 0.0] + tree["t"]
    r = [2, -1] + [x + 2 if x >= 0 else -1 for x in tree["r"]]
    return {"f": f, "t": t, "r": r}


# --------------------------------------------------------------------------
# Candidate algorithms
# --------------------------------------------------------------------------
def candidates(style_cols, quick, seed, kind="upper"):
    n = 40 if quick else 100
    g = 80 if quick else 300
    h = 120 if quick else 600
    return {
        "per_style_monotonic": {"make": lambda: PerStyleMonotonic(
            style_cols, shape_rules(kind), max_iter=80 if quick else 250, seed=seed),
            "deployable": "hgb_style", "consistent": True,
            "about": f"one shape-constrained boosted model per style, {80 if quick else 250} trees of up to 16 leaves each"},
        "monotonic_boosting": {"make": lambda: HistGradientBoostingRegressor(
            max_iter=h, learning_rate=0.08, max_leaf_nodes=48, min_samples_leaf=20, l2_regularization=1.0,
            monotonic_cst=shape_rules(kind), early_stopping=False, random_state=seed),
            "deployable": "hgb", "consistent": True,
            "about": f"{h} trees of up to 48 leaves, learning rate 0.08, shape rules built in"},
        "style_mean": {"make": lambda: StyleMean(style_cols), "deployable": None,
                       "about": "average of the style, ignores all measurements"},
        "linear": {"make": lambda: make_pipeline(StandardScaler(), Ridge(alpha=1.0)), "deployable": None,
                   "about": "ridge regression on log features"},
        "random_forest": {"make": lambda: RandomForestRegressor(
            n_estimators=n, max_leaf_nodes=256, min_samples_leaf=5, n_jobs=2, random_state=seed),
            "deployable": "forest", "about": f"{n} trees, 256 leaves each"},
        "extra_trees": {"make": lambda: ExtraTreesRegressor(
            n_estimators=n, max_leaf_nodes=256, min_samples_leaf=5, n_jobs=2, random_state=seed),
            "deployable": "forest", "about": f"{n} trees, 256 leaves each"},
        "gradient_boosting": {"make": lambda: GradientBoostingRegressor(
            n_estimators=g, learning_rate=0.08, max_depth=5, subsample=0.8, min_samples_leaf=10, random_state=seed),
            "deployable": "gbr", "about": f"{g} depth-5 trees, learning rate 0.08, no shape rules"},
        "neural_network": {"make": lambda: TransformedTargetRegressor(
            regressor=make_pipeline(StandardScaler(), MLPRegressor(
                hidden_layer_sizes=(64, 32), learning_rate_init=2e-3, batch_size=256,
                max_iter=60 if quick else 300, early_stopping=True, n_iter_no_change=15, random_state=seed)),
            transformer=StandardScaler()),
            "deployable": "mlp", "about": "64-32 hidden units (the previous version's model type)"},
    }


def fit_with_weights(name, est, Z, y, w, rng):
    """Fit an estimator on log-consumption, honouring sample weights."""
    if np.allclose(w, w[0]):
        est.fit(Z, y)
        return est
    if name == "neural_network":                       # MLP cannot take weights: resample
        idx = rng.choice(len(Z), size=len(Z), p=w / w.sum())
        est.fit(Z[idx], y[idx])
    elif name == "linear":
        est.fit(Z, y, ridge__sample_weight=w)
    else:
        est.fit(Z, y, sample_weight=w)
    return est


def cross_validate(Z, y, w, groups, cands, folds, seed):
    """Group-aware CV on TRAINING data only. Scores are in meters."""
    gkf = GroupKFold(n_splits=folds)
    out = {}
    for name, spec in cands.items():
        t0 = time.time()
        preds = np.zeros(len(y))
        for tr, te in gkf.split(Z, y, groups):
            est = fit_with_weights(name, spec["make"](), Z[tr], y[tr], w[tr], np.random.default_rng(seed))
            preds[te] = np.exp(est.predict(Z[te]))
        m = metrics(np.exp(y), preds)
        m["seconds"] = round(time.time() - t0, 1)
        out[name] = m
        log(f"   {name:<18} CV MAE {m['mae_cm']:6.2f} cm  MAPE {m['mape_pct']:5.2f}%  R2 {m['r2']:.4f}  ({m['seconds']}s)")
    return out


# --------------------------------------------------------------------------
# Export to the JSON format the web app and inference.py read
# --------------------------------------------------------------------------
def export_tree(tree_):
    cl, cr = tree_.children_left, tree_.children_right
    feat, thr, val = tree_.feature, tree_.threshold, tree_.value[:, 0, 0]
    order, stack = [], [0]
    while stack:
        n = stack.pop()
        order.append(n)
        if cl[n] != -1:
            stack.append(cr[n])
            stack.append(cl[n])
    pos = {n: i for i, n in enumerate(order)}
    f, t, r = [], [], []
    for n in order:
        if cl[n] == -1:
            f.append(-1); t.append(round(float(val[n]), 6)); r.append(-1)
        else:
            f.append(int(feat[n])); t.append(round(float(thr[n]), 6)); r.append(pos[cr[n]])
    return {"f": f, "t": t, "r": r}


def export_model(kind_name, est, Z_train, y_train, w, quick, seed):
    """Fit-final-and-export for one deployable family. est is a fitted
    tree model, or None for the neural network (trained here as an ensemble)."""
    if kind_name == "gbr":
        return {"type": "gbr", "lr": float(est.learning_rate),
                "init": round(float(np.ravel(est.init_.constant_)[0]), 8),
                "trees": [export_tree(t.tree_) for t in est.estimators_[:, 0]]}
    if kind_name == "forest":
        return {"type": "forest", "trees": [export_tree(t.tree_) for t in est.estimators_]}
    if kind_name == "hgb":
        # Leaf values already include the learning rate, so it is exported as a gbr with lr 1.
        return {"type": "gbr", "lr": 1.0, "init": round(float(np.ravel(est._baseline_prediction)[0]), 8),
                "trees": [export_hgb_tree(p[0].nodes) for p in est._predictors]}
    if kind_name == "hgb_style":
        trees = []
        for c, sub in est.models_.items():
            trees.append(_gate(c, {"f": [-1], "t": [round(float(np.ravel(sub._baseline_prediction)[0]), 8)], "r": [-1]}))
            trees += [_gate(c, export_hgb_tree(p[0].nodes)) for p in sub._predictors]
        return {"type": "gbr", "lr": 1.0, "init": 0.0, "trees": trees}
    raise ValueError(kind_name)


def export_hgb_tree(nodes):
    """HistGradientBoosting tree -> the same f/t/r arrays (left child = next node)."""
    order, stack = [], [0]
    while stack:
        n = stack.pop()
        order.append(n)
        if not nodes["is_leaf"][n]:
            stack.append(int(nodes["right"][n]))
            stack.append(int(nodes["left"][n]))
    pos = {n: i for i, n in enumerate(order)}
    f, t, r = [], [], []
    for n in order:
        if nodes["is_leaf"][n]:
            f.append(-1); t.append(round(float(nodes["value"][n]), 7)); r.append(-1)
        else:
            f.append(int(nodes["feature_idx"][n])); t.append(float(nodes["num_threshold"][n])); r.append(pos[int(nodes["right"][n])])
    return {"f": f, "t": t, "r": r}


def train_mlp_ensemble(Z, y, w, quick, seed, members=5):
    scaler = StandardScaler().fit(Z)
    Zs = scaler.transform(Z)
    y_mean, y_std = float(y.mean()), float(y.std())
    ys = (y - y_mean) / y_std
    rng = np.random.default_rng(seed)
    nets = []
    for k in range(members):
        idx = rng.choice(len(Zs), size=len(Zs), p=w / w.sum())
        net = MLPRegressor(hidden_layer_sizes=(64, 32), learning_rate_init=2e-3, batch_size=256,
                           max_iter=60 if quick else 400, early_stopping=True, n_iter_no_change=20,
                           random_state=seed + k).fit(Zs[idx], ys[idx])
        nets.append([{"W": np.round(a, 6).tolist(), "b": np.round(b, 6).tolist()}
                     for a, b in zip(net.coefs_, net.intercepts_)])
    return {"type": "mlp", "x_mean": np.round(scaler.mean_, 6).tolist(),
            "x_std": np.round(scaler.scale_, 6).tolist(), "y_mean": y_mean, "y_std": y_std, "nets": nets}


# --------------------------------------------------------------------------
# Calibration of the purchase allowance (split conformal, per style)
# --------------------------------------------------------------------------
def conformal_band(ratio, lo_q=0.10, hi_q=0.90):
    n = len(ratio)
    hi_level = min(1.0, math.ceil((n + 1) * hi_q) / n)
    lo_level = max(0.0, math.floor((n + 1) * lo_q) / n)
    return float(np.quantile(ratio, lo_level)), float(np.quantile(ratio, hi_level))


def calibrate_margins(styles, style_idx, y, p, min_rows=60):
    ratio = y / p - 1.0
    pooled = conformal_band(ratio)
    out, counts = {}, {}
    for i, s in enumerate(styles):
        m = style_idx == i
        counts[s] = int(m.sum())
        lo, hi = conformal_band(ratio[m]) if m.sum() >= min_rows else pooled
        out[s] = [round(min(0.0, lo), 4), round(max(0.0, hi), 4)]
    return out, counts


# --------------------------------------------------------------------------
# One kind (upper or lower)
# --------------------------------------------------------------------------
def synthetic_orders(kind, args, rng):
    """Simulated orders, cached on disk. The cache key covers every file that changes the data,
    so editing the simulator, schema, charts or config always regenerates it."""
    import hashlib
    cache_dir = getattr(args, "data_cache", None)
    if not cache_dir:
        return sim.generate(kind, args.customers, rng), False
    h = hashlib.sha256(f"{kind}|{args.customers}|{args.seed}|{rng.bit_generator.state['state']}".encode())
    for f in sorted([ROOT / "simulator.py", ROOT / "schema.py", ROOT / "charts.py", ROOT / "data/charts/reference_charts.csv",
                     *sorted((ROOT / "config").glob("*.json"))]):
        h.update(f.read_bytes())
    path = Path(cache_dir) / f"synthetic_{kind}_{h.hexdigest()[:16]}.pkl"
    if path.exists():
        return pd.read_pickle(path), True
    df = sim.generate(kind, args.customers, rng)
    path.parent.mkdir(parents=True, exist_ok=True)
    df.to_pickle(path)
    return df, False


def build_data(kind, args, rng, report_dir):
    """Returns dict of DataFrames: synth {train,val,test}, real {train,val,test} or None."""
    t0 = time.time()
    syn_rng = np.random.default_rng(int(rng.integers(2 ** 32)))     # same draw whether or not the cache is used
    syn, cached = synthetic_orders(kind, args, syn_rng)
    log(f"   synthetic: {len(syn):,} orders from {args.customers:,} customers "
        f"({'from cache' if cached else f'{time.time() - t0:.0f}s'})")
    tr, va, te = D.group_split(syn, (0.70, 0.15, 0.15), args.seed)
    data = {"synth": {"train": syn.iloc[tr], "val": syn.iloc[va], "test": syn.iloc[te]}, "real": None,
            "quality": None}
    data["chart"] = None
    if not args.no_charts:
        ctr, cte = C.training_rows(kind, S, np.random.default_rng(args.seed + 31))
        data["chart"] = {"train": ctr, "test": cte}
        log(f"   provisional chart rows: {len(ctr):,} training orders, {len(cte)} held-out cells (unverified, see data/charts)")
    path = getattr(args, f"real_{kind}")
    if path:
        raw = D.read_csv(path)
        clean, rep = D.check_records(raw, kind)
        D.write_report(rep, report_dir / f"data_quality_{kind}.json")
        log(f"   real records: {rep['rows_in']} read, {rep['rows_used']} usable, "
            f"{len(rep['skipped'])} skipped, {len(rep['flagged'])} flagged (see reports/data_quality_{kind}.json)")
        if rep["errors"]:
            raise SystemExit(f"{path}: " + "; ".join(rep["errors"]))
        data["quality"] = rep
        n_cust = clean["customer_id"].nunique()
        if n_cust >= 30:
            a, b, c = D.group_split(clean, (0.60, 0.20, 0.20), args.seed)
            data["real"] = {"train": clean.iloc[a], "val": clean.iloc[b], "test": clean.iloc[c]}
        else:
            log(f"   only {n_cust} real customers: used for training, too few to evaluate")
            data["real"] = {"train": clean, "val": clean.iloc[0:0], "test": clean.iloc[0:0]}
    return data


def chart_holdout(styles, te_df, Xte, predict):
    """Compare the model, chart interpolation and the tailor baseline rule on chart rows that were
    held out of training. The chart itself is provisional, so this measures agreement with the chart only."""
    base = json.loads((ROOT / "config" / "baselines.json").read_text())["garments"]
    held = set(te_df["chart_id"])
    chart_wo = {g: [r for r in rows if r["id"] not in held] for g, rows in C.compact().items()}
    pred = predict(Xte)
    acc = {}
    for i, r in enumerate(te_df.to_dict("records")):
        st = r["style"]
        size_key, second_key = C.AXES[st]
        size = r["chest"] if size_key == "chest" else r["waist"]
        second = None if second_key is None else (r["height"] if second_key == "height" else r["length"])
        a = acc.setdefault(st, {"m": [], "c": [], "b": []})
        a["m"].append(abs(pred[i] - r["meters"]))
        ci = C.lookup(st, size, second, r["fabric_width"], chart_wo)["value"]
        if ci is not None:
            a["c"].append(abs(ci - r["meters"]))
        b = base.get(st, {}).get("meters")
        if b:
            a["b"].append(abs(b * 58.0 / r["fabric_width"] - r["meters"]))
    out, primary = {}, {s: "model" for s in styles}
    for st, a in acc.items():
        mm = float(np.mean(a["m"]))
        cm = float(np.mean(a["c"])) if a["c"] else None
        bm = float(np.mean(a["b"])) if a["b"] else None
        out[st] = {"n": len(a["m"]), "model_mae_m": mm, "chart_mae_m": cm, "baseline_mae_m": bm}
        primary[st] = "chart" if (cm is not None and cm < mm) else "model"
    return out, primary


def shape_check(kind, names, X, predict, n=400, tol=0.002):
    """Change one input at a time on real test rows and count predictions that move the wrong way
    by more than 0.2%. Body measurements are scaled up 3-15%, width stepped over 24-70 in, options flipped."""
    rules = shape_rules(kind)
    rows = X[np.random.default_rng(3).choice(len(X), min(n, len(X)), replace=False)]
    out = {}
    for i, (f, sign) in enumerate(zip(names, rules)):
        if sign == 0:
            continue
        if f == "fabric_width":
            grid = np.arange(24, 72, 2.0)
            batch = np.repeat(rows, len(grid), 0); batch[:, i] = np.tile(grid, len(rows))
            p = predict(batch).reshape(len(rows), len(grid))
            bad = np.diff(p, axis=1) > tol * p[:, :-1]
        elif f == "fit":
            lo, hi = rows.copy(), rows.copy(); lo[:, i] = 0; hi[:, i] = 2
            mid = rows.copy(); mid[:, i] = 1
            a, b, c = predict(lo), predict(mid), predict(hi)
            bad = np.concatenate([b < a * (1 - tol), c < b * (1 - tol)])
        elif f.startswith("opt_"):
            on = rows[rows[:, i] == 1] if np.any(rows[:, i] == 1) else rows[:0]
            if not len(on):
                continue
            off = on.copy(); off[:, i] = 0
            bad = (predict(on) - predict(off)) * sign < -tol * predict(off)
        else:
            base = predict(rows)
            bad = np.zeros(0, bool)
            for k in (1.03, 1.08, 1.15):
                up = rows.copy(); up[:, i] *= k
                bad = np.concatenate([bad, predict(up) < base * (1 - tol)])
        out[f] = {"checked": int(np.size(bad)), "violations": int(np.sum(bad))}
    return out


def run_kind(kind, args, rng, report_dir):
    styles = S.styles(kind)
    names, n_cont = S.feature_names(kind)
    style_cols = [names.index("style_" + s) for s in styles]
    log(f"\n== {kind.upper()} ({', '.join(styles)})")
    data = build_data(kind, args, rng, report_dir)

    # ---- matrices
    def enc(df):
        return D.to_matrix(df, kind) if len(df) else (np.zeros((0, len(names))), np.zeros(0))

    Xs_tr, ys_tr = enc(data["synth"]["train"])
    Xs_va, ys_va = enc(data["synth"]["val"])
    Xs_te, ys_te = enc(data["synth"]["test"])
    train_df = data["synth"]["train"]
    X_tr, y_tr = Xs_tr, ys_tr
    w = np.ones(len(y_tr))
    groups = train_df["customer_id"].to_numpy()
    real = data["real"]
    real_counts = {"train": 0, "val": 0, "test": 0}
    if real is not None:
        Xr_tr, yr_tr = enc(real["train"])
        Xr_va, yr_va = enc(real["val"])
        Xr_te, yr_te = enc(real["test"])
        real_counts = {"train": len(yr_tr), "val": len(yr_va), "test": len(yr_te)}
        if len(yr_tr):
            X_tr = np.vstack([X_tr, Xr_tr]); y_tr = np.concatenate([y_tr, yr_tr])
            w = np.concatenate([w, np.full(len(yr_tr), args.real_weight)])
            groups = np.concatenate([groups, real["train"]["customer_id"].to_numpy()])
    chart = data["chart"]
    chart_counts = {"train": 0, "test": 0}
    if chart is not None and len(chart["train"]):
        Xc_tr, yc_tr = enc(chart["train"])
        X_tr = np.vstack([X_tr, Xc_tr]); y_tr = np.concatenate([y_tr, yc_tr])
        w = np.concatenate([w, np.full(len(yc_tr), args.chart_weight)])
        groups = np.concatenate([groups, chart["train"]["customer_id"].to_numpy()])
        chart_counts = {"train": len(yc_tr), "test": len(chart["test"])}
    Z_tr = preprocess(X_tr, n_cont)
    ylog = np.log(y_tr)

    # ---- model comparison (group CV on training data only, on a subsample for speed)
    cap = 4000 if args.quick else args.cv_rows
    sel = np.arange(len(y_tr))
    if len(sel) > cap:
        ug = np.unique(groups)
        rng.shuffle(ug)
        keep, total = set(), 0
        counts = pd.Series(groups).value_counts()
        for g in ug:
            if total >= cap:
                break
            keep.add(g); total += counts[g]
        sel = np.where(np.isin(groups, list(keep)))[0]
    log(f"   comparing models with {3}-fold group CV on {len(sel):,} training rows")
    cands = candidates(style_cols, args.quick, args.seed, kind)
    cv = cross_validate(Z_tr[sel], ylog[sel], w[sel], groups[sel], cands, 3, args.seed)
    ranked = sorted([n for n in cv if cands[n]["deployable"] and cands[n].get("consistent")], key=lambda n: cv[n]["mae_cm"])
    best = ranked[0]
    log(f"   selected: {best} (lowest cross-validated MAE among models that obey the shape rules)")

    # ---- final fit on the whole training split
    fam = cands[best]["deployable"]
    t0 = time.time()
    if fam == "mlp":
        model = train_mlp_ensemble(Z_tr, ylog, w, args.quick, args.seed)
    else:
        final_est = fit_with_weights(best, cands[best]["make"](), Z_tr, ylog, w, rng)
        model = export_model(fam, final_est, Z_tr, ylog, w, args.quick, args.seed)
    log(f"   final fit {time.time() - t0:.0f}s")
    g = {"features": names, "n_cont": n_cont, "styles": styles, "model": model, "margins": {s: [0, 0] for s in styles}}

    def predict(X):
        return I.predict_matrix(g, X)

    # ---- allowance calibration on validation data (never on test)
    use_real_val = real is not None and real_counts["val"] >= 60
    if use_real_val:
        Xc, yc, df_c = Xr_va, yr_va, real["val"]
        cal_source = f"{len(yc)} real validation records"
    else:
        Xc, yc, df_c = Xs_va, ys_va, data["synth"]["val"]
        cal_source = f"{len(yc):,} synthetic validation orders"
    sidx = np.array([styles.index(s) for s in df_c["style"]])
    margins, margin_counts = calibrate_margins(styles, sidx, yc, predict(Xc))
    g["margins"] = margins
    g["calibration"] = {"method": "split conformal, per style", "central_interval": 0.8,
                        "purchase_coverage_target": 0.9, "source": cal_source, "rows_per_style": margin_counts}

    # ---- final scores on held-out test data, from the exported model
    def score_set(X, y, df):
        p = predict(X)
        out = {"overall": metrics(y, p), "by_style": {}, "by_fabric": {}, "by_width": {}}
        sidx = np.array([styles.index(s) for s in df["style"]])
        for i, s in enumerate(styles):
            m = sidx == i
            if m.sum():
                out["by_style"][s] = metrics(y[m], p[m])
        for f in S.FABRIC_ORDER:
            m = (df["fabric"] == f).to_numpy()
            if m.sum():
                out["by_fabric"][f] = metrics(y[m], p[m])
        for lbl, lo, hi in (("under 44 in", 0, 44), ("44 to 54 in", 44, 54), ("54 in and over", 54, 99)):
            m = ((df["fabric_width"] >= lo) & (df["fabric_width"] < hi)).to_numpy()
            if m.sum():
                out["by_width"][lbl] = metrics(y[m], p[m])
        hi = np.array([margins[s][1] for s in df["style"]])
        lo = np.array([margins[s][0] for s in df["style"]])
        out["coverage"] = {"purchase_covers": float(np.mean(y <= p * (1 + hi))),
                           "inside_likely_range": float(np.mean((y >= p * (1 + lo)) & (y <= p * (1 + hi))))}
        return out, p

    test_synth, p_te = score_set(Xs_te, ys_te, data["synth"]["test"])
    test_real = None
    if real is not None and real_counts["test"]:
        test_real, _ = score_set(Xr_te, yr_te, real["test"])
    val_synth, _ = score_set(Xs_va, ys_va, data["synth"]["val"])
    log(f"   TEST (synthetic, {test_synth['overall']['n']:,} orders): MAE {test_synth['overall']['mae_cm']:.2f} cm, "
        f"MAPE {test_synth['overall']['mape_pct']:.2f}%, R2 {test_synth['overall']['r2']:.4f}")
    if test_real:
        log(f"   TEST (real, {test_real['overall']['n']} records): MAE {test_real['overall']['mae_cm']:.2f} cm")

    # ---- agreement with the provisional chart on held-out chart rows (this is NOT real-world accuracy)
    chart_check, primary = None, {s: "model" for s in styles}
    if chart is not None and len(chart["test"]):
        chart_check, primary = chart_holdout(styles, chart["test"], enc(chart["test"])[0], predict)
        for s, c in chart_check.items():
            log(f"   held-out chart rows, {s}: model {c['model_mae_m']:.3f} m, chart interpolation "
                f"{c['chart_mae_m'] if c['chart_mae_m'] is None else round(c['chart_mae_m'], 3)} m -> uses {primary[s]}")

    # ---- reference points on the same test data
    refs = {}
    for nm in ("style_mean", "linear"):
        est = fit_with_weights(nm, cands[nm]["make"](), Z_tr, ylog, w, rng)
        refs[nm] = metrics(ys_te, np.exp(est.predict(preprocess(Xs_te, n_cont))))
    area = []
    for r in data["synth"]["test"].head(3000).to_dict("records"):
        area.append(sim.area_rule_meters(kind, r["style"], r, r["fabric_width"], 1.0 if r["fabric"] == "suiting" else 0.0))
    refs["area_rule (first version idea)"] = metrics(ys_te[:len(area)], np.array(area))

    # ---- irreducible noise: re-draw the simulator's randomness for the same orders
    noise_rng = np.random.default_rng(args.seed + 999)
    again = np.array([sim.fabric_meters(kind, r["style"], r, r["fabric_width"], 1.0 if r["fabric"] == "suiting" else 0.0, noise_rng)
                      for r in data["synth"]["test"].head(2000).to_dict("records")])
    first = ys_te[:len(again)]
    noise_floor_cm = float(np.mean(np.abs(first - again)) * 100 / math.sqrt(2))

    # ---- width behaviour: cloth should never need MORE when it gets wider
    wi = names.index("fabric_width")
    suit_i = names.index("suiting")
    sample = Xs_te[np.random.default_rng(1).choice(len(Xs_te), min(300, len(Xs_te)), replace=False)]
    viol, tot = 0, 0
    grid = np.arange(36, 62, 2.0)
    for row in sample:
        batch = np.repeat(row[None, :], len(grid), 0)
        batch[:, wi] = grid
        p = predict(batch)
        d = np.diff(p) / p[:-1]
        viol += int(np.sum(d > 0.01)); tot += len(d)
    mono = {"rows_checked": int(len(sample)), "increase_over_1pct_rate": viol / max(tot, 1)}
    mono["shape_violations"] = shape_check(kind, names, Xs_te, predict)
    log(f"   shape rules: {sum(v['violations'] for v in mono['shape_violations'].values())} violations "
        f"in {sum(v['checked'] for v in mono['shape_violations'].values()):,} checks")

    # ---- round trip check of the export against the fitted sklearn model
    parity = None
    if fam != "mlp":
        ref = np.exp(final_est.predict(preprocess(Xs_te[:2000], n_cont)))
        parity = float(np.max(np.abs(ref - predict(Xs_te[:2000])) / ref))
    else:
        parity = 0.0

    ranges = {f: [float(np.round(np.quantile(X_tr[:, i], 0.001), 2)), float(np.round(np.quantile(X_tr[:, i], 0.999), 2))]
              for i, f in enumerate(names[:n_cont])}
    g.update({"ranges": ranges, "size_kb": 0})
    cluster_orders = data["synth"]["train"][["style", "meters"]].copy()
    cluster_orders["kind"] = kind
    cluster_customers = []
    if data["real"] is not None and len(data["real"]["train"]):
        real_orders = data["real"]["train"][["style", "meters"]].copy()
        real_orders["kind"] = kind
        cluster_orders = pd.concat([cluster_orders, real_orders], ignore_index=True)
        present = [f for f in U.MEASUREMENT_FEATURES if f in data["real"]["train"]]
        if present:
            cluster_customers.append(data["real"]["train"].groupby("customer_id", sort=False)[present].first().reindex(columns=U.MEASUREMENT_FEATURES))
    result = {"g": g, "family": fam, "selected": best, "cv": cv, "cands": {k: {"about": v["about"], "deployable": v["deployable"]} for k, v in cands.items()},
              "test_synth": test_synth, "test_real": test_real, "val_synth": val_synth, "refs": refs,
              "noise_floor_cm": noise_floor_cm, "monotonic": mono, "parity": parity,
              "counts": {"synth_train": int(len(ys_tr)), "synth_val": int(len(ys_va)), "synth_test": int(len(ys_te)),
                         "real": real_counts, "cv_rows": int(len(sel))},
              "quality": data["quality"], "margins": margins, "chart_check": chart_check, "primary": primary,
              "clustering_orders": cluster_orders, "clustering_customers": cluster_customers,
              "chart_counts": chart_counts}
    return result


# --------------------------------------------------------------------------
# Checks and reporting
# --------------------------------------------------------------------------
def gate(results, quick=False):
    problems = []
    min_r2 = 0.80 if quick else 0.92
    for kind, r in results.items():
        t = r["test_synth"]["overall"]
        if not (t["r2"] >= min_r2):
            problems.append(f"{kind}: test R2 {t['r2']:.3f} below {min_r2}")
        if not (t["mape_pct"] <= 8.0):
            problems.append(f"{kind}: test MAPE {t['mape_pct']:.1f}% above 8%")
        for s, c in (r.get("chart_check") or {}).items():
            if c["model_mae_m"] > 0.30:
                problems.append(f"{kind}: model is {c['model_mae_m']:.2f} m away from held-out chart rows for {s}")
        # scikit-learn compares float32 inputs; the exported model compares float64, so a row sitting exactly on a
        # split threshold can differ by a fraction of a percent. Anything bigger means the export is wrong.
        sv = {f: v for f, v in r["monotonic"].get("shape_violations", {}).items() if v["violations"]}
        if sv:
            problems.append(f"{kind}: predictions move the wrong way for " + ", ".join(f"{f} ({v['violations']})" for f, v in sv.items()))
        if r["parity"] is not None and r["parity"] > 5e-3:
            problems.append(f"{kind}: exported model differs from the fitted model by {r['parity']:.2e}")
        for s, (lo, hi) in r["margins"].items():
            if not (np.isfinite(lo) and np.isfinite(hi)) or hi > 0.5 or lo < -0.5:
                problems.append(f"{kind}: unreasonable allowance for {s}: {lo}, {hi}")
    return problems


def fmt(x, d=2):
    return f"{x:.{d}f}"


def metric_row(name, m):
    return (f"| {name} | {m['n']:,} | {fmt(m['mae_cm'])} | {fmt(m['rmse_m'] * 100)} | {fmt(m['mape_pct'])}% | "
            f"{fmt(m['r2'], 4)} | {fmt(m['p90_ae_cm'])} |")


HEAD = "| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |\n|---|---|---|---|---|---|---|\n"


def write_report(path, results, status, args):
    L = []
    L.append("# StitchWise fabric model: evaluation report\n")
    L.append(f"Model version {MODEL_VERSION}, generated {datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}.\n")
    L.append("## Read this first\n")
    L.append(f"**Status: {status['label']}**\n")
    if status["real_world_validated"]:
        L.append("Real tailoring records were held out and scored; see the 'Real held-out test' tables below.\n")
    else:
        L.append("No verified real tailoring records were used for evaluation. Every number below comes from "
                 "simulated cutting data made by `simulator.py`. They show how well the model learned the "
                 "simulator and how it behaves on customers it has not seen. **They are not the accuracy on real "
                 "garments, which is unknown until the model is scored on real records.**\n")
    L.append("Units: lengths in inches, consumption in meters. MAE in cm is the average gap between predicted and "
             "actual cloth length, for example predicting 2.90 m when 3.00 m was used is a 10 cm error.\n")
    for kind, r in results.items():
        t = r["test_synth"]
        L.append(f"\n## {kind.capitalize()}-body garments ({', '.join(S.styles(kind))})\n")
        L.append(f"Selected model: **{r['selected'].replace('_', ' ')}** ({r['cands'][r['selected']]['about']}).\n")
        c = r["counts"]
        L.append(f"Data: {c['synth_train']:,} simulated training orders, {c['synth_val']:,} validation, "
                 f"{c['synth_test']:,} held-out test, split by customer. "
                 f"Real records: {c['real']['train']} train, {c['real']['val']} validation, {c['real']['test']} test.\n")
        L.append("### Model comparison (3-fold group cross-validation on training data, test data untouched)\n")
        L.append("| model | CV MAE (cm) | CV MAPE | CV R2 | note |\n|---|---|---|---|---|")
        for n, m in sorted(r["cv"].items(), key=lambda kv: kv[1]["mae_cm"]):
            note = r["cands"][n]["about"] + ("; **selected**" if n == r["selected"] else
                                             ("; compared only (can break the shape rules)" if r["cands"][n]["deployable"] else "; baseline only"))
            L.append(f"| {n.replace('_', ' ')} | {fmt(m['mae_cm'])} | {fmt(m['mape_pct'])}% | {fmt(m['r2'], 4)} | {note} |")
        L.append("")
        L.append("### Held-out test, simulated data\n")
        L.append(HEAD + metric_row("overall", t["overall"]))
        L.append(f"\nIrreducible noise in the simulated labels is about {fmt(r['noise_floor_cm'])} cm of average error, "
                 "so the model cannot do much better than that on this data, and an error near this value does not "
                 "mean the model is 'almost perfect' for real tailors, whose variation is larger.\n")
        L.append("Error by garment style\n")
        L.append(HEAD + "\n".join(metric_row(s, m) for s, m in t["by_style"].items()))
        L.append("\nError by fabric and cloth width\n")
        L.append(HEAD + "\n".join(metric_row(s, m) for s, m in list(t["by_fabric"].items()) + list(t["by_width"].items())))
        L.append("\n### Reference points on the same test data\n")
        L.append(HEAD + "\n".join(metric_row(n, m) for n, m in r["refs"].items()))
        L.append("\n### Purchase allowance\n")
        L.append(f"Calibrated on {r['g']['calibration']['source']} (split-conformal, per style). On the held-out test data the "
                 f"recommended purchase (before rounding up to 5 cm) covered {fmt(t['coverage']['purchase_covers'] * 100, 1)}% of jobs "
                 f"(target 90%), and {fmt(t['coverage']['inside_likely_range'] * 100, 1)}% fell inside the 'likely range' (target 80%). "
                 "This describes the simulated data only.\n")
        L.append("| style | likely low | likely high (allowance) |\n|---|---|---|")
        for s, (lo, hi) in r["margins"].items():
            L.append(f"| {s} | {fmt(lo * 100, 1)}% | +{fmt(hi * 100, 1)}% |")
        L.append(f"\nWidth behaviour: in {fmt(r['monotonic']['increase_over_1pct_rate'] * 100, 2)}% of 2-inch width steps the model "
                 "predicted more than 1% extra cloth for a wider cloth (it should not).\n")
        sv = r["monotonic"].get("shape_violations", {})
        if sv:
            L.append("Shape rules (checked on held-out orders by changing one input at a time; a bigger body, longer garment, "
                     "looser fit, full sleeve or bell cut must never need less cloth, and wider cloth must never need more):\n")
            L.append("| input | checks | wrong-way predictions |\n|---|---|---|")
            for f, v in sv.items():
                L.append(f"| {f.replace('opt_', '').replace('_', ' ')} | {v['checked']:,} | {v['violations']} |")
            L.append("")
        if r.get("chart_check"):
            L.append("### Agreement with the provisional tailor charts (held-out chart rows)\n")
            L.append("These rows come from the charts you supplied, which are not verified workshop measurements. "
                     "The table shows how close each method is to chart values it did **not** see. "
                     "It is **not** accuracy on real garments.\n")
            L.append("| style | held-out cells | model MAE (m) | chart interpolation MAE (m) | tailor baseline rule MAE (m) | method used |\n|---|---|---|---|---|---|")
            for s, c in r["chart_check"].items():
                f3 = lambda x: "n/a" if x is None else f"{x:.3f}"
                L.append(f"| {s} | {c['n']} | {f3(c['model_mae_m'])} | {f3(c['chart_mae_m'])} | {f3(c['baseline_mae_m'])} | {r['primary'][s]} |")
            L.append("")
        if r["test_real"]:
            L.append("### Real held-out test\n")
            L.append(HEAD + metric_row("overall", r["test_real"]["overall"]))
            L.append("\nError by garment style (real)\n")
            L.append(HEAD + "\n".join(metric_row(s, m) for s, m in r["test_real"]["by_style"].items()))
            if r["test_real"]["overall"]["n"] < 100:
                L.append("\n**The real test set has fewer than 100 records, so this estimate is uncertain.**\n")
        else:
            L.append("### Real held-out test\n\nNone. No real test records were available.\n")
    L.append("\n## Remaining limitations\n")
    for line in LIMITATIONS:
        L.append(f"- {line}")
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(L) + "\n")


LIMITATIONS = [
    "The training data is simulated. Real accuracy is unknown until verified tailoring records are collected and scored.",
    "The simulator's overall scale for each garment is set from rough tailoring rules of thumb, not measured records.",
    "Design details such as pleats, pockets, waistband styles, lining, embroidery and pattern matching are not inputs.",
    "Cloth with a one-way nap, stripes or checks needs extra length that is only roughly covered by the suiting allowance.",
    "Cutting layouts depend on the cutter; two good tailors can differ by 10 cm or more on the same order.",
    "Sizes far outside the typical adult ranges in config/validation_ranges.json are accepted but the estimate is less reliable.",
    "Kurta and pajama are predicted separately and added; a combined layout on one cloth is not modelled.",
]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--customers", type=int, default=16000, help="synthetic customers per garment group")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--real-upper", help="CSV of real upper-wear records (see templates/)")
    ap.add_argument("--real-lower", help="CSV of real bottom-wear records (see templates/)")
    ap.add_argument("--real-weight", type=float, default=5.0, help="training weight of one real record")
    ap.add_argument("--chart-weight", type=float, default=4.0, help="training weight of one chart-derived row")
    ap.add_argument("--no-charts", action="store_true", help="do not train on the provisional tailor charts")
    ap.add_argument("--cv-rows", type=int, default=15000, help="rows used for the model comparison")
    ap.add_argument("--quick", action="store_true", help="small and fast run for tests")
    ap.add_argument("--data-cache", default=str(ROOT / ".cache"), help="folder for cached simulated data ('' to disable)")
    ap.add_argument("--generate-only", action="store_true", help="build (and cache) the simulated data, then stop")
    ap.add_argument("--out", default=str(ROOT / "model.json"))
    ap.add_argument("--reports-dir", default=str(ROOT / "reports"))
    args = ap.parse_args()
    if args.quick:
        args.customers = min(args.customers, 1500)
    report_dir = Path(args.reports_dir)
    report_dir.mkdir(parents=True, exist_ok=True)

    rng = np.random.default_rng(args.seed)
    t0 = time.time()
    if args.generate_only:
        for i, k in enumerate(("upper", "lower")):
            r = np.random.default_rng(args.seed + i)
            synthetic_orders(k, args, np.random.default_rng(int(r.integers(2 ** 32))))
            log(f"{k}: simulated data ready ({time.time() - t0:.0f}s)")
        return
    results = {k: run_kind(k, args, np.random.default_rng(args.seed + i), report_dir) for i, k in enumerate(("upper", "lower"))}

    real_test_n = {k: (r["test_real"]["overall"]["n"] if r["test_real"] else 0) for k, r in results.items()}
    validated = all(n >= 100 for n in real_test_n.values())
    n_real = sum(r["counts"]["real"]["train"] + r["counts"]["real"]["val"] + r["counts"]["real"]["test"] for r in results.values())
    status = {
        "real_world_validated": validated,
        "synthetic_only": n_real == 0,
        "real_records": n_real,
        "real_test_records": real_test_n,
        "label": ("Validated on held-out real tailoring records" if validated else
                  ("Prototype: trained on simulated cutting data" + ("" if args.no_charts else " and provisional tailor charts") +
                   ", not yet verified on real tailoring records")),
        "trained_on_charts": not args.no_charts,
    }
    problems = gate(results, args.quick)
    write_report(report_dir / "evaluation.md", results, status, args)
    (report_dir / "evaluation.json").write_text(json.dumps(
        {k: {"selected": r["selected"], "cv": r["cv"], "test_synth": r["test_synth"], "test_real": r["test_real"],
             "refs": r["refs"], "noise_floor_cm": r["noise_floor_cm"], "monotonic": r["monotonic"],
             "counts": r["counts"], "margins": r["margins"], "chart_check": r["chart_check"], "primary": r["primary"]}
         for k, r in results.items()}, indent=2))
    if problems:
        log("\nCHECKS FAILED, model.json was NOT replaced:\n  - " + "\n  - ".join(problems))
        sys.exit(1)

    model = {
        "version": MODEL_VERSION,
        "schema_version": S.SCHEMA_VERSION,
        "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "library": {"scikit_learn": sklearn.__version__, "numpy": np.__version__},
        "units": {"measurements": "inches", "fabric_width": "inches", "output": "meters"},
        "status": status,
        "preprocessing": {"log_transform": "first n_cont features", "target": "log(meters)"},
        "data": {"synthetic_customers_per_group": args.customers,
                 "synthetic_orders": {k: r["counts"]["synth_train"] + r["counts"]["synth_val"] + r["counts"]["synth_test"] for k, r in results.items()},
                 "real_records": n_real, "seed": args.seed,
                 "chart_rows": {k: r["chart_counts"] for k, r in results.items()}, "chart_weight": args.chart_weight,
                 "split": "by customer: 70% train, 15% validation (calibration), 15% test"},
        "schema": S.public_schema(),
        "validation": S.load_validation(),
        "recommended_fabric": {s: info["fabric"] for k in ("upper", "lower") for s, info in S.GARMENTS[k]["styles"].items()},
    }
    synthetic_customers = pd.DataFrame(sim.sample_bodies(args.customers, np.random.default_rng(args.seed + 1009)))
    real_customer_frames = [frame for r in results.values() for frame in r["clustering_customers"]]
    if real_customer_frames:
        real_customers = pd.concat(real_customer_frames).groupby(level=0, sort=False)[U.MEASUREMENT_FEATURES].first().reset_index(drop=True)
        clustering_customers = pd.concat([synthetic_customers, real_customers], ignore_index=True)
        measurement_source = "simulated body profiles plus available real training customers"
    else:
        clustering_customers = synthetic_customers
        measurement_source = "simulated body profiles"
    clustering_orders = pd.concat([r["clustering_orders"] for r in results.values()], ignore_index=True)
    model["unsupervised"] = U.fit_unsupervised(clustering_customers, clustering_orders, args.seed)
    model["unsupervised"]["measurement"]["source"] = measurement_source
    model["unsupervised"]["fabric_consumption"]["source"] = "synthetic training orders plus available real training orders"
    U.write_cluster_reports(model["unsupervised"], report_dir)
    for kind, r in results.items():
        g = r["g"]
        g["selected"] = r["selected"]
        g["primary"] = r["primary"]
        g["chart_check"] = r["chart_check"]
        g["metrics"] = {"test_synthetic": r["test_synth"]["overall"], "test_real": r["test_real"]["overall"] if r["test_real"] else None,
                        "noise_floor_cm": r["noise_floor_cm"], "cv": {k: v["mae_cm"] for k, v in r["cv"].items()}}
        model[kind] = g
    problems = I.check_model(model)
    if problems:
        log("\nMODEL FAILED VALIDATION, model.json was NOT replaced:\n  - " + "\n  - ".join(problems))
        sys.exit(1)
    out = Path(args.out)
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(model, separators=(",", ":")))
    I.load_model(tmp)                                    # must reload cleanly
    os.replace(tmp, out)
    for kind, r in results.items():
        r["g"]["size_kb"] = 0
    log(f"\nSaved {out} ({out.stat().st_size / 1024:.0f} KB) in {time.time() - t0:.0f}s. Report: {report_dir / 'evaluation.md'}")


if __name__ == "__main__":
    main()
