"""Cutting-layout simulator that produces the SYNTHETIC training data.

How a label is made
-------------------
1. A customer body is sampled (correlated measurements, so a tall person is
   not given a tiny chest by accident). A customer has several orders, which is
   why train / validation / test are split by customer later on.
2. For one order the garment is broken into flat pattern pieces (back, fronts,
   sleeves, collar, cuffs, facings, pockets, panels, gussets, ...). The size of
   each piece comes from the body measurements, the fit (ease), and the style
   options (half or full sleeve, Chinese or proper collar, short or normal
   kurta, round or normal daman, straight / bell / narrow pant, jhola).
3. The pieces are packed onto the cloth with a shelf-packing layout. Cloth is
   `fabric_width` wide, so a piece that fits two across a 58 inch cloth may
   need a whole extra row on 44 inch cloth. Fabric consumption is therefore
   NOT a simple area / width ratio, which is what the first version assumed.
4. A random layout inefficiency is added (a tailor never packs perfectly), a
   little more for structured garments and for suiting that needs matching.

This is a simulation of tailoring practice, not a record of real jobs. A model
trained on it learns this simulator. Real accuracy can only be measured with
verified tailoring records (see README, "Train on your own records").
"""
import numpy as np
import pandas as pd

import schema as S

EASE_BODY = np.array([4.0, 6.0, 9.0])
EASE_SLEEVE = np.array([2.0, 3.0, 4.5])
EASE_THIGH = np.array([2.0, 3.0, 5.0])
EASE_KNEE = np.array([1.5, 2.5, 4.0])
IN_TO_M = 0.0254
SELVEDGE = 1.0          # unusable cloth edge, total across the width (in)
END_ALLOWANCE = 2.0     # cloth lost at the ends of the cut (in)
SHAPE_NEST = 0.92       # shaped pieces interlock: share of bounding width they really take

STYLE_WASTE = {"shirt": 0.0, "kurta": 0.0, "sherwani": 0.04, "blazer": 0.035,
               "indowestern": 0.03, "jodhpuri": 0.035, "pant": 0.0, "pajama": 0.0, "aligarh": 0.01,
               "salwaar": 0.01}
SUITING_WASTE = 0.03
LEN_SD = {"shirt": 0.018, "kurta": 0.03, "sherwani": 0.03, "blazer": 0.016,
          "indowestern": 0.04, "jodhpuri": 0.02, "pant": 0.02, "pajama": 0.02, "aligarh": 0.02, "salwaar": 0.02}


# --------------------------------------------------------------------------
# Packing
# --------------------------------------------------------------------------
def interlock_width(profile):
    """Width needed by two mirror pieces laid head to tail.
    profile: list of (position 0..1 along the length, width)."""
    ys = np.linspace(0.0, 1.0, 21)
    w = np.interp(ys, [p[0] for p in profile], [p[1] for p in profile])
    return float(np.max(w + w[::-1]))


def pair(profile, height, n=2):
    """A group of n identical mirrored pieces. The packer tries them laid
    head to tail (interlocked) and separately, and keeps the shorter layout."""
    return [("pair", profile, height, n)]


def _expand(pieces, interlock):
    """Resolve pair groups into plain (w, h, count, rot) pieces."""
    out, k = [], 0
    for item in pieces:
        if item[0] == "pair":
            _, profile, height, n = item
            single = max(p[1] for p in profile)
            if interlock[k]:
                out += [(interlock_width(profile), height, 1, False)] * (n // 2)
                if n % 2:
                    out.append((single, height, 1, False))
            else:
                out.append((single, height, n, False))
            k += 1
        else:
            out.append(item)
    return out


def shelf_length(pieces, fabric_width):
    """Length of cloth (in) for the best layout found.

    Tries pieces interlocked or separate, two packing orders, and the layout
    for a cloth 1 in narrower. fabric_meters also tries every narrower width
    on a 2 in grid, which is what keeps the result from growing with width."""
    groups = sum(1 for p in pieces if p[0] == "pair")
    best = None
    for mask in range(2 ** groups):
        flags = [bool(mask >> i & 1) for i in range(groups)]
        flat = _expand(pieces, flags)
        for w in (fabric_width, fabric_width - 1.0):     # narrower layouts on a 2 in grid: see fabric_meters
            for order in ("height", "area"):
                v = _pack(flat, w, order)
                if best is None or v < best:
                    best = v
    return best


def _pack(pieces, fabric_width, order="height"):
    """Best-fit shelf layout. pieces: (width, height, count, rotatable); the
    height runs along the cloth. Shaped body pieces (not rotatable) have curved
    edges (armholes, necklines, hems) that nest into their neighbours, so they
    occupy SHAPE_NEST of their bounding width."""
    usable = fabric_width - SELVEDGE
    items = []
    for w, h, n, rot in pieces:
        if not rot:
            w = w * SHAPE_NEST
        for _ in range(int(n)):
            if w <= usable:
                items.append((w, h, rot))
            elif rot and h <= usable:
                items.append((h, w, False))
            else:   # too wide for the cloth: cut in two and seam
                items.extend([(w / 2 + 1.0, h, rot)] * 2)
    items.sort(key=(lambda t: -t[1]) if order == "height" else (lambda t: -t[0] * t[1]))
    shelves = []    # [remaining width, shelf height]
    for w, h, rot in items:
        orients = [(w, h)] + ([(h, w)] if rot and w != h else [])
        best, best_slack = None, None
        for si, (rem, sh) in enumerate(shelves):
            for pw, ph in orients:
                if (ph <= sh + 1e-9 or order == "area") and pw <= rem + 1e-9:
                    slack = rem - pw
                    if best is None or slack < best_slack:
                        best, best_slack = (si, pw), slack
        if best is not None:
            shelves[best[0]][0] -= best[1]
            for pw, ph in orients:
                if pw == best[1] and ph > shelves[best[0]][1]:
                    shelves[best[0]][1] = ph
        else:
            fitting = [o for o in orients if o[0] <= usable]
            pw, ph = min(fitting, key=lambda o: o[1]) if fitting else orients[0]
            shelves.append([usable - pw, ph])
    return sum(s[1] for s in shelves)


def pieces_area(pieces):
    flat = _expand(pieces, [False] * sum(1 for p in pieces if p[0] == "pair"))
    return sum(w * h * n for w, h, n, _ in flat)


# --------------------------------------------------------------------------
# Pattern pieces (inches). p holds scalars for ONE order.
# --------------------------------------------------------------------------
def wrist_of(bicep):
    return 0.62 * bicep + 1.4


def upper_pieces(style, p):
    f = int(p["fit"])
    L = p["length"]
    circ = max(p["chest"], p["stomach"]) + EASE_BODY[f]
    bicep_w = p["bicep"] + EASE_SLEEVE[f]
    wrist = wrist_of(p["bicep"])
    collar = p["collar"]
    half = p.get("sleeve") == "half"
    chinese = p.get("collar_type") == "chinese"
    pcs = []

    if style == "shirt":
        pcs += [(circ / 2 + 3.0, L + 2.5, 1, False)]                      # back
        pcs += [(circ / 4 + 4.0, L + 2.5, 2, False)]                      # fronts + placket
        pcs += [(p["shoulder"] + 6.0, 6.0, 2, True)]                      # double yoke
        if half:
            s_len = p["sleeve_len"] + 1.5
            pcs += pair([(0, bicep_w + 1.5), (1, bicep_w * 0.92 + 1.5)], s_len)
        else:
            s_len = p["arm"] + 2.5
            pcs += pair([(0, bicep_w + 1.5), (1, wrist + 2.5)], s_len)
            pcs += [(wrist + 2.5, 4.5, 4, True)]                          # cuffs
        if chinese:
            pcs += [(collar + 1.5, 3.2, 2, True)]
        else:
            pcs += [(collar + 1.5, 3.2, 2, True), (collar + 2.0, 2.2, 2, True)]
        pcs += [(3.0, L * 0.6 + 2.0, 1, True), (6.5, 7.0, 1, True)]       # placket strip, pocket

    elif style == "kurta":
        short = p.get("kurta_length") == "short"
        round_daman = p.get("daman") == "round"
        flare = 2.0 if short else 4.0
        piece_len = L + 3.0 + (1.0 if round_daman else 0.0)
        body_w = circ / 2 + 3.0 + flare
        pcs += [(body_w, piece_len, 2, False)]                            # front, back
        pcs += [(3.0, 14.0, 2, True)]                                     # front patti
        if round_daman:
            pcs += [(2.5, circ / 2 + 6.0, 2, True)]                       # curved hem facing
        else:
            pcs += [(2.5, 7.0, 4, True)]                                  # slit facings
        pcs += pair([(0, bicep_w + 2.0), (1, wrist + 4.0)], p["arm"] + 3.0)
        pcs += [(collar + 2.0, 3.2, 2, True)] if chinese else \
               [(collar + 1.5, 3.4, 2, True), (collar + 2.0, 2.4, 2, True)]
        pcs += [(7.5, 8.5, 2, True), (5.0, 5.0, 2, True)]                 # pocket bags, gussets

    elif style == "sherwani":
        circ += 1.0
        pcs += [(circ / 2 + 9.0, L + 3.0, 1, False)]                      # back
        pcs += [(circ / 4 + 7.5, L + 3.0, 2, False)]                      # fronts, overlap + flare
        pcs += [(4.5, L * 0.65, 2, False), (4.0, L + 2.0, 2, False)]      # side panels, facings
        pcs += pair([(0, bicep_w + 2.0), (1, wrist + 3.5)], p["arm"] + 3.5)
        pcs += [(collar + 2.0, 3.4, 2, True), (wrist + 4.0, 4.5, 2, True), (7.5, 8.5, 2, True)]

    elif style == "blazer":
        circ += 1.0
        pcs += [(circ / 4 + 4.0, L + 2.0, 2, False)]                      # fronts + lapel
        pcs += [(6.5, L + 2.0, 2, False)]                                 # side bodies
        pcs += [(circ / 4 + 2.0, L + 2.0, 2, False)]                      # back halves
        pcs += [(bicep_w / 2 + 3.5, p["arm"] + 3.0, 2, False)]            # top sleeves
        pcs += [(bicep_w / 2 + 1.0, p["arm"] + 3.0, 2, False)]            # under sleeves
        pcs += [(collar + 4.0, 5.0, 1, True), ((collar + 4.0) / 2 + 1.0, 5.0, 2, True)]
        pcs += [(5.0, L + 1.0, 2, False), (7.0, 2.8, 2, True), (6.5, 1.8, 2, True), (4.5, 1.8, 1, True)]

    elif style == "jodhpuri":
        circ += 1.0
        pcs += [(circ / 4 + 3.5, L + 2.0, 2, False)]                      # fronts, straight edge
        pcs += [(6.0, L + 2.0, 2, False)]                                 # side bodies
        pcs += [(circ / 4 + 2.0, L + 2.0, 2, False)]                      # back halves
        pcs += [(bicep_w / 2 + 3.5, p["arm"] + 3.0, 2, False)]            # top sleeves
        pcs += [(bicep_w / 2 + 1.0, p["arm"] + 3.0, 2, False)]            # under sleeves
        pcs += [(collar + 3.0, 3.2, 2, True), (4.5, L + 1.0, 2, False)]   # mandarin collar band, facings
        pcs += [(6.5, 1.8, 2, True), (5.0, 5.0, 2, True)]                 # pocket welts, bags

    elif style == "indowestern":
        pcs += [(circ / 2 + 7.0, L + 3.0, 1, False)]                      # back
        pcs += [(circ / 4 + 9.5, L + 3.0, 2, False)]                      # asymmetric fronts
        pcs += [(11.0, L * 0.8, 1, False), (3.5, L + 2.0, 2, False)]      # drape, facings
        pcs += pair([(0, bicep_w + 2.0), (1, wrist + 3.5)], p["arm"] + 3.0)
        pcs += [(collar + 2.0, 3.4, 2, True), (7.5, 8.5, 2, True)]
    else:
        raise ValueError(style)
    return pcs


def lower_pieces(style, p):
    f = int(p["fit"])
    L = p["length"]
    rise = p["jhola"]
    cut = p.get("cut") or "straight"
    seat_ease, thigh_ease, knee_ease, hem_extra = EASE_BODY[f] - 1.0, EASE_THIGH[f], EASE_KNEE[f], 1.0
    height_extra = 2.75
    if style == "pant":
        if cut == "narrow":
            thigh_ease -= 1.0
            knee_ease -= 1.0
        elif cut == "bell":
            knee_ease -= 1.0
    elif style == "pajama":
        seat_ease, thigh_ease, knee_ease, hem_extra, height_extra = EASE_BODY[f] + 4, EASE_THIGH[f] + 3, EASE_KNEE[f] + 3, 2.0, 3.0
    elif style == "aligarh":
        seat_ease, thigh_ease, knee_ease, hem_extra = EASE_BODY[f] + 6, EASE_THIGH[f] + 4, EASE_KNEE[f] + 1, 2.5
        L = L * 1.28
        height_extra = 3.0
    elif style == "salwaar":
        seat_ease, thigh_ease, knee_ease, hem_extra = EASE_BODY[f] + 10, EASE_THIGH[f] + 6, EASE_KNEE[f] + 6, 2.0
        height_extra = 4.0
    seat_c = p["hips"] + seat_ease
    thigh_c = p["thigh"] + thigh_ease
    knee_w = (p["knee"] + knee_ease) / 2 + 1.5
    hem_w = (p["hem"] + hem_extra) / 2 + 1.5
    ce_f, ce_b = 0.15 * rise + 0.5, 0.25 * rise + 0.5                    # crotch extensions
    top_f = max(thigh_c / 2 + 1.5, seat_c / 4 + ce_f + 1.5)
    top_b = max(thigh_c / 2 + 1.5, seat_c / 4 + ce_b + 2.5)
    height = L + height_extra
    pcs = []
    for top in (top_f, top_b):                                            # front pair, back pair
        pcs += pair([(0, top), (0.45, knee_w), (1, hem_w)], height)
    waist = p["waist"]
    if style == "pant":
        pcs += [(waist + 4.0, 2.5, 2, True), (7.0, 9.0, 2, True), (2.5, 9.0, 2, True), (1.5, 14.0, 1, True)]
    else:
        pcs += [(waist + 6.0, 6.0, 1, True)]                              # casing / band
        if style == "pajama":
            pcs += [(rise * 0.9, rise * 0.9, 2, True)]                    # crotch gussets
        elif style == "aligarh":
            pcs += [(18.0, 8.0, 2, True)]
        elif style == "salwaar":
            pcs += [(12.0, 30.0, 2, True)]
    return pcs


def pieces_for(kind, style, p):
    return upper_pieces(style, p) if kind == "upper" else lower_pieces(style, p)


# Rough tailoring rules of thumb for a standard body (chest 40 in, regular fit,
# normal options): (meters, cloth width in, fabric). They are approximate figures
# commonly quoted by tailors, NOT verified records. They only set the overall
# scale of each garment so that the simulator gives believable meters; how the
# amount changes with measurements, options and cloth width comes from the
# layout geometry above.
REFERENCE = {
    # Anchored on the tailor's charts/baselines at a standard body (chest 40, waist 36), see config/baselines.json
    "shirt": ("upper", 2.20, 44, "shirting"), "kurta": ("upper", 2.00, 58, "shirting"),
    "sherwani": ("upper", 2.80, 58, "suiting"), "blazer": ("upper", 2.10, 58, "suiting"),
    "indowestern": ("upper", 2.15, 58, "suiting"), "jodhpuri": ("upper", 2.30, 58, "suiting"),
    "pant": ("lower", 1.20, 58, "suiting"),
    "pajama": ("lower", 1.90, 44, "shirting"), "aligarh": ("lower", 2.40, 44, "shirting"),
    "salwaar": ("lower", 2.05, 44, "shirting"),
}
_STD_BODY = dict(collar=15.5, neck=15, shoulder=17.5, bicep=13, arm=25, chest=40, stomach=38,
                 waist=36, hips=40, thigh=24, knee=16, jhola=12, fit=1)
_STD_ORDER = {
    "shirt": dict(length=29, sleeve="full", collar_type="proper", sleeve_len=25),
    "kurta": dict(length=40, kurta_length="normal", collar_type="proper", daman="normal", sleeve_len=25),
    "sherwani": dict(length=45, sleeve_len=25), "blazer": dict(length=27, sleeve_len=25),
    "indowestern": dict(length=37, sleeve_len=25), "jodhpuri": dict(length=28, sleeve_len=25),
    "pant": dict(length=40, hem=16, cut="straight"), "pajama": dict(length=40, hem=17),
    "aligarh": dict(length=40, hem=10), "salwaar": dict(length=38, hem=18),
}
CAL = {}


def _draw_noise(rng, noise):
    """Per-order tailor variation, drawn once so every width compared for one order uses the same tailor."""
    if not noise:
        return 1.0, 0.06, 1.0
    # Every tailor draws slightly different patterns (seam allowances, ease).
    # Scaling the usable cloth width by a few percent per order models that,
    # so layout steps do not all land on exactly the same cloth width.
    jitter = float(np.clip(rng.normal(1.0, 0.03), 0.92, 1.08))
    waste = rng.uniform(0.03, 0.09)
    return jitter, waste, float(np.exp(rng.normal(0, 0.03)))


def _raw_meters(kind, style, p, fabric_width, suiting, rng, noise, drawn=None):
    jitter, waste, scale = drawn if drawn is not None else _draw_noise(rng, noise)
    fabric_width = (fabric_width - SELVEDGE) / jitter + SELVEDGE
    base = shelf_length(pieces_for(kind, style, p), fabric_width) + END_ALLOWANCE
    waste = (waste + STYLE_WASTE[style] + SUITING_WASTE * suiting) * scale
    return base * (1 + waste) * IN_TO_M


CAL_W = {}      # style -> (widths, factors): width-dependent calibration for styles that have a tailor chart
_STD_SECOND = {"pant": 40, "blazer": 27, "salwaar": 38, "indowestern": 67.5, "jodhpuri": 28, "shirt": None}


def calibrate():
    for style, (kind, ref_m, ref_w, fab) in REFERENCE.items():
        p = dict(_STD_BODY)
        p.update(_STD_ORDER[style])
        raw = _raw_meters(kind, style, p, ref_w, 1.0 if fab == "suiting" else 0.0, None, False)
        CAL[style] = ref_m / raw
    # Styles with a chart: scale the layout simulation so that, for the standard body, it follows the
    # chart across cloth widths (the chart is provisional, so this is a calibration, not verification).
    import charts as C
    chart = C.compact()
    for style, second in _STD_SECOND.items():
        kind = C.KIND[style]
        size = _STD_BODY["chest" if C.AXES[style][0] == "chest" else "waist"]
        p = dict(_STD_BODY)
        p.update(_STD_ORDER[style])
        ws, fs = [], []
        for w in C.WIDTHS:
            target = C.lookup(style, size, second, w, chart)["value"]
            raw = _raw_meters(kind, style, p, w, 1.0 if w >= 54 else 0.0, None, False)
            ws.append(w); fs.append(target / raw)
        # wider than the chart: follow the tailor's rough rule (58 in value * 58 / width)
        top = C.lookup(style, size, second, 58, chart)["value"]
        for w in (60, 62, 64, 66, 70):
            raw = _raw_meters(kind, style, p, w, 1.0, None, False)
            ws.append(w); fs.append(top * 58.0 / w / raw)
        CAL_W[style] = (ws, fs)


def _cal(style, width):
    if style in CAL_W:
        ws, fs = CAL_W[style]
        return float(np.interp(width, ws, fs))
    return CAL[style]


NARROWER_STEP = 2.0     # in: narrower layouts are tried on a fixed grid (30, 32, 34, ... in)
NARROWEST = 30.0


def fabric_meters(kind, style, p, fabric_width, suiting, rng=None, noise=True):
    """Fabric length in meters for one order (calibrated, see REFERENCE).

    A cutter given wider cloth can always lay the pieces out as if it were narrower and leave the
    rest unused, so the answer is the best of the layouts at this width and at every narrower width
    on a fixed grid. That keeps the result from growing when the cloth gets wider, which the
    per-width calibration on its own does not guarantee."""
    if not CAL:
        calibrate()
    drawn = _draw_noise(rng, noise)
    best = _raw_meters(kind, style, p, fabric_width, suiting, rng, noise, drawn) * _cal(style, fabric_width)
    w = NARROWEST
    while w < fabric_width - 1e-9:
        best = min(best, _raw_meters(kind, style, p, w, suiting, rng, noise, drawn) * _cal(style, w))
        w += NARROWER_STEP
    return best


def area_rule_meters(kind, style, p, fabric_width, suiting):
    """The first version's idea: total pattern area / cloth width plus waste,
    with no layout. Kept only as a reference to show how much layout matters."""
    if not CAL:
        calibrate()
    area = pieces_area(pieces_for(kind, style, p))
    waste = 0.06 + STYLE_WASTE[style] + SUITING_WASTE * suiting
    return (area / (fabric_width - SELVEDGE) + END_ALLOWANCE) * (1 + waste) * IN_TO_M * CAL[style]


# --------------------------------------------------------------------------
# Synthetic dataset with customers
# --------------------------------------------------------------------------
def sample_bodies(n, rng):
    ht = np.clip(rng.normal(67.5, 3.3, n), 57, 80)
    chest = np.clip(rng.normal(39.5, 4.3, n) + (ht - 67.5) * 0.35, 30, 58)
    stomach = np.clip(chest + rng.normal(-2.5, 2.8, n), chest - 9, chest + 9)
    waist = np.clip(stomach - rng.uniform(0, 3, n), 24, 56)
    neck = np.clip(0.375 * chest + rng.normal(0, 0.6, n), 12, 21)
    collar = np.clip(neck + rng.normal(0.75, 0.3, n), 12.5, 22)
    shoulder = np.clip(0.44 * chest + rng.normal(0, 0.7, n), 14, 24)
    bicep = np.clip(0.335 * chest + rng.normal(0, 0.8, n), 8.5, 20)
    arm = np.clip(0.365 * ht + rng.normal(0, 0.7, n), 19, 31)
    hips = np.clip(waist + 6 + rng.normal(0, 2.5, n), waist + 1, 62)
    thigh = np.clip(0.6 * hips + rng.normal(0, 1.0, n), 15, 36)
    knee = np.clip(0.4 * hips + rng.normal(0, 0.8, n), 11, 24)
    jhola = np.clip(0.165 * ht + 0.04 * (hips - 40) + rng.normal(0, 0.7, n), 8, 17)
    return {"height": ht, "chest": chest, "stomach": stomach, "waist": waist, "neck": neck,
            "collar": collar, "shoulder": shoulder, "bicep": bicep, "arm": arm,
            "hips": hips, "thigh": thigh, "knee": knee, "jhola": jhola}


def _order(kind, body, rng):
    """One random order for a customer body (dict of scalars)."""
    styles = S.styles(kind)
    style = styles[rng.integers(len(styles))]
    info = S.GARMENTS[kind]["styles"][style]
    rec = info["fabric"]
    fabric = rec if rng.random() < 0.72 else ("suiting" if rec == "shirting" else "shirting")
    if rng.random() < 0.25:
        width = float(rng.uniform(30, 66))
    else:
        ws = S.FABRICS[fabric]["widths"]
        width = float(rng.choice(ws, p=[0.25, 0.55, 0.20] if fabric == "shirting" else [0.2, 0.6, 0.2]))
    row = dict(body)
    row.update({"style": style, "fabric": fabric, "fit": int(rng.integers(3)), "fabric_width": width,
                "sleeve": "", "collar_type": "", "kurta_length": "", "daman": "", "cut": ""})
    ratio = info["ratio"]
    opts = info["options"]
    if "sleeve" in opts:
        row["sleeve"] = "half" if rng.random() < 0.45 else "full"
    if "collar_type" in opts:
        row["collar_type"] = "chinese" if rng.random() < 0.4 else "proper"
    if "kurta_length" in opts:
        row["kurta_length"] = "short" if rng.random() < 0.35 else "normal"
        if row["kurta_length"] == "short":
            ratio = S.KURTA_SHORT_RATIO
    if "daman" in opts:
        row["daman"] = "round" if rng.random() < 0.35 else "normal"
    if "cut" in opts:
        row["cut"] = ["straight", "bell", "narrow"][rng.choice(3, p=[0.55, 0.2, 0.25])]
    lo, hi = info["len"]
    row["length"] = float(np.clip(ratio * body["height"] + rng.normal(0, 1) * LEN_SD[style] * body["height"], lo, hi))
    row["sleeve_len"] = float(rng.uniform(8, 12.5)) if row["sleeve"] == "half" else float(body["arm"])
    if kind == "lower":
        k = body["knee"]
        if style == "pant":
            mult = {"straight": 1.0, "narrow": 0.78, "bell": 1.30}[row["cut"]]
            hem = k * mult * (1 + rng.normal(0, 0.05))
        elif style == "pajama":
            hem = k + rng.uniform(0.5, 3.0)
        elif style == "aligarh":
            hem = rng.uniform(8.5, 11.5)
        else:
            hem = k + rng.uniform(0.0, 6.0)
        row["hem"] = float(np.clip(hem, 8, 30))
    return row


def generate(kind, n_customers, rng, orders_per_customer=(1, 4), start_id=0):
    """Synthetic orders for n_customers customers. Returns a DataFrame."""
    bodies = sample_bodies(n_customers, rng)
    rows = []
    oid = start_id * 10
    for c in range(n_customers):
        body = {k: float(v[c]) for k, v in bodies.items()}
        for _ in range(int(rng.integers(orders_per_customer[0], orders_per_customer[1] + 1))):
            row = _order(kind, body, rng)
            suiting = 1.0 if row["fabric"] == "suiting" else 0.0
            row["meters"] = fabric_meters(kind, row["style"], row, row["fabric_width"], suiting, rng)
            row["customer_id"] = f"S{start_id + c:06d}"
            row["order_id"] = f"SO{oid:08d}"
            oid += 1
            rows.append(row)
    df = pd.DataFrame(rows)
    df["source"] = "synthetic"
    return df
