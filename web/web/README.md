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
