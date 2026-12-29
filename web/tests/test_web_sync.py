"""The React app (web/) must use exactly the engine, model and reference data of the project."""
import json, subprocess, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import reference


class WebSync(unittest.TestCase):
    def test_model_copy_is_identical(self):
        self.assertEqual((ROOT / "model.json").read_bytes(), (ROOT / "web/src/data/model.json").read_bytes(),
                         "run: python tools/sync_web.py")

    def test_reference_copy_is_current(self):
        want = json.dumps(reference.export_for_web(), separators=(",", ":"))
        self.assertEqual(want, (ROOT / "web/src/data/ref.json").read_text(), "run: python tools/sync_web.py")

    def test_engine_copy_has_same_body(self):
        src = (ROOT / "src/engine.js").read_text()
        copy = (ROOT / "web/src/lib/engine.js").read_text()
        body = src.split("function () {", 1)[1].rsplit("});", 1)[0]
        self.assertIn(body.strip(), copy, "run: python tools/sync_web.py")

    def test_engine_copy_is_valid_module(self):
        r = subprocess.run(["node", "--check", str(ROOT / "web/src/lib/engine.js")], capture_output=True, text=True)
        # --check on .js parses as CommonJS; "export" is valid only as a module, so parse it as .mjs
        tmp = ROOT / "web/src/lib/_check.mjs"
        tmp.write_text((ROOT / "web/src/lib/engine.js").read_text())
        try:
            r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
        finally:
            tmp.unlink()
        self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == "__main__":
    unittest.main()
