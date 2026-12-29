"""Transcribes the six tailor charts supplied by the shop owner (images) into reference_charts.csv.

These are PROVISIONAL, generated reference charts. They are not measurements from a workshop.
Every row keeps its source and verification status. Rows that look like typing mistakes in the
chart are kept in the file but marked use_for_training=0 and explained in `notes`.
Run:  python data/charts/build_chart_csv.py
"""
import csv
from pathlib import Path

WIDTHS = [58, 56, 54, 44, 36]
SRC = "provisional chart (supplied as image, not verified in a workshop)"
STATUS = "unverified"

# (size, length_or_height_key, [58, 56, 54, 44, 36])
SHIRT = {36: (1.50, 1.60, 1.70, 2.00, 2.30), 37: (1.50, 1.60, 1.70, 2.00, 2.35), 38: (1.55, 1.65, 1.75, 2.10, 2.40),
         39: (1.55, 1.65, 1.75, 2.10, 2.45), 40: (1.60, 1.70, 1.80, 2.20, 2.50), 41: (1.65, 1.75, 1.85, 2.20, 2.55),
         42: (1.70, 1.80, 1.90, 2.30, 2.60), 43: (1.75, 1.85, 1.95, 2.30, 2.65), 44: (1.80, 1.90, 2.00, 2.40, 2.75),
         45: (1.90, 2.00, 2.10, 2.50, 2.85), 46: (2.00, 2.10, 2.20, 2.60, 2.95), 47: (2.10, 2.20, 2.30, 2.70, 3.05),
         48: (2.20, 2.30, 2.40, 2.80, 3.15), 49: (2.30, 2.40, 2.50, 2.90, 3.25), 50: (2.40, 2.50, 2.60, 3.00, 3.35),
         51: (2.50, 2.60, 2.70, 3.10, 3.45)}
PANT = [(28, 36, (1.10, 1.15, 1.20, 1.25, 1.50)), (30, 38, (1.10, 1.15, 1.20, 1.25, 1.50)),
        (32, 38, (1.15, 1.20, 1.25, 1.50, 1.75)), (32, 40, (1.15, 1.20, 1.25, 1.50, 1.75)),
        (34, 40, (1.20, 1.25, 1.30, 1.50, 1.75)), (36, 40, (1.20, 1.25, 1.30, 1.50, 1.75)),
        (38, 40, (1.25, 1.30, 1.35, 1.50, 1.75)), (38, 42, (1.25, 1.30, 1.35, 1.75, 2.00)),
        (40, 40, (1.30, 1.35, 1.40, 1.75, 2.00)), (40, 42, (1.30, 1.35, 1.40, 1.75, 2.00)),
        (42, 40, (1.35, 1.40, 1.45, 1.75, 2.00)), (42, 42, (1.35, 1.40, 1.45, 2.00, 2.25)),
        (44, 40, (1.40, 1.45, 1.50, 2.00, 2.25)), (44, 42, (1.40, 1.45, 1.50, 2.00, 2.25))]
PANT_DUP = (44, 40, (1.40, 1.45, 1.50, 2.00, 2.25))      # printed twice in the chart, identical
BLAZER = [(36, 26, (1.80, 1.90, 2.00, 2.20, 2.80)), (37, 26, (1.85, 1.95, 2.05, 2.25, 2.90)),
          (38, 26, (1.90, 2.00, 2.10, 2.35, 2.95)), (39, 27, (1.95, 2.05, 2.20, 2.45, 3.10)),
          (40, 27, (2.00, 2.10, 2.25, 2.50, 3.20)), (41, 27, (2.05, 2.15, 2.30, 2.60, 3.30)),
          (42, 28, (2.10, 2.25, 2.40, 2.70, 3.45)), (43, 28, (2.15, 2.30, 2.50, 2.80, 3.60)),
          (44, 28, (2.20, 2.35, 2.60, 2.90, 3.70)), (45, 29, (2.25, 2.40, 2.70, 3.95, 3.90)),
          (46, 29, (2.30, 2.50, 2.80, 3.15, 4.05)), (47, 29, (2.35, 2.55, 2.90, 3.30, 4.20)),
          (48, 30, (2.40, 2.65, 3.00, 3.40, 4.35)), (49, 30, (2.50, 2.75, 3.10, 3.55, 4.60)),
          (50, 30, (2.60, 2.85, 3.25, 3.75, 4.85)), (51, 31, (2.70, 2.95, 3.40, 3.90, 5.10))]
SALWAR = [(28, 36, (1.10, 1.15, 1.20, 1.45, 1.80)), (28, 38, (1.15, 1.20, 1.25, 1.50, 1.90)),
          (30, 36, (1.15, 1.20, 1.25, 1.50, 1.85)), (30, 38, (1.20, 1.25, 1.30, 1.55, 1.95)),
          (32, 36, (1.20, 1.25, 1.35, 1.65, 2.05)), (32, 38, (1.25, 1.30, 1.40, 1.70, 2.15)),
          (34, 36, (1.25, 1.30, 1.40, 1.70, 2.15)),
          (36, 36, (1.30, 1.35, 1.45, 1.85, 2.35)), (36, 38, (1.35, 1.40, 1.55, 1.95, 2.50)),
          (38, 36, (1.35, 1.40, 1.65, 2.00, 2.65)), (38, 38, (1.40, 1.50, 1.65, 2.15, 2.80)),
          (40, 36, (1.45, 1.55, 1.70, 2.20, 2.90)), (40, 38, (1.50, 1.60, 1.80, 2.40, 3.10)),
          (42, 36, (1.55, 1.65, 1.85, 2.50, 3.25)), (42, 38, (1.60, 1.75, 1.95, 2.70, 3.50)),
          (44, 36, (1.65, 1.75, 1.95, 2.75, 3.60)), (44, 38, (1.70, 1.85, 2.10, 2.95, 3.85))]
SALWAR_AMBIGUOUS = (34, 36, (1.35, 1.35, 1.45, 1.75, 2.20))   # second "34 / 36" row, same key, different numbers
INDO = [(36, 66, (1.90, 2.00, 2.15, 2.60, 3.20)), (36, 68, (2.00, 2.10, 2.30, 2.75, 3.40)),
        (38, 66, (1.95, 2.10, 2.25, 2.70, 3.30)), (38, 68, (2.05, 2.20, 2.40, 2.90, 3.60)),
        (40, 66, (2.10, 2.25, 2.50, 3.00, 3.75)), (40, 68, (2.20, 2.40, 2.70, 3.25, 4.00)),
        (42, 66, (2.25, 2.45, 2.75, 3.40, 4.25)), (42, 68, (2.40, 2.60, 2.95, 3.65, 4.50)),
        (44, 66, (2.50, 2.70, 3.05, 3.85, 4.75)), (44, 68, (2.65, 2.90, 3.30, 4.15, 5.10)),
        (46, 66, (2.80, 3.05, 3.50, 4.40, 5.40)), (46, 68, (2.95, 3.25, 3.75, 4.75, 5.90))]
JODH = [(36, 66, 26, (1.90, 2.00, 2.15, 2.60, 3.20)), (36, 68, 27, (2.00, 2.10, 2.30, 2.75, 3.40)),
        (38, 66, 26, (2.00, 2.15, 2.35, 2.85, 3.50)), (38, 68, 27, (2.10, 2.25, 2.50, 3.00, 3.75)),
        (40, 66, 27, (2.15, 2.35, 2.60, 3.15, 3.90)), (40, 68, 28, (2.30, 2.50, 2.80, 3.40, 4.20)),
        (42, 66, 28, (2.35, 2.60, 2.90, 3.60, 4.50)), (42, 68, 29, (2.50, 2.75, 3.15, 3.90, 4.80)),
        (44, 66, 29, (2.60, 2.90, 3.30, 4.15, 5.15)), (44, 68, 30, (2.75, 3.10, 3.50, 4.45, 5.50)),
        (46, 66, 30, (2.90, 3.25, 3.70, 4.70, 5.90)), (46, 68, 31, (3.05, 3.45, 3.95, 5.00, 6.30))]

COLS = ["chart_id", "garment", "size_measure", "size", "height", "length", "width_in", "meters",
        "source_type", "verification_status", "use_for_training", "notes"]
rows = []


def add(cid, garment, measure, size, height, length, vals, train=1, note="", widths_bad=()):
    for w, v in zip(WIDTHS, vals):
        t = 0 if (train == 0 or w in widths_bad) else 1
        n = note
        if w in widths_bad:
            n = "value looks like a typing mistake (neighbouring rows differ by about 0.1-0.2 m); kept but not used"
        rows.append([cid, garment, measure, size, height, length, w, f"{v:.2f}", SRC, STATUS, t, n])


SCOPE_NOTE = ("Chart title says coat/jacket + trouser, but the values (about 2 m at 58in) match a coat alone and the chart "
              "lists 'matching trousers' as an extra. Treated as jacket only, not confirmed. Trousers come from the pant chart.")
for s, v in SHIRT.items():
    add(f"shirt-{s}", "shirt", "chest", s, "", "", v, note="Chart has no shirt length; length is assumed from chest when training")
for i, (wst, ln, v) in enumerate(PANT):
    add(f"pant-{wst}-{ln}", "pant", "waist", wst, "", ln, v)
add("pant-44-40-repeat", "pant", "waist", 44, "", 40, PANT_DUP[2], train=0, note="Same row printed twice in the chart; kept once for training")
for s, ln, v in BLAZER:
    add(f"blazer-{s}", "blazer", "chest", s, "", ln, v, widths_bad=(44,) if s == 45 else ())
for wst, ln, v in SALWAR:
    add(f"salwar-{wst}-{ln}", "salwaar", "waist", wst, "", ln, v, note="Regular-fit salwar; design extras are separate")
add("salwar-34-36-second", "salwaar", "waist", 34, "", 36, SALWAR_AMBIGUOUS[2], train=0,
    note="Second '34 / 36' row with different numbers (probably 34 / 38). Ambiguous, not used")
for s, h, v in INDO:
    add(f"indo-{s}-{h}", "indowestern", "chest", s, h, "", v, note=SCOPE_NOTE)
for s, h, ln, v in JODH:
    add(f"jodh-{s}-{h}", "jodhpuri", "chest", s, h, ln, v, note=SCOPE_NOTE)

out = Path(__file__).parent / "reference_charts.csv"
with out.open("w", newline="") as f:
    w = csv.writer(f)
    w.writerow(COLS)
    w.writerows(rows)
print(f"wrote {out} ({len(rows)} cells)")
