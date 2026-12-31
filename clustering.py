"""Unsupervised measurement and fabric-consumption groups for StitchWise AI.

Clustering is descriptive: it finds groups in the available data and does not
claim body-size standards or replace a tailor's judgement. Models contain only
scaler statistics, centroids and aggregate counts, never customer records.
"""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

MEASUREMENT_FEATURES = ["chest", "waist", "hips", "shoulder", "height"]
MEASUREMENT_LABELS = ["Slim", "Regular", "Broad", "Larger"]
CONSUMPTION_LABELS = ["Low consumption", "Medium consumption", "High consumption"]


def _valid_numeric_frame(frame: pd.DataFrame, fields: list[str]) -> pd.DataFrame:
    missing = [field for field in fields if field not in frame]
    if missing:
        raise ValueError("Missing clustering fields: " + ", ".join(missing))
    clean = frame[fields].apply(pd.to_numeric, errors="coerce")
    clean = clean.replace([np.inf, -np.inf], np.nan).dropna()
    return clean


def _fit_kmeans(values: np.ndarray, n_clusters: int, seed: int):
    if len(values) < n_clusters:
        raise ValueError(f"Need at least {n_clusters} valid rows to fit these clusters.")
    model = KMeans(n_clusters=n_clusters, n_init=20, random_state=seed)
    return model.fit(values)


def fit_measurement_clusters(customers: pd.DataFrame, seed: int = 7) -> dict:
    """Fit four customer profiles using standardized inches for five measures."""
    clean = _valid_numeric_frame(customers, MEASUREMENT_FEATURES)
    scaler = StandardScaler().fit(clean.to_numpy(dtype=float))
    scaled = scaler.transform(clean.to_numpy(dtype=float))
    km = _fit_kmeans(scaled, 4, seed)
    order = np.argsort(km.cluster_centers_.mean(axis=1))
    old_to_new = {int(old): i for i, old in enumerate(order)}
    labels = np.array([old_to_new[int(i)] for i in km.labels_])
    clusters = []
    for i, old in enumerate(order):
        rows = clean.to_numpy(dtype=float)[labels == i]
        center = scaler.mean_ + km.cluster_centers_[old] * scaler.scale_
        clusters.append({
            "id": f"profile-{i + 1}",
            "label": MEASUREMENT_LABELS[i],
            "count": int(len(rows)),
            "share": round(float(len(rows) / len(clean)), 4),
            "center_in": {name: round(float(value), 2) for name, value in zip(MEASUREMENT_FEATURES, center)},
            "suggestion": [
                "A closer silhouette may be a useful starting point; compare it with your preferred ease.",
                "Regular ease is a practical starting point; adjust it for the garment and fabric.",
                "Compare regular and relaxed ease, especially around the chest and hip.",
                "Ask your tailor to check ease, drape and cutting allowances against your full measurements.",
            ][i],
        })
    return {
        "features": MEASUREMENT_FEATURES,
        "unit": "inches",
        "scaler_mean": [round(float(v), 5) for v in scaler.mean_],
        "scaler_scale": [round(float(v), 5) for v in scaler.scale_],
        "centers_scaled": [[round(float(v), 6) for v in km.cluster_centers_[old]] for old in order],
        "clusters": clusters,
        "training_rows": int(len(clean)),
    }


def fit_consumption_clusters(orders: pd.DataFrame, seed: int = 7) -> dict:
    """Cluster order consumption in meters and summarize tiers by garment style."""
    clean = orders.copy()
    if "meters" not in clean or "style" not in clean or "kind" not in clean:
        raise ValueError("Consumption rows need kind, style and meters columns.")
    clean["meters"] = pd.to_numeric(clean["meters"], errors="coerce")
    clean = clean.replace([np.inf, -np.inf], np.nan).dropna(subset=["meters", "style", "kind"])
    clean = clean[clean["meters"] > 0].copy()
    km = _fit_kmeans(clean[["meters"]].to_numpy(dtype=float), 3, seed)
    order = np.argsort(km.cluster_centers_.ravel())
    old_to_new = {int(old): i for i, old in enumerate(order)}
    labels = np.array([old_to_new[int(i)] for i in km.labels_])
    centers = [round(float(km.cluster_centers_[old, 0]), 4) for old in order]
    tiers = []
    for i, old in enumerate(order):
        vals = clean.loc[labels == i, "meters"]
        tiers.append({"label": CONSUMPTION_LABELS[i], "center_m": centers[i], "count": int(len(vals)),
                      "min_m": round(float(vals.min()), 4), "max_m": round(float(vals.max()), 4)})
    style_profiles = {}
    for (kind, style), rows in clean.groupby(["kind", "style"]):
        mean = float(rows["meters"].mean())
        nearest = int(np.argmin(np.abs(np.asarray(centers) - mean)))
        style_profiles.setdefault(kind, {})[style] = {
            "mean_m": round(mean, 4), "tier": CONSUMPTION_LABELS[nearest], "orders": int(len(rows)),
        }
    return {"unit": "meters", "centers_m": centers, "tiers": tiers,
            "by_style": style_profiles, "training_orders": int(len(clean))}


def fit_unsupervised(customers: pd.DataFrame, orders: pd.DataFrame, seed: int = 7) -> dict:
    """Return deployable centroids and privacy-safe aggregate cluster summaries."""
    return {
        "method": "K-Means with StandardScaler",
        "measurement": fit_measurement_clusters(customers, seed),
        "fabric_consumption": fit_consumption_clusters(orders, seed),
    }


def write_cluster_reports(model: dict, output_dir: str | Path) -> None:
    """Write a JSON summary and two small diagnostic plots for training runs."""
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)
    (out / "clustering.json").write_text(json.dumps(model, indent=2))

    profiles = model["measurement"]["clusters"]
    fig, ax = plt.subplots(figsize=(7.2, 5.0), constrained_layout=True)
    colors = ["#688c79", "#d3a645", "#39795d", "#294f40"]
    for i, cluster in enumerate(profiles):
        center = cluster["center_in"]
        ax.scatter(center["waist"], center["chest"], s=110, color=colors[i], label=cluster["label"], edgecolor="white", linewidth=1)
        ax.annotate(cluster["label"], (center["waist"], center["chest"]), xytext=(6, 5), textcoords="offset points", fontsize=9)
    ax.set(title="Measurement cluster centers", xlabel="Waist (in)", ylabel="Chest (in)")
    ax.grid(alpha=.2)
    ax.legend(frameon=False, loc="best")
    fig.savefig(out / "measurement_clusters.png", dpi=150)
    plt.close(fig)

    tiers = model["fabric_consumption"]["tiers"]
    fig, ax = plt.subplots(figsize=(7.2, 4.2), constrained_layout=True)
    ax.bar([x["label"] for x in tiers], [x["count"] for x in tiers], color=colors[:3])
    for i, tier in enumerate(tiers):
        ax.text(i, tier["count"], f'{tier["center_m"]:.2f} m', ha="center", va="bottom", fontsize=9)
    ax.set(title="Orders grouped by fabric consumption", ylabel="Training orders")
    ax.grid(axis="y", alpha=.2)
    ax.set_axisbelow(True)
    fig.savefig(out / "consumption_clusters.png", dpi=150)
    plt.close(fig)
