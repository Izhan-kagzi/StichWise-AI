import { E, MODEL } from "../../lib/calc.js";

function nearestCluster(values, centers) {
  let best = 0, bestDistance = Infinity;
  centers.forEach((center, i) => {
    const distance = center.reduce((sum, value, j) => sum + (values[j] - value) ** 2, 0);
    if (distance < bestDistance) { best = i; bestDistance = distance; }
  });
  return best;
}

export default function ClusteringInsights({ state, a, onComplete }) {
  const unsupervised = MODEL.unsupervised;
  if (!unsupervised) return null;
  const profile = unsupervised.measurement;
  const measurementValues = profile.features.map((key) => {
    if (key === "height") {
      const parsed = E.parseHeight(state.height, state.unit);
      return Number.isFinite(parsed) ? parsed : NaN;
    }
    const parsed = E.parseNum(state.values[key]);
    return Number.isFinite(parsed) ? E.toIn(parsed, state.unit) : NaN;
  });
  const hasProfile = measurementValues.every(Number.isFinite);
  const assigned = hasProfile
    ? nearestCluster(measurementValues.map((value, i) => (value - profile.scaler_mean[i]) / profile.scaler_scale[i]), profile.centers_scaled)
    : -1;
  const consumption = unsupervised.fabric_consumption;

  return (
    <section className="cluster-insights" aria-labelledby="cluster-insights-title">
      <div className="cluster-insights-head">
        <div>
          <span className="eyebrow">Unsupervised learning</span>
          <h2 id="cluster-insights-title">Patterns in measurements and fabric use</h2>
        </div>
        <span className="cluster-method">K-Means</span>
      </div>
      <div className="cluster-insights-grid">
        <article className="cluster-panel">
          <span className="cluster-panel-kicker">Measurement profile</span>
          {assigned >= 0 ? (
            <>
              <h3>{profile.clusters[assigned].label}</h3>
              <p>{profile.clusters[assigned].suggestion}</p>
              <small>Compared chest, waist, hips, shoulder and height with normalized {profile.source || "training profiles"}.</small>
            </>
          ) : (
            <>
              <h3>Add five measurements</h3>
              <p>Enter chest, waist, hips, shoulder and height to see the closest measurement profile. Use “Estimate from my height” on the measurement step to add height.</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onComplete}>Complete profile measurements</button>
              <small>This profile is a starting point for fit discussion, not a body-size standard.</small>
            </>
          )}
        </article>
        <article className="cluster-panel">
          <span className="cluster-panel-kicker">Fabric consumption groups</span>
          {a.kinds.length ? a.kinds.map((kind) => {
            const result = a.results[kind];
            if (!result) return null;
            const tierIndex = nearestCluster([result.estimate], consumption.centers_m.map((center) => [center]));
            return <div className="cluster-garment" key={kind}>
              <strong>{E.styleLabel(kind, state[kind].style)}</strong>
              <span>{consumption.tiers[tierIndex].label} <small>· {result.estimate.toFixed(2)} m estimated</small></span>
            </div>;
          }) : <p>Choose a garment to see its consumption group.</p>}
          <small>Consumption groups are learned from {consumption.source || "training orders"} and sorted by estimated meters.</small>
        </article>
      </div>
    </section>
  );
}
