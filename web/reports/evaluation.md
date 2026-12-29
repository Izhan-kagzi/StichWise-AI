# StitchWise fabric model: evaluation report

Model version 3.2.0, generated 2026-12-11 11:58 UTC.

## Read this first

**Status: Prototype: trained on simulated cutting data and provisional tailor charts, not yet verified on real tailoring records**

No verified real tailoring records were used for evaluation. Every number below comes from simulated cutting data made by `simulator.py`. They show how well the model learned the simulator and how it behaves on customers it has not seen. **They are not the accuracy on real garments, which is unknown until the model is scored on real records.**

Units: lengths in inches, consumption in meters. MAE in cm is the average gap between predicted and actual cloth length, for example predicting 2.90 m when 3.00 m was used is a 10 cm error.


## Upper-body garments (shirt, kurta, sherwani, blazer, indowestern, jodhpuri)

Selected model: **per style monotonic** (one shape-constrained boosted model per style, 250 trees of up to 16 leaves each).

Data: 28,103 simulated training orders, 6,083 validation, 5,969 held-out test, split by customer. Real records: 0 train, 0 validation, 0 test.

### Model comparison (3-fold group cross-validation on training data, test data untouched)

| model | CV MAE (cm) | CV MAPE | CV R2 | note |
|---|---|---|---|---|
| gradient boosting | 12.22 | 4.83% | 0.9522 | 300 depth-5 trees, learning rate 0.08, no shape rules; compared only (can break the shape rules) |
| per style monotonic | 12.80 | 5.01% | 0.9451 | one shape-constrained boosted model per style, 250 trees of up to 16 leaves each; **selected** |
| monotonic boosting | 13.53 | 5.30% | 0.9416 | 600 trees of up to 48 leaves, learning rate 0.08, shape rules built in; compared only (can break the shape rules) |
| neural network | 13.69 | 5.37% | 0.9378 | 64-32 hidden units (the previous version's model type); compared only (can break the shape rules) |
| random forest | 13.94 | 5.46% | 0.9324 | 100 trees, 256 leaves each; compared only (can break the shape rules) |
| extra trees | 15.04 | 5.87% | 0.9243 | 100 trees, 256 leaves each; compared only (can break the shape rules) |
| linear | 18.24 | 7.15% | 0.9034 | ridge regression on log features; baseline only |
| style mean | 49.89 | 19.66% | 0.2754 | average of the style, ignores all measurements; baseline only |

### Held-out test, simulated data

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| overall | 5,969 | 12.53 | 17.79 | 4.98% | 0.9471 | 27.01 |

Irreducible noise in the simulated labels is about 8.31 cm of average error, so the model cannot do much better than that on this data, and an error near this value does not mean the model is 'almost perfect' for real tailors, whose variation is larger.

Error by garment style

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| shirt | 982 | 8.35 | 11.01 | 4.41% | 0.9379 | 18.02 |
| kurta | 987 | 11.15 | 15.10 | 4.61% | 0.9142 | 23.33 |
| sherwani | 978 | 13.11 | 19.76 | 3.86% | 0.9221 | 27.36 |
| blazer | 968 | 12.46 | 16.80 | 5.98% | 0.9112 | 27.52 |
| indowestern | 1,020 | 13.95 | 20.18 | 5.05% | 0.9225 | 27.66 |
| jodhpuri | 1,034 | 15.91 | 21.43 | 5.95% | 0.9281 | 35.00 |

Error by fabric and cloth width

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| shirting | 2,526 | 12.24 | 18.21 | 4.54% | 0.9510 | 25.76 |
| suiting | 3,443 | 12.74 | 17.48 | 5.31% | 0.9416 | 27.58 |
| under 44 in | 1,053 | 17.48 | 26.72 | 4.92% | 0.9194 | 41.28 |
| 44 to 54 in | 1,424 | 11.34 | 15.13 | 4.24% | 0.9308 | 23.67 |
| 54 in and over | 3,492 | 11.51 | 15.24 | 5.30% | 0.9194 | 25.26 |

### Reference points on the same test data

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| style_mean | 5,969 | 48.30 | 64.25 | 19.42% | 0.3100 | 91.93 |
| linear | 5,969 | 17.81 | 23.38 | 7.14% | 0.9086 | 37.68 |
| area_rule (first version idea) | 3,000 | 30.36 | 37.69 | 11.30% | 0.7733 | 58.78 |

### Purchase allowance

Calibrated on 6,083 synthetic validation orders (split-conformal, per style). On the held-out test data the recommended purchase (before rounding up to 5 cm) covered 90.5% of jobs (target 90%), and 81.5% fell inside the 'likely range' (target 80%). This describes the simulated data only.

| style | likely low | likely high (allowance) |
|---|---|---|
| shirt | -6.9% | +7.3% |
| kurta | -6.9% | +8.3% |
| sherwani | -6.6% | +6.3% |
| blazer | -11.6% | +9.8% |
| indowestern | -9.1% | +7.7% |
| jodhpuri | -10.2% | +9.3% |

Width behaviour: in 0.00% of 2-inch width steps the model predicted more than 1% extra cloth for a wider cloth (it should not).

Shape rules (checked on held-out orders by changing one input at a time; a bigger body, longer garment, looser fit, full sleeve or bell cut must never need less cloth, and wider cloth must never need more):

| input | checks | wrong-way predictions |
|---|---|---|
| collar | 1,200 | 0 |
| neck | 1,200 | 0 |
| shoulder | 1,200 | 0 |
| bicep | 1,200 | 0 |
| arm | 1,200 | 0 |
| chest | 1,200 | 0 |
| stomach | 1,200 | 0 |
| waist | 1,200 | 0 |
| length | 1,200 | 0 |
| sleeve len | 1,200 | 0 |
| fabric width | 9,200 | 0 |
| fit | 800 | 0 |
| sleeve half | 22 | 0 |
| kurta length short | 15 | 0 |

### Agreement with the provisional tailor charts (held-out chart rows)

These rows come from the charts you supplied, which are not verified workshop measurements. The table shows how close each method is to chart values it did **not** see. It is **not** accuracy on real garments.

| style | held-out cells | model MAE (m) | chart interpolation MAE (m) | tailor baseline rule MAE (m) | method used |
|---|---|---|---|---|---|
| blazer | 20 | 0.081 | 0.025 | 0.477 | chart |
| indowestern | 15 | 0.155 | 0.220 | 0.694 | model |
| jodhpuri | 15 | 0.133 | 0.213 | n/a | model |
| shirt | 20 | 0.053 | 0.009 | 0.364 | chart |

### Real held-out test

None. No real test records were available.


## Lower-body garments (pant, pajama, aligarh, salwaar)

Selected model: **per style monotonic** (one shape-constrained boosted model per style, 250 trees of up to 16 leaves each).

Data: 27,720 simulated training orders, 6,006 validation, 5,946 held-out test, split by customer. Real records: 0 train, 0 validation, 0 test.

### Model comparison (3-fold group cross-validation on training data, test data untouched)

| model | CV MAE (cm) | CV MAPE | CV R2 | note |
|---|---|---|---|---|
| gradient boosting | 8.73 | 4.91% | 0.9398 | 300 depth-5 trees, learning rate 0.08, no shape rules; compared only (can break the shape rules) |
| random forest | 8.95 | 5.07% | 0.9297 | 100 trees, 256 leaves each; compared only (can break the shape rules) |
| per style monotonic | 9.29 | 5.26% | 0.9340 | one shape-constrained boosted model per style, 250 trees of up to 16 leaves each; **selected** |
| neural network | 9.39 | 5.26% | 0.9329 | 64-32 hidden units (the previous version's model type); compared only (can break the shape rules) |
| extra trees | 9.51 | 5.40% | 0.9270 | 100 trees, 256 leaves each; compared only (can break the shape rules) |
| monotonic boosting | 10.40 | 5.87% | 0.9271 | 600 trees of up to 48 leaves, learning rate 0.08, shape rules built in; compared only (can break the shape rules) |
| linear | 15.66 | 8.64% | 0.8564 | ridge regression on log features; baseline only |
| style mean | 40.06 | 23.09% | 0.2052 | average of the style, ignores all measurements; baseline only |

### Held-out test, simulated data

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| overall | 5,946 | 9.55 | 14.71 | 5.40% | 0.9328 | 21.70 |

Irreducible noise in the simulated labels is about 6.33 cm of average error, so the model cannot do much better than that on this data, and an error near this value does not mean the model is 'almost perfect' for real tailors, whose variation is larger.

Error by garment style

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| pant | 1,493 | 7.06 | 10.32 | 5.14% | 0.8758 | 15.92 |
| pajama | 1,461 | 11.53 | 16.54 | 6.52% | 0.8772 | 28.00 |
| aligarh | 1,503 | 9.50 | 16.79 | 4.88% | 0.9002 | 22.30 |
| salwaar | 1,489 | 10.14 | 14.31 | 5.08% | 0.9491 | 22.35 |

Error by fabric and cloth width

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| shirting | 3,649 | 10.22 | 15.64 | 5.27% | 0.9200 | 23.48 |
| suiting | 2,297 | 8.48 | 13.10 | 5.60% | 0.8954 | 19.70 |
| under 44 in | 1,275 | 11.89 | 17.75 | 4.77% | 0.8841 | 28.42 |
| 44 to 54 in | 1,892 | 10.57 | 15.73 | 5.72% | 0.8251 | 23.94 |
| 54 in and over | 2,779 | 7.77 | 12.25 | 5.46% | 0.7846 | 17.46 |

### Reference points on the same test data

| | rows | MAE (cm) | RMSE (cm) | MAPE | R2 | 90% of errors under (cm) |
|---|---|---|---|---|---|---|
| style_mean | 5,946 | 41.05 | 50.47 | 23.47% | 0.2092 | 69.86 |
| linear | 5,946 | 15.96 | 21.40 | 8.74% | 0.8579 | 36.05 |
| area_rule (first version idea) | 3,000 | 24.24 | 29.19 | 14.79% | 0.7356 | 46.60 |

### Purchase allowance

Calibrated on 6,006 synthetic validation orders (split-conformal, per style). On the held-out test data the recommended purchase (before rounding up to 5 cm) covered 89.9% of jobs (target 90%), and 79.7% fell inside the 'likely range' (target 80%). This describes the simulated data only.

| style | likely low | likely high (allowance) |
|---|---|---|
| pant | -8.3% | +8.1% |
| pajama | -8.6% | +10.0% |
| aligarh | -5.4% | +6.2% |
| salwaar | -7.4% | +8.5% |

Width behaviour: in 0.00% of 2-inch width steps the model predicted more than 1% extra cloth for a wider cloth (it should not).

Shape rules (checked on held-out orders by changing one input at a time; a bigger body, longer garment, looser fit, full sleeve or bell cut must never need less cloth, and wider cloth must never need more):

| input | checks | wrong-way predictions |
|---|---|---|
| waist | 1,200 | 0 |
| hips | 1,200 | 0 |
| thigh | 1,200 | 0 |
| knee | 1,200 | 0 |
| hem | 1,200 | 0 |
| length | 1,200 | 0 |
| jhola | 1,200 | 0 |
| fabric width | 9,200 | 0 |
| fit | 800 | 0 |
| cut bell | 16 | 0 |
| cut narrow | 38 | 0 |

### Agreement with the provisional tailor charts (held-out chart rows)

These rows come from the charts you supplied, which are not verified workshop measurements. The table shows how close each method is to chart values it did **not** see. It is **not** accuracy on real garments.

| style | held-out cells | model MAE (m) | chart interpolation MAE (m) | tailor baseline rule MAE (m) | method used |
|---|---|---|---|---|---|
| pant | 15 | 0.077 | 0.067 | 0.102 | chart |
| salwaar | 20 | 0.095 | 0.078 | n/a | chart |

### Real held-out test

None. No real test records were available.


## Remaining limitations

- The training data is simulated. Real accuracy is unknown until verified tailoring records are collected and scored.
- The simulator's overall scale for each garment is set from rough tailoring rules of thumb, not measured records.
- Design details such as pleats, pockets, waistband styles, lining, embroidery and pattern matching are not inputs.
- Cloth with a one-way nap, stripes or checks needs extra length that is only roughly covered by the suiting allowance.
- Cutting layouts depend on the cutter; two good tailors can differ by 10 cm or more on the same order.
- Sizes far outside the typical adult ranges in config/validation_ranges.json are accepted but the estimate is less reliable.
- Kurta and pajama are predicted separately and added; a combined layout on one cloth is not modelled.
