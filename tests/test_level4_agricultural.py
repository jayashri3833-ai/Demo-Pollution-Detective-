"""Phase 24 Level 4 Agricultural Environment verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel4AgriculturalEnvironment(unittest.TestCase):
    """Verify AgriculturalRenderer, farmland crops, farm buildings, irrigation channels, river, and Level 4 points."""

    def test_agricultural_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/AgriculturalRenderer.js"
        self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing {rel}")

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

    def test_agricultural_renderers_cover_crops_barns_irrigation_and_river(self) -> None:
        ag_src = (PROJECT_ROOT / "src" / "environments" / "AgriculturalRenderer.js").read_text(
            encoding="utf-8"
        )
        obs_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleRenderer.js").read_text(
            encoding="utf-8"
        )
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )
        map_src = (PROJECT_ROOT / "src" / "ui" / "EnvironmentalMapComponent.js").read_text(
            encoding="utf-8"
        )

        for fn in (
            "_renderPastureAndRoads",
            "_renderCropFields",
            "_renderIrrigationChannels",
            "_renderValleyRiver",
            "_renderFarmBridgeDeck",
        ):
            self.assertIn(fn, ag_src)
        for sym in ('"barn"', '"pump-shed"', '"haybale"', '"tank"'):
            self.assertIn(sym, obs_src)
        self.assertIn("_renderValleyHorizon", env_src)
        self.assertIn("agriculturalZone", map_src)

    def test_level4_declares_farmland_crops_buildings_irrigation_river_and_clues(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        for sym in (
            'biome: "Agricultural Valley"',
            "agriculturalZone:",
            "cropPlots:",
            "irrigationChannels:",
            "l4-river-n",
            "l4-bldg-3",
            "l4-pt-1",
            "l4-pt-5",
        ):
            self.assertIn(sym, levels_src)


if __name__ == "__main__":
    unittest.main()
