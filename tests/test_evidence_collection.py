"""Phase 12 evidence collection and inspection verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestEvidenceCollection(unittest.TestCase):
    """Verify water/soil/pollution evidence inventory, category counts, and inspection."""

    def test_evidence_modules_exist_and_serve(self) -> None:
        expected = [
            "src/evidence/EvidenceTypes.js",
            "src/evidence/EvidenceItem.js",
            "src/evidence/EvidenceSystem.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing evidence module: {rel}")

        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for rel in expected:
                url = f"http://127.0.0.1:{port}/{rel}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_all_three_evidence_types_defined_and_used_in_levels(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertGreaterEqual(levels_src.count('evidenceType: "water_sample"'), 6)
        self.assertGreaterEqual(levels_src.count('evidenceType: "soil_sample"'), 6)
        self.assertGreaterEqual(levels_src.count('evidenceType: "pollution_evidence"'), 6)

    def test_inventory_inspection_and_filters_present(self) -> None:
        ev_sys_src = (PROJECT_ROOT / "src" / "evidence" / "EvidenceSystem.js").read_text(
            encoding="utf-8"
        )
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")

        self.assertIn("inspect(itemId)", ev_sys_src)
        self.assertIn("getCategoryCounts()", ev_sys_src)
        self.assertIn("EVENTS.EVIDENCE_INSPECTED", ev_sys_src)

        for filt in ("all", "water_sample", "soil_sample", "pollution_evidence"):
            self.assertIn(f'data-evidence-filter="{filt}"', html)
        self.assertIn('data-evidence="inspector"', html)


if __name__ == "__main__":
    unittest.main()
