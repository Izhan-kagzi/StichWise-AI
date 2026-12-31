#!/usr/bin/env python3
"""Bundle template + engine + UI + trained model into one self-contained page.
Usage: python build.py   ->  public/index.html"""
from pathlib import Path

root = Path(__file__).parent
t = (root / "src/template.html").read_text()
t = t.replace("/*@@ENGINE@@*/", (root / "src/engine.js").read_text())
t = t.replace("/*@@UI@@*/", (root / "src/ui.js").read_text())
t = t.replace("/*@@MODEL@@*/null", (root / "model.json").read_text())
import json, sys
sys.path.insert(0, str(root))
import reference
t = t.replace("/*@@REF@@*/null", json.dumps(reference.export_for_web(), separators=(",", ":")))
# The template is a fragment (kept as-is for artifact publishing: build/artifact.html).
(root / "build").mkdir(exist_ok=True)
(root / "build/artifact.html").write_text(t)
# The public page needs a full document skeleton so phones and tablets get a proper viewport.
head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<meta name="theme-color" content="#174B3C">\n'
        '<meta name="description" content="StitchWise AI estimates how many meters of cloth a garment needs.">\n'
        '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%23174B3C%27/%3E%3Cpath d=%27M7 22 L22 7 L26 11 L11 26 Z%27 fill=%27%23E6A83B%27/%3E%3C/svg%3E">\n')
out = root / "public/index.html"
cut = t.index('<div class="app">')
out.write_text(head + t[:cut] + "</head>\n<body>\n" + t[cut:] + "\n</body>\n</html>\n")
print(f"Wrote {out} ({out.stat().st_size / 1024:.0f} KB)")
