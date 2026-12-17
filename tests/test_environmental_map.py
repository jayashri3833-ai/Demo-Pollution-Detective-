"""Phase 09 interactive environmental map verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestEnvironmentalMap(unittest.TestCase):
    """Verify ExplorationSystem, EnvironmentalMapComponent, M-key, and level points."""

    def test_map_modules_exist_and_serve(self) -> None:
        expected = [
            "src/mechanics/ExplorationSystem.js",
            "src/environments/MapPointFactory.js",
            "src/ui/EnvironmentalMapComponent.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing map module: {rel}")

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

    def test_m_key_map_ui_and_six_level_signals_present(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        main_src = (PROJECT_ROOT / "src" / "main.js").read_text(encoding="utf-8")
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        exploration_src = (PROJECT_ROOT / "src" / "mechanics" / "ExplorationSystem.js").read_text(
            encoding="utf-8"
        )

        self.assertIn('id="env-map-modal"', html)
        self.assertIn('id="env-map-canvas"', html)
        self.assertIn('data-action="toggle-map"', html)
        self.assertIn('event.code === "KeyM"', main_src)
        self.assertIn("revealAround(", exploration_src)
        self.assertIn("setWaypoint(", exploration_src)

        self.assertEqual(levels_src.count("investigationPoints:"), 6)
        self.assertEqual(levels_src.count("pollutionZones:"), 6)


if __name__ == "__main__":
    unittest.main()
