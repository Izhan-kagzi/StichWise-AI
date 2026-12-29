"""Tests for the tailor baselines, chart lookup, allowances and combined outfits."""
import json, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import charts as C, reference as R, inference as I, schema as S, numpy as np

MODEL = I.load_model(ROOT / "model.json")
BASE, ALLOW = R.load_config()
UP = dict(style="shirt", fabric="shirting", fit=1, fabric_width=44, length=29, sleeve_len=25, collar=15.5, neck=15,
          shoulder=17.5, bicep=13, arm=25, chest=40, stomach=38, waist=36)
LO = dict(style="pant", fabric="suiting", fit=1, fabric_width=58, length=40, waist=36, hips=40, thigh=24, knee=16, hem=16, jhola=12, cut="straight")


class Baselines(unittest.TestCase):
    def test_58_inch_values(self):
        for g, m in dict(pant=1.20, shirt=1.60, kurta=2.00, blazer=2.00, indowestern=2.00).items():
            self.assertAlmostEqual(R.baseline_estimate(g, 58), m)

    def test_no_baseline_for_jodhpuri_or_salwar(self):
        self.assertIsNone(R.baseline_estimate("jodhpuri", 58))
        self.assertIsNone(R.baseline_estimate("salwaar", 58))

    def test_rough_width_rule(self):
        self.assertAlmostEqual(R.baseline_estimate("pant", 44), 1.20 * 58 / 44)

    def test_config_not_changed_by_training_code(self):
        self.assertFalse(any(v["verified"] for v in BASE["garments"].values()))


class ChartLookup(unittest.TestCase):
    def test_every_chart_and_width(self):
        chart = C.compact()
        self.assertEqual(set(chart), {"shirt", "pant", "blazer", "salwaar", "indowestern", "jodhpuri"})
        for g, rows in chart.items():
            for r in rows:
                for w, v in r["v"].items():
                    res = C.lookup(g, r["size"], r["second"], int(w), chart)
                    self.assertAlmostEqual(res["value"], v, msg=f"{g} {r['id']} {w}")
                    self.assertEqual(res["method"], "exact chart row")

    def test_known_values(self):
        self.assertAlmostEqual(C.lookup("shirt", 40, None, 58)["value"], 1.60)
        self.assertAlmostEqual(C.lookup("pant", 36, 40, 44)["value"], 1.50)
        self.assertAlmostEqual(C.lookup("blazer", 40, 27, 36)["value"], 3.20)
        self.assertAlmostEqual(C.lookup("salwaar", 36, 38, 54)["value"], 1.55)

    def test_between_rows(self):
        v = C.lookup("shirt", 40.5, None, 58)
        self.assertAlmostEqual(v["value"], 1.625)
        self.assertEqual(v["method"], "interpolated between chart sizes")

    def test_outside_range_no_value(self):
        for args in (("shirt", 30, None, 44), ("shirt", 60, None, 44), ("pant", 50, 40, 44)):
            r = C.lookup(*args)
            self.assertIsNone(r["value"]); self.assertTrue(r["warnings"])

    def test_custom_width(self):
        mid = C.lookup("shirt", 40, None, 50)
        self.assertTrue(C.lookup("shirt", 40, None, 54)["value"] < mid["value"] < C.lookup("shirt", 40, None, 44)["value"])
        self.assertTrue(any("not a chart width" in w for w in mid["warnings"]))
        wide = C.lookup("shirt", 40, None, 60)
        self.assertAlmostEqual(wide["value"], 1.60 * 58 / 60)            # rough rule, applied once
        self.assertIsNone(C.lookup("shirt", 40, None, 30)["value"])

    def test_no_second_width_adjustment_for_chart_rows(self):
        # a chart row that already has the 54 in value must not be scaled again
        self.assertAlmostEqual(C.lookup("pant", 40, 40, 54)["value"], 1.40)

    def test_length_mismatch_warns(self):
        self.assertTrue(any("differs" in w for w in C.lookup("pant", 36, 46, 58)["warnings"]))

    def test_suspect_cells_not_used(self):
        row = [r for r in C.compact()["blazer"] if r["id"] == "blazer-45"][0]
        self.assertNotIn("44", row["v"])                                  # 3.95 m typo is excluded
        ids = [r["id"] for r in C.compact()["salwaar"]]
        self.assertNotIn("salwar-34-36-second", ids)

    def test_holdout_is_disjoint(self):
        for kind in ("upper", "lower"):
            tr, te = C.split_chart_ids(kind)
            self.assertFalse(set(tr) & set(te)); self.assertTrue(te)
            trd, ted = C.training_rows(kind, S, np.random.default_rng(0))
            self.assertFalse(set(trd["chart_id"]) & set(ted["chart_id"]))
            self.assertTrue((trd["source"] == "chart").all())


class Allowances(unittest.TestCase):
    def test_parts_add_up_and_round(self):
        r = R.recommend(MODEL, "lower", LO, ["checks", "turnup"])
        total = r["base_m"] + r["design_m"] + r["pattern_m"] + r["lining_m"] + r["contingency_m"]
        self.assertAlmostEqual(r["pattern_m"], 0.375); self.assertAlmostEqual(r["design_m"], 0.15)
        self.assertGreaterEqual(r["purchase_m"], total - 1e-9); self.assertLess(r["purchase_m"], total + 0.05 + 1e-9)

    def test_contingency_always_present_extras_only_when_chosen(self):
        r = R.recommend(MODEL, "upper", UP, [])
        self.assertEqual((r["design_m"], r["pattern_m"], r["lining_m"]), (0, 0, 0))
        self.assertAlmostEqual(r["contingency_m"], 0.15)

    def test_no_double_counting_rules(self):
        sal = dict(LO, style="salwaar", hem=18)
        with self.assertRaises(ValueError): R.recommend(MODEL, "lower", sal, ["patiala", "dhoti"])           # one design only
        with self.assertRaises(ValueError): R.recommend(MODEL, "lower", sal, ["patiala", "gathers"])         # overlapping pleats
        with self.assertRaises(ValueError): R.recommend(MODEL, "lower", dict(LO, cut="bell", hem=20), ["wide"])  # bell cut already known
        with self.assertRaises(ValueError): R.recommend(MODEL, "lower", LO, ["not-a-real-item"])
        R.recommend(MODEL, "lower", sal, ["patiala", "cuffs", "checks"])

    def test_unconfigured_garments_get_no_made_up_allowances(self):
        for g in ("kurta", "sherwani"):
            self.assertNotIn(g, ALLOW["garments"])

    def test_lining_only_where_configured(self):
        r = R.recommend(MODEL, "upper", dict(UP, style="jodhpuri", length=28, fabric="suiting", fabric_width=58), ["lining"])
        self.assertGreater(r["lining_m"], 0)


class Outfits(unittest.TestCase):
    def test_combined_is_sum_of_components(self):
        u = R.recommend(MODEL, "upper", UP, []); l = R.recommend(MODEL, "lower", LO, [])
        c = R.combine([u, l])
        self.assertAlmostEqual(c["estimate_m"], u["base_m"] + l["base_m"])
        self.assertAlmostEqual(c["purchase_m"], u["purchase_m"] + l["purchase_m"])

    def test_indo_western_not_charged_for_trousers(self):
        r = R.recommend(MODEL, "upper", dict(UP, style="indowestern", fabric="suiting", fabric_width=58, length=37), [])
        self.assertLess(r["base_m"], 3.0)           # a coat alone; trousers come from the pant


class ModelVsChart(unittest.TestCase):
    def test_model_close_to_chart_on_standard_rows(self):
        for st, kind, rec in (("shirt", "upper", UP), ("pant", "lower", LO)):
            res = R.base_estimate(MODEL, kind, rec)
            self.assertLess(abs(res["model_m"] - res["chart_m"]), 0.15, st)

    def test_chart_check_recorded(self):
        for kind in ("upper", "lower"):
            self.assertTrue(MODEL[kind]["chart_check"])
            for s, c in MODEL[kind]["chart_check"].items():
                self.assertIn(MODEL[kind]["primary"][s], ("model", "chart"))

    def test_status_never_claims_validation(self):
        self.assertFalse(MODEL["status"]["real_world_validated"])
        self.assertIn("not yet verified", MODEL["status"]["label"])


if __name__ == "__main__":
    unittest.main()
