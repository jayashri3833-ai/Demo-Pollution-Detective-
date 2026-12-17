"""Phase 10 pollution detection, trails, misleading routes, and source tracing tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestPollutionDetection(unittest.TestCase):
    """Verify PollutionDetectionSystem, trails, misleading routes, and source indicators."""

    def test_pollution_detection_module_exists_and_serves(self) -> None:
        rel = "src/mechanics/PollutionDetectionSystem.js"
        self.assertTrue((PROJECT_ROOT / rel).is_file())

        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            url = f"http://127.0.0.1:{port}/{rel}"
            with urllib.request.urlopen(url, timeout=5) as response:
                self.assertEqual(response.status, 200)
                self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_all_six_levels_declare_true_and_misleading_trails_and_sources(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertEqual(levels_src.count("pollutionTrails:"), 6)
        self.assertEqual(levels_src.count("sourceCandidates:"), 6)
        self.assertEqual(levels_src.count("isTrueSource: true"), 12)
        self.assertEqual(levels_src.count("isTrueSource: false"), 12)

    def test_scanning_and_verdict_wiring_present(self) -> None:
        detection_src = (
            PROJECT_ROOT / "src" / "mechanics" / "PollutionDetectionSystem.js"
        ).read_text(encoding="utf-8")
        main_src = (PROJECT_ROOT / "src" / "main.js").read_text(encoding="utf-8")
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")

        self.assertIn("investigateNearby()", detection_src)
        self.assertIn("EVENTS.POLLUTION_SOURCE_TRACED", detection_src)
        self.assertIn('event.code === "KeyE"', main_src)
        self.assertIn('data-action="scan-trace"', html)
        self.assertIn('data-hud="trace-progress"', html)


if __name__ == "__main__":
    unittest.main()
