"""Prediction from an exported model.json, in pure numpy.

This is the Python twin of the browser engine (src/engine.js). Tests compare
the two, so the features, their order and the arithmetic cannot drift apart.

Exported model types (per kind, in model[kind]["model"]):
  gbr    gradient boosting: init + learning_rate * sum(trees)
  forest random forest / extra trees: mean of trees
  mlp    ensemble of small neural networks on standardised inputs
Every type predicts log(meters); the result is exp(prediction).

Tree format: parallel arrays f (feature index, -1 for a leaf), t (threshold, or
the leaf value for a leaf) and r (index of the right child). The left child is
always the next node (index + 1).
"""
import json
import math
from pathlib import Path

import numpy as np

import schema as S

ROUND_STEP_M = 0.05      # purchase quantities are rounded up to 5 cm


class ModelError(Exception):
    pass


def load_model(path):
    m = json.loads(Path(path).read_text())
    problems = check_model(m)
    if problems:
        raise ModelError("; ".join(problems))
    return m


def check_model(m):
    """Return a list of problems; empty when the model is usable."""
    problems = []
    for key in ("version", "schema_version", "status", "upper", "lower", "validation", "schema"):
        if key not in m:
            problems.append(f"missing '{key}'")
    if problems:
        return problems
    if m["schema_version"] != S.SCHEMA_VERSION:
        problems.append(f"model schema {m['schema_version']} does not match code schema {S.SCHEMA_VERSION}")
    for kind in ("upper", "lower"):
        g = m[kind]
        names, n_cont = S.feature_names(kind)
        if g.get("features") != names:
            problems.append(f"{kind}: feature list or order differs from schema.py")
        if g.get("n_cont") != n_cont:
            problems.append(f"{kind}: n_cont mismatch")
        if g.get("model", {}).get("type") not in ("gbr", "forest", "mlp"):
            problems.append(f"{kind}: unsupported model type")
        for s in S.styles(kind):
            if s not in g.get("margins", {}):
                problems.append(f"{kind}: no allowance for style {s}")
    return problems


def _tree_arrays(tree):
    return (np.asarray(tree["f"], dtype=np.int64), np.asarray(tree["t"], dtype=np.float64),
            np.asarray(tree["r"], dtype=np.int64))


def _predict_tree(arrs, Z):
    f, t, r = arrs
    idx = np.zeros(len(Z), dtype=np.int64)
    rows = np.arange(len(Z))
    while True:
        fi = f[idx]
        leaf = fi < 0
        if leaf.all():
            return t[idx]
        x = Z[rows, np.where(leaf, 0, fi)]
        nxt = np.where(x <= t[idx], idx + 1, r[idx])
        idx = np.where(leaf, idx, nxt)


def preprocess(g, X):
    Z = np.asarray(X, dtype=np.float64).copy()
    Z[:, :g["n_cont"]] = np.log(Z[:, :g["n_cont"]])
    return Z


def log_prediction(g, X):
    """Model output in log-meters for each row of the raw feature matrix X."""
    Z = preprocess(g, X)
    mdl = g["model"]
    if mdl["type"] == "gbr":
        total = np.full(len(Z), float(mdl["init"]))
        for tr in mdl["trees"]:
            total += mdl["lr"] * _predict_tree(_tree_arrays(tr), Z)
        return total
    if mdl["type"] == "forest":
        return np.mean([_predict_tree(_tree_arrays(tr), Z) for tr in mdl["trees"]], axis=0)
    # mlp ensemble
    Zs = (Z - np.array(mdl["x_mean"])) / np.array(mdl["x_std"])
    outs = []
    for net in mdl["nets"]:
        h = Zs
        for i, layer in enumerate(net):
            h = h @ np.array(layer["W"]) + np.array(layer["b"])
            if i < len(net) - 1:
                h = np.maximum(h, 0)
        outs.append(h[:, 0] * mdl["y_std"] + mdl["y_mean"])
    return np.mean(outs, axis=0)


def predict_matrix(g, X):
    """Estimated fabric (m) for each row of the raw feature matrix X."""
    return np.exp(log_prediction(g, X))


def round_up(meters, step=ROUND_STEP_M):
    return math.ceil(meters / step - 1e-9) * step


def recommend(g, style, estimate):
    """Split the answer into estimate, allowance and purchase quantity.

    low/high come from the calibration of this model on held-out validation
    jobs (see reports/evaluation.md). They describe the model's own error on
    that data; they are not a confidence level for real garments."""
    low, high = g["margins"][style]
    purchase = round_up(estimate * (1 + high))
    return {"estimate_m": estimate, "likely_low_m": estimate * (1 + low),
            "likely_high_m": estimate * (1 + high), "purchase_m": purchase,
            "allowance_m": purchase - estimate}


def predict_record(model, kind, record):
    """Predict one garment. record: dict as described in schema.encode_row."""
    g = model[kind]
    x = np.array([S.encode_row(kind, record)])
    est = float(predict_matrix(g, x)[0])
    out = recommend(g, record["style"], est)
    out["status"] = model["status"]["label"]
    return out
