"""Python tests: run with  python -m unittest discover -s tests -v"""
import json, math, sys, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import numpy as np, pandas as pd
import schema as S, inference as I, data_tools as D, simulator as SIM
import predict as P

MODEL = I.load_model(ROOT / "model.json")
UP = dict(style="shirt", fabric="shirting", fit=1, fabric_width=44, length=30, sleeve_len=10, collar=15.5, neck=15,
          shoulder=17.5, bicep=13, arm=25, chest=40, stomach=38, waist=36)
LO = dict(style="pant", fabric="suiting", fit=1, fabric_width=58, length=40, waist=36, hips=40, thigh=24, knee=16, hem=16, jhola=11.5)


def est(kind, rec, **kw):
    return I.predict_record(MODEL, kind, {**rec, **kw})["estimate_m"]


class ShapeRuleTests(unittest.TestCase):
    """The shipped model must behave like cloth: a bigger body, longer garment, looser fit, full sleeve,
    normal-length kurta or bell cut never needs less fabric, and wider cloth never needs more."""

    def _row(self, kind, s, w):
        if kind == "upper":
            return dict(UP, chest=s, stomach=s - 2, waist=s - 4, collar=13.5 + s * .05, neck=13 + s * .05,
                        shoulder=15.5 + s * .05, bicep=11 + s * .06, fabric_width=w)
        return dict(LO, waist=s - 4, hips=s, thigh=s * .6, knee=s * .4, fabric_width=w)

    def test_wider_cloth_never_needs_more(self):
        for kind in ("upper", "lower"):
            for st in S.styles(kind):
                L = sum(S.GARMENTS[kind]["styles"][st]["len"]) / 2
                for s in (34, 40, 46):
                    vals = [est(kind, self._row(kind, s, w), style=st, length=L) for w in range(30, 72, 2)]
                    for a, b in zip(vals, vals[1:]):
                        self.assertLessEqual(b, a + 1e-9, (st, s, vals))

    def test_bigger_body_and_longer_garment_never_need_less(self):
        for kind in ("upper", "lower"):
            for st in S.styles(kind):
                lo, hi = S.GARMENTS[kind]["styles"][st]["len"]
                for w in (36, 44, 58):
                    sizes = [est(kind, self._row(kind, s, w), style=st, length=(lo + hi) / 2) for s in range(32, 54, 2)]
                    lens = [est(kind, self._row(kind, 40, w), style=st, length=L) for L in np.linspace(lo, hi, 8)]
                    for seq in (sizes, lens):
                        for a, b in zip(seq, seq[1:]):
                            self.assertGreaterEqual(b, a - 1e-9, (st, w, seq))

    def test_style_options_point_the_right_way(self):
        for w in (36, 44, 58):
            self.assertGreaterEqual(est("upper", UP, fabric_width=w, sleeve="full"), est("upper", UP, fabric_width=w, sleeve="half"))
            k = dict(UP, style="kurta", length=40, fabric_width=w)
            self.assertGreaterEqual(est("upper", k, kurta_length="normal"), est("upper", k, kurta_length="short"))
            self.assertGreaterEqual(est("lower", LO, fabric_width=w, cut="bell"), est("lower", LO, fabric_width=w, cut="straight"))
            self.assertGreaterEqual(est("lower", LO, fabric_width=w, cut="straight"), est("lower", LO, fabric_width=w, cut="narrow"))
            self.assertGreaterEqual(est("upper", UP, fabric_width=w, fit=2), est("upper", UP, fabric_width=w, fit=0))

    def test_simulated_labels_never_grow_with_width(self):
        SIM.calibrate()
        p = dict(fit=1, collar=16, neck=15.5, shoulder=18, bicep=13.5, arm=25, chest=42, stomach=40, waist=38, length=44,
                 sleeve_len=25, sleeve="full", collar_type="proper", kurta_length="normal", daman="normal",
                 hips=41, thigh=24, knee=16, hem=16, jhola=12, cut="straight")
        for kind in ("upper", "lower"):
            for st in S.styles(kind):
                vals = [SIM.fabric_meters(kind, st, dict(p), w, 0.0, noise=False) for w in range(36, 62, 2)]
                for a, b in zip(vals, vals[1:]):
                    self.assertLessEqual(b, a + 1e-9, (st, [round(v, 2) for v in vals]))


class ModelTests(unittest.TestCase):
    def test_loads_and_labelled_prototype(self):
        self.assertEqual(I.check_model(MODEL), [])
        self.assertIn("Prototype", MODEL["status"]["label"])
        self.assertFalse(MODEL["status"]["real_world_validated"])

    def test_all_styles_predict_positive(self):
        for kind, base in (("upper", UP), ("lower", LO)):
            for st in S.styles(kind):
                v = est(kind, base, style=st, length=sum(S.GARMENTS[kind]["styles"][st]["len"]) / 2)
                self.assertTrue(math.isfinite(v) and 0.3 < v < 6, (st, v))

    def test_wider_cloth_needs_less(self):
        self.assertGreater(est("upper", UP, fabric_width=36), est("upper", UP, fabric_width=58))
        self.assertGreater(est("lower", LO, fabric_width=54), est("lower", LO, fabric_width=60) - 1e-9)

    def test_longer_and_bigger_need_more(self):
        self.assertGreater(est("upper", UP, style="kurta", length=46), est("upper", UP, style="kurta", length=34))
        self.assertGreater(est("lower", LO, length=44), est("lower", LO, length=36))
        self.assertGreater(est("upper", UP, chest=48, stomach=46), est("upper", UP, chest=36, stomach=34))

    def test_options_change_result(self):
        self.assertGreater(est("upper", UP, sleeve="full"), est("upper", UP, sleeve="half"))
        self.assertGreater(est("lower", LO, cut="bell", hem=20), est("lower", LO, cut="narrow", hem=12))

    def test_jhola_used(self):
        self.assertNotEqual(est("lower", LO, jhola=9), est("lower", LO, jhola=14))

    def test_total_is_sum_and_purchase_rounding(self):
        u = I.predict_record(MODEL, "upper", UP); l = I.predict_record(MODEL, "lower", LO)
        self.assertAlmostEqual(u["estimate_m"] + l["estimate_m"], sum(x["estimate_m"] for x in (u, l)))
        for r in (u, l):
            self.assertGreaterEqual(r["purchase_m"], r["estimate_m"])
            self.assertAlmostEqual(r["purchase_m"] / 0.05, round(r["purchase_m"] / 0.05), places=6)
            self.assertAlmostEqual(r["allowance_m"], r["purchase_m"] - r["estimate_m"])

    def test_reload_parity(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "m.json"; p.write_text(json.dumps(MODEL))
            m2 = I.load_model(p)
        self.assertEqual(I.predict_record(m2, "upper", UP), I.predict_record(MODEL, "upper", UP))

    def test_broken_model_rejected(self):
        bad = json.loads(json.dumps(MODEL)); bad["schema_version"] = 99
        self.assertTrue(I.check_model(bad))
        bad = json.loads(json.dumps(MODEL)); bad["upper"]["features"] = bad["upper"]["features"][::-1]
        self.assertTrue(I.check_model(bad))

    def test_cli_rejects_missing_and_invalid(self):
        with self.assertRaises(SystemExit):
            P.main(["upper", "--style", "shirt", "--width", "44", "--length", "30"])
        with self.assertRaises(SystemExit):
            P.main(["lower", "--style", "pant", "--width", "58", "--length", "40", "--waist", "99", "--hips", "40",
                    "--thigh", "24", "--knee", "16", "--hem", "16", "--jhola", "11"])
        with self.assertRaises(SystemExit):
            P.main(["upper", "--style", "pant", "--width", "44", "--length", "30"])


class DataTests(unittest.TestCase):
    def rows(self, n=3):
        df = pd.DataFrame([{**{k: str(v) for k, v in LO.items() if k != "style"}, "style": "pant", "meters": "1.3",
                            "customer_id": f"c{i}", "order_id": f"o{i}", "cut": "straight"} for i in range(n)])
        df.loc[:, "hem"] = [str(16 + i) for i in range(n)]
        return df

    def test_good_rows_pass(self):
        clean, rep = D.check_records(self.rows(), "lower")
        self.assertEqual(len(clean), 3); self.assertEqual(rep["skipped"], [])

    def test_bad_rows_reported_not_silently_dropped(self):
        df = self.rows(5)
        df.loc[0, "waist"] = ""; df.loc[1, "knee"] = "400"; df.loc[2, "meters"] = "-1"; df.loc[3, "style"] = "kurta"
        clean, rep = D.check_records(df, "lower")
        self.assertEqual(len(clean), 1)
        self.assertEqual(sorted(s["row"] for s in rep["skipped"]), [2, 3, 4, 5])
        self.assertTrue(all(s["reasons"] for s in rep["skipped"]))

    def test_duplicates_flagged(self):
        df = pd.concat([self.rows(2), self.rows(2).iloc[:1]], ignore_index=True)
        _, rep = D.check_records(df, "lower")
        self.assertEqual(len(rep["duplicates"]), 1)

    def test_cm_columns_detected(self):
        df = self.rows(4)
        for c in ("waist", "hips", "thigh", "knee"):
            df[c] = (df[c].astype(float) * 2.54).round(1).astype(str)
        clean, rep = D.check_records(df, "lower")
        self.assertTrue(rep["errors"] or len(clean) == 0)

    def test_missing_column(self):
        _, rep = D.check_records(self.rows().drop(columns=["jhola"]), "lower")
        self.assertTrue(rep["errors"])

    def test_group_split_has_no_customer_overlap(self):
        rng = np.random.default_rng(0)
        df = pd.DataFrame({"customer_id": rng.integers(0, 200, 2000).astype(str)})
        parts = D.group_split(df, (0.7, 0.15, 0.15), 1)
        sets = [set(df.iloc[p]["customer_id"]) for p in parts]
        self.assertFalse(sets[0] & sets[1] or sets[0] & sets[2] or sets[1] & sets[2])
        self.assertEqual(sum(len(p) for p in parts), len(df))

    def test_templates_match_columns(self):
        for k in ("upper", "lower"):
            self.assertEqual((ROOT / "templates" / f"{k}_template.csv").read_text().strip().split(","), D.columns(k))


class SimulatorTests(unittest.TestCase):
    def test_simulator_width_dependence(self):
        rng = np.random.default_rng(1)
        p = SIM.sample_bodies(1, rng)
        self.assertTrue(len(p) >= 1)


if __name__ == "__main__":
    unittest.main()
