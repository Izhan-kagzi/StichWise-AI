# Audit of the previous version (v2)
Problems found and what v3 does about them.

| # | v2 problem | v3 change |
|---|---|---|
| 1 | Training data came from a formula (area / width x layout factor), which ignored how pieces really fit across the cloth. | `simulator.py` packs pattern pieces on the cloth width, so width and style options change the result realistically. Still simulated, and labelled so. |
| 2 | Safety margins were calibrated on the test set, so reported coverage was optimistic. | Allowances are calibrated on a separate validation split; test is untouched. |
| 3 | Only synthetic metrics, shown as if they described real use. | Reports and UI state "simulated, not verified on real records"; noise floor shown; no 99% claims. |
| 4 | No data checks and no way to add real records safely. | `data_tools.py` validates CSVs, reports every skipped row, never invents data. |
| 5 | The model file was overwritten even if training was worse. | Atomic write behind gates; failed training keeps the old model. |
| 6 | No style options (sleeve, collar, daman, pant cut), no jhola or sleeve length. | Added as features, UI choices and questions. |
| 7 | Customers could appear in both train and test. | Customer-grouped splits and GroupKFold CV. |
| 8 | The estimate and the buy quantity were blurred together. | Estimate, allowance and recommended purchase are separate. |
| 9 | Waist could be requested twice when both garments were chosen. | One shared waist value. |

## Added in v3.1
Charts, tailor baselines and design allowances are integrated (see `docs/CHARTS.md`). The model is also trained on the provisional chart rows, but only for agreement with the charts: nothing is claimed as real-world accuracy.
