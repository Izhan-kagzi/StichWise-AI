# Unsupervised learning

StitchWise exports two K-Means summaries as `model.json`'s `unsupervised` section.
The clustering code lives in `clustering.py` and runs as part of `train_model.py`.

## Measurement profiles

K-Means uses chest, waist, hips, shoulder and height. `StandardScaler` normalizes
the five measurements before fitting four clusters. The exported model contains
only the scaler values, standardized centroids, cluster labels, aggregate counts,
centroid measurements and general fit notes. It does not contain customer rows.
The calculator assigns a complete measurement profile to its nearest centroid and
shows a neutral fit starting point. Users can continue without height; in that
case the profile card asks for all five values and does not make a partial match.

## Fabric consumption groups

K-Means groups training orders by measured fabric consumption in meters into low,
medium and high tiers. The model exports sorted centers and aggregate per-style
averages. The calculator places each selected style's current estimate in the
nearest tier. Training also writes `reports/measurement_clusters.png`,
`reports/consumption_clusters.png` and `reports/clustering.json`.

The shipped demo profiles are based on simulated body data and provisional
reference-chart consumption values. They are exploratory, not tailor-validated.
Retraining uses the training split and adds available verified customer/order
records; held-out evaluation rows are not used to fit the clusters.

## Dependencies

NumPy and pandas prepare the clustering tables, scikit-learn provides
`StandardScaler` and `KMeans`, and Matplotlib writes the diagnostic plots. Install
them with `pip install -r requirements.txt`.
