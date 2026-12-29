<<<<<<< HEAD
# StitchWise AI: React frontend

Frontend only. There is no backend, API, database or login. The calculation runs in the browser using the
engine, trained model and reference data already in this project.

## What is where

```
web/
  index.html            page shell (fonts, theme script, viewport)
  vercel.json           SPA rewrite (used if Vercel's Root Directory is web/)
  src/
    main.jsx, App.jsx   entry and routes
    router.jsx          small History-API router (no dependency)
    pages/              Home, Calculator, OutfitGuide, OutfitDetail, MeasurementGuide, HowItWorks,
                        Methodology, FaqPage, About, Guides, Support, Legal, Saved, NotFound
    components/         Navbar, Footer, OutfitCard/Art, HeroArt, Tape, BodyDiagram, InfoTip, calc/*
    hooks/              useCalculator, useTheme, useToast, useLocalStore
    lib/
      engine.js         GENERATED from ../src/engine.js (the calculation functions, unchanged)
      calc.js           connects the engine to the model and reference data
      calcState.js      calculator state and actions (port of the previous app's behaviour)
      report.js, pdf.js one report object feeds the PDF, print, saved items and copy-to-clipboard
    data/               model.json and ref.json (GENERATED), outfits, measurement and FAQ content
    styles/             tokens (light and dark), base, layout, components, pages, calculator, print
```

After retraining the model or editing `config/` or `src/engine.js`, refresh the copies the app uses:

```
python tools/sync_web.py
```

`tests/test_web_sync.py` fails if they are out of date.

## Run it locally

Needs Node 20.19 or newer.

```
cd web
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in web/dist
npm run preview    # serve the build
```

## Deploy to Vercel

Option A (simplest): in the Vercel project settings set **Root Directory** to `web`. Vercel detects Vite,
runs `npm install` and `npm run build`, and serves `dist`. `web/vercel.json` adds the rewrite so links such as
`/calculator` work when opened directly or refreshed.

Option B: leave the Root Directory as the repository root. The `vercel.json` there builds `web/` and serves
`web/dist`.

## Saved data

Saved calculations, recent history, favourite outfits, preferred unit, theme and the calculator form are kept in
the browser's localStorage only. Nothing is sent anywhere, and nothing sensitive is stored.
=======
# StitchWise AI - fabric (meter) estimator  (model v3.2.0, unvalidated prototype)

Body measurements and style choices in, meters of cloth out, shown as three separate numbers:
**estimated consumption**, **allowance**, and **recommended purchase** (estimate + allowance, rounded up to 5 cm).
Upper and bottom wear are predicted separately; the total is their sum.

> **Status:** trained on *simulated* cutting data and on the shop's provisional charts (`docs/CHARTS.md`). No real tailoring
> records exist yet, so accuracy on real garments is unknown. Numbers in `reports/evaluation.md` describe the simulator and
> agreement with the charts, not real tailors.
> Add real records (below) to turn this into a validated model.

## What it covers
- Upper: shirt (half/full sleeve; proper or Chinese/stand-patti collar), kurta (short/normal; collar; round/normal daman), sherwani, blazer, Indo-western, Jodhpuri jacket
- Bottom: pant (straight stitch / bell bottom / narrow), pajama, Aligarh, salwaar
- Bottom-wear measurements: waist, hips, thigh, knee, hem opening, **jhola (crotch depth)**, length. Waist is entered once and shared with upper wear.
- Fabric: shirting (36/44/58 in) or suiting (54/58/60 in), other widths 24-70 in accepted. The model depends on cloth width.

## Files
| file | purpose |
|---|---|
| `schema.py` | single source of truth: garments, options, features, fabrics |
| `config/validation_ranges.json` | hard limits and typical ranges for every field (edit to change validation) |
| `charts.py`, `reference.py` | tailor chart lookup, baselines, extra-fabric allowances, purchase quantity |
| `data/charts/`, `config/baselines.json`, `config/allowances.json` | provisional charts, tailor baselines, allowance rules (editable) |
| `simulator.py` | synthetic data: lays pattern pieces on the cloth width (not a real tailor's data) |
| `data_tools.py` | CSV import + data-quality checks, customer-grouped splits |
| `train_model.py` | trains/compares models, writes `model.json` and `reports/` |
| `inference.py`, `predict.py` | Python prediction / command line |
| `src/engine.js`, `src/ui.js`, `src/template.html`, `build.py` | browser app -> `public/index.html` |
| `templates/*.csv` | blank CSV templates for real records |
| `tests/` | Python and JS tests |
| `docs/AUDIT.md`, `docs/DATA_DICTIONARY.md` | problems found in v2, and column definitions |

## Run
    pip install -r requirements.txt
    python build.py                  # builds public/index.html from the shipped model.json; open it in a browser
    python predict.py lower --style pant --cut bell --width 58 --waist 36 --hips 40 --thigh 24 \
        --knee 16 --hem 20 --jhola 11.5 --length 40 --fabric suiting

## Tests
    python -m unittest discover -s tests -v
    node tests/test_engine.js        # JS-vs-Python parity on every style/option, charts and allowances

## Retrain
    python train_model.py                                  # simulated data + provisional charts (about 5 min)
    python train_model.py --no-charts                      # simulated data only
    python train_model.py --real-upper upper.csv --real-lower lower.csv   # add verified real records
`model.json` is only replaced if the new model passes its checks (R2, MAPE, export parity, sane allowances);
a failed run leaves the working model untouched. Nothing retrains at startup. Then `python build.py`.

## What changed in v3.2 (model) and v4.1 (interface)
- **Simulator fix.** The per-width chart calibration was applied after the layout step and could make wider cloth need
  *more* fabric (for example a blazer at 60 in needed more than at 58 in). The simulator now uses the cutter's rule: wider
  cloth can always use the narrower layout, so it is the best of the layouts at this width and every narrower width on a 2 in grid.
- **Shape-constrained model.** One gradient-boosting model per garment style with monotonic constraints: a bigger
  measurement, longer garment, looser fit, full sleeve, normal-length kurta or bell cut never needs less cloth, and wider
  cloth never needs more. The per-style trees are merged into one ensemble (each tree gated on its style), so
  `src/engine.js` and `inference.py` run it unchanged. Unconstrained models are still trained and reported for comparison only.
- **New gate and tests.** Training fails if any held-out check moves the wrong way (`shape_check` in `train_model.py`);
  `tests/test_model.py::ShapeRuleTests` and the last test in `tests/test_engine.js` check the shipped model and final purchase.
- **Faster retraining.** Simulated data is cached in `.cache/` (key covers the simulator, schema, charts and config).
  `python train_model.py --generate-only` builds the cache on its own.
- **Interface.** New design system in `web/src/styles/tokens.css` and `refresh.css` (bottle green and marigold, Bricolage
  Grotesque and Figtree), a navbar that no longer overlaps the logo, and plainer copy on the home page.

## Real data
Fill `templates/upper_template.csv` / `lower_template.csv` (inches; `meters` = cloth actually used; keep kurta and
pajama as separate rows; give `customer_id` so a person is never in both train and test). Every skipped or suspicious row
is listed in the data-quality report with its row number and reason; nothing is deleted silently. Real records are
split by customer and a real-only test score is reported separately from simulated scores.

## Deploy
`public/index.html` is one self-contained static file (fonts load from Google Fonts if online). Host it on any static
site host. Rebuild after every retrain.

## Limitations
- Real-world accuracy unknown (simulated labels only; ~7 cm of label noise is built in).
- Pleats, pockets, waistband, lining, pattern matching, stripes and one-way cloth are not inputs.
- Allowances come from errors on simulated validation jobs; they are not a confidence level for real garments.
- Jhola is interpreted as crotch depth (rise).
- Chart values are provisional; model-vs-chart agreement is not accuracy. Indo-Western/Jodhpuri chart scope (jacket only vs jacket + trousers) is assumed to be jacket only.
- No form yet for recording completed jobs (issued / returned fabric); use the CSV import.

## Vercel / GitHub
The app is a single static page, `public/index.html` (committed, rebuilt by `python build.py`). It needs no server.
`vercel.json` sets Framework Preset "Other", no build command, output directory `public`, so Vercel does not look for a Python entrypoint.
In the Vercel project settings, if the old Python preset is still selected, set Framework Preset to **Other** and Output Directory to `public`.
After retraining: `python build.py`, commit `model.json` and `public/index.html`, push.

## React frontend (v4)

The interface is a React (Vite) app in `web/`, frontend only. It reuses the same calculation engine, trained
model and reference data. See `web/README.md` for the structure, how to run it (`cd web && npm install && npm run dev`),
and how to deploy it to Vercel. After retraining, run `python tools/sync_web.py` to refresh the data the app uses.
The earlier single-file page in `public/` is kept as a no-build fallback but is no longer what `vercel.json` deploys.
>>>>>>> b0e89e03e734851a1059cea255b58601ffe506af
