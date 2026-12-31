"""Single source of truth for garments, options, features and units.

Everything the model, the CSV importer, the tests and the web app need to agree
on lives here. `train_model.py` copies the relevant parts into `model.json`, and
the web app builds its form from that copy, so a feature can never be added in
one place and forgotten in another.

UNITS: every length is in INCHES, fabric consumption is in METERS.
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent
SCHEMA_VERSION = 4
IN_TO_M = 0.0254

FABRICS = {
    "shirting": {"label": "Shirting", "widths": [36, 44, 58], "dflt": 44,
                 "about": "Light cotton, linen and blends",
                 "width_note": "Usually 44″ wide, also 36″ and 58″."},
    "suiting": {"label": "Suiting", "widths": [54, 58, 60], "dflt": 58,
                "about": "Wool, blends and heavier cloth",
                "width_note": "Usually 58″ wide, from 54″ to 60″."},
}
FABRIC_ORDER = ["shirting", "suiting"]
FIT_NAMES = ["Slim", "Regular", "Relaxed"]

# Garment options. Feature name for a choice is  opt_<option>_<choice>  and is 1
# when that choice is selected, 0 otherwise (the first choice is the default).
OPTIONS = {
    "sleeve": {"label": "Sleeve", "default": "full",
               "choices": [["full", "Full sleeve"], ["half", "Half sleeve"]]},
    "collar_type": {"label": "Collar", "default": "proper",
               "choices": [["proper", "Proper collar"], ["chinese", "Chinese collar (stand patti)"]]},
    "kurta_length": {"label": "Kurta length", "default": "normal",
                     "choices": [["normal", "Normal kurta"], ["short", "Short kurta"]]},
    "daman": {"label": "Daman", "default": "normal",
              "choices": [["normal", "Normal daman"], ["round", "Round daman"]]},
    "cut": {"label": "Pant cut", "default": "straight",
            "choices": [["straight", "Straight stitch"], ["bell", "Bell bottom"], ["narrow", "Narrow"]]},
}

# length: allowed finished length range (in). ratio: typical length / height.
GARMENTS = {
    "upper": {
        "order": ["shirt", "kurta", "sherwani", "blazer", "shacket", "indowestern", "jodhpuri"],
        "styles": {
            "shirt": {"label": "Shirt", "sub": "Half or full sleeve", "noun": "shirt", "fabric": "shirting",
                      "len": [20, 42], "ratio": 0.43, "options": ["sleeve", "collar_type"]},
            "kurta": {"label": "Kurta", "sub": "Short or normal", "noun": "kurta", "fabric": "shirting",
                      "len": [26, 56], "ratio": 0.58, "options": ["kurta_length", "collar_type", "daman"]},
            "sherwani": {"label": "Sherwani", "sub": "Knee-length coat", "noun": "sherwani", "fabric": "suiting",
                         "len": [34, 60], "ratio": 0.68, "options": []},
            "blazer": {"label": "Blazer", "sub": "Tailored jacket", "noun": "blazer", "fabric": "suiting",
                       "len": [22, 38], "ratio": 0.42, "options": []},
            "shacket": {"label": "Shacket", "sub": "Shirt-jacket layer", "noun": "shacket", "fabric": "suiting",
                        "len": [22, 42], "ratio": 0.46, "options": []},
            "indowestern": {"label": "Indo-western", "sub": "Jacket with kurta cut", "noun": "indo-western",
                            "fabric": "suiting", "len": [26, 56], "ratio": 0.56, "options": []},
            "jodhpuri": {"label": "Jodhpuri", "sub": "Mandarin-collar jacket", "noun": "Jodhpuri jacket",
                         "fabric": "suiting", "len": [24, 40], "ratio": 0.42, "options": []},
        },
    },
    "lower": {
        "order": ["pant", "pajama", "aligarh", "salwaar"],
        "styles": {
            "pant": {"label": "Pant", "sub": "Straight, bell or narrow", "noun": "pant", "fabric": "suiting",
                     "len": [28, 50], "ratio": 0.585, "options": ["cut"]},
            "pajama": {"label": "Pajama", "sub": "Relaxed, drawstring", "noun": "pajama", "fabric": "shirting",
                       "len": [28, 50], "ratio": 0.585, "options": []},
            "aligarh": {"label": "Aligarh", "sub": "Fitted ankle, ruched", "noun": "Aligarh pajama",
                        "fabric": "shirting", "len": [28, 50], "ratio": 0.585, "options": []},
            "salwaar": {"label": "Salwaar", "sub": "Wide and pleated", "noun": "salwaar", "fabric": "shirting",
                        "len": [28, 50], "ratio": 0.58, "options": []},
        },
    },
}
# the kurta "short" choice changes the typical length
KURTA_SHORT_RATIO = 0.49
HALF_SLEEVE_DEFAULT = 10.0     # in, used when the person is not sure

MEASURE_FIELDS = {
    "upper": ["collar", "neck", "shoulder", "bicep", "arm", "chest", "stomach", "waist"],
    "lower": ["waist", "hips", "thigh", "knee", "hem", "jhola"],
}
# columns that feed the model, continuous (log-transformed) part first
CONT_FEATURES = {
    "upper": ["collar", "neck", "shoulder", "bicep", "arm", "chest", "stomach", "waist",
              "length", "sleeve_len", "fabric_width"],
    "lower": ["waist", "hips", "thigh", "knee", "hem", "length", "jhola", "fabric_width"],
}


def styles(kind):
    return GARMENTS[kind]["order"]


def option_features(kind):
    """Option feature names used by this kind, in a fixed order."""
    names = []
    for s in styles(kind):
        for opt in GARMENTS[kind]["styles"][s]["options"]:
            for ch, _ in OPTIONS[opt]["choices"][1:]:
                n = f"opt_{opt}_{ch}"
                if n not in names:
                    names.append(n)
    return names


def feature_names(kind):
    """(all feature names in model order, number of continuous features)."""
    cont = CONT_FEATURES[kind]
    return (cont + ["fit"] + ["style_" + s for s in styles(kind)]
            + option_features(kind) + ["suiting"]), len(cont)


def load_validation():
    return json.loads((ROOT / "config" / "validation_ranges.json").read_text())


def encode_row(kind, row):
    """Turn one record (dict with plain column names) into the model's feature
    vector. Used by training, CSV import, prediction and tests so that the
    encoding can only be defined once.

    row keys: the measurement columns, length, sleeve_len, fabric_width, fit (0-2),
              style, fabric ('shirting'|'suiting'), and the option columns
              sleeve, collar_type, kurta_length, daman, cut (blank when not relevant).
    """
    names, _ = feature_names(kind)
    style = row["style"]
    valid_opts = GARMENTS[kind]["styles"][style]["options"]
    vec = []
    for f in names:
        if f.startswith("style_"):
            vec.append(1.0 if style == f[6:] else 0.0)
        elif f == "suiting":
            vec.append(1.0 if str(row["fabric"]).lower() == "suiting" else 0.0)
        elif f.startswith("opt_"):
            opt = next(o for o in OPTIONS if f.startswith(f"opt_{o}_"))
            choice = f[len(f"opt_{opt}_"):]
            chosen = row.get(opt) or OPTIONS[opt]["default"]
            vec.append(1.0 if (opt in valid_opts and chosen == choice) else 0.0)
        elif f == "sleeve_len":
            half = style == "shirt" and (row.get("sleeve") == "half")
            vec.append(float(row["sleeve_len"]) if half else float(row["arm"]))
        else:
            vec.append(float(row[f]))
    return vec


def public_schema():
    """The part of the schema the web app needs, as plain JSON."""
    return {
        "schema_version": SCHEMA_VERSION,
        "fabrics": FABRICS, "fabric_order": FABRIC_ORDER, "fit_names": FIT_NAMES,
        "options": OPTIONS, "garments": GARMENTS,
        "kurta_short_ratio": KURTA_SHORT_RATIO, "half_sleeve_default": HALF_SLEEVE_DEFAULT,
        "measure_fields": MEASURE_FIELDS,
    }
