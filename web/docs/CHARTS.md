# Tailor charts, baselines and allowances

## What was supplied
Six chart images (shirt, pant, blazer, salwar, Indo-Western, Jodhpuri) and tailor baselines at 58 in width
(pant 1.20 m, full-sleeve shirt 1.60 m, kurta 2.00 m, blazer 2.00 m, Indo-Western 2.00 m).
The charts say themselves that they are approximate and must be validated against actual tailoring records.

## Where it lives
| file | content |
|---|---|
| `data/charts/reference_charts.csv` | every chart cell: garment, size, length/height, width, meters, source, verification status, notes, `use_for_training` |
| `data/charts/build_chart_csv.py` | the transcription (so a typo can be fixed and the CSV rebuilt) |
| `config/baselines.json` | tailor baselines at 58 in, with scope notes. Training never changes it |
| `config/allowances.json` | extra-fabric rules of thumb (design / pattern / lining) and the cutting contingency |
| `charts.py`, `reference.py` | lookup, interpolation and the estimate -> purchase pipeline (twin in `src/engine.js`) |

All chart rows are labelled `provisional chart (supplied as image, not verified in a workshop)`, status `unverified`.

## Problems found in the charts (kept in the file, not used, nothing silently fixed)
- Blazer chest 45, 44 in width: **3.95 m**, while the neighbours are 2.90 and 3.15 m. Looks like a typing mistake. Not used.
- Blazer chart has a stray extra value (5.10) in an empty last row. Ignored.
- Pant chart prints `44 / 40` twice with identical values. Kept once.
- Salwar chart prints `34 / 36` twice with different numbers (the second is probably 34 / 38). Second row not used.
- The shirt chart has no shirt length. When training, length is assumed from chest (29 in at chest 40, +0.35 in per chest inch).
- Indo-Western and Jodhpuri titles say "coat/jacket + trouser", but 58 in values (about 2 m) match a coat alone and both charts list "matching trousers" as an extra. They are **treated as jacket only**. This is an assumption: please confirm with the tailor. Trousers are calculated separately from the pant chart, so they are never added twice.

## How the charts are used
1. **Training.** Chart rows are turned into model training rows (clearly marked `source=chart`; the measurements the chart does not list are filled with typical body proportions for that chest/waist, 12 variants per row, weight 4). Every 4th chart row is held out. The layout simulator is also scaled so it follows the charts across cloth widths for a standard body.
2. **Checking.** On the held-out chart rows the model, chart interpolation, and the baseline rule (58 in value x 58 / width) are compared (`reports/evaluation.md`). That is agreement with a provisional chart, **not accuracy on real garments**. For each style, whichever of model / chart interpolation was closer is used as the base estimate; both numbers are always shown.
3. **Lookup.** Exact row -> that value. Between sizes -> linear interpolation. Between chart widths -> linear interpolation with a warning. Wider than 58 in -> value at 58 x 58 / width (labelled rough). Outside the chart's size range, or narrower than 36 in -> no chart value, warning, model estimate used. A length that differs from the chart row by more than 2 in -> warning (and the model is used). Chart rows are never width-adjusted a second time.
4. **Prediction hierarchy.** No verified real records exist, so nothing is "validated". The result always says: *Preliminary estimate: requires validation against actual tailoring records.*

## Purchase quantity
base estimate + design allowance + pattern-matching allowance + lining + cutting contingency, rounded up to 5 cm. Each part is shown. Allowances are the tailor's rules of thumb (unverified), editable in `config/allowances.json` (`rule`: `low`, `mid` or `high`). Items already known to the model (garment length, sleeve, pant cut, kurta length/daman/collar) are not offered again, and overlapping items (for example Patiala and extra gathers) cannot both be ticked, so nothing is counted twice. No numbers were invented for kurta, sherwani, pajama or Aligarh extras: only the contingency applies.

## What is not done yet
- A form to record completed jobs (issued, returned and net fabric) and an in-app way to verify them. Real records can still be added through the CSV import (`templates/`); extend the templates once the shop decides how leftovers are recorded.
- Salwar design variants (straight, loose, Patiala, dhoti, heavy pleats) are allowances on top of the regular chart, not separate model inputs.
- Real validation: see README.
