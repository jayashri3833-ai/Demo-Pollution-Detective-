"""Phase 21 Level 3 Urban Environment verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel3UrbanEnvironment(unittest.TestCase):
    """Verify UrbanRenderer, roads, urban buildings, storm drains, manholes, and Level 3 map."""

    def test_urban_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/UrbanRenderer.js"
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

    def test_urban_builders_and_renderers_cover_roads_buildings_drains_manholes(self) -> None:
        factory_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleFactory.js").read_text(
            encoding="utf-8"
        )
        obs_ren_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleRenderer.js").read_text(
            encoding="utf-8"
        )
        urb_src = (PROJECT_ROOT / "src" / "environments" / "UrbanRenderer.js").read_text(
            encoding="utf-8"
        )
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("createManhole(", factory_src)
        for sym in ("_renderManhole", '"urban"'):
            self.assertIn(sym, obs_ren_src)
        for fn in (
            "_renderCityPavementAndBlocks",
            "_renderAvenuesAndCrosswalks",
            "_renderSubsurfaceDrainage",
            "_renderPollutedUrbanRiver",
            "_renderCityBridgeDeck",
        ):
            self.assertIn(fn, urb_src)
        self.assertIn("_renderCitySkyline", env_src)

    def test_level_3_declares_urban_roads_buildings_drains_manholes_and_river(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertIn('biome: "Urban Environment"', levels_src)
        self.assertIn("urbanZone:", levels_src)
        self.assertIn("stormDrains:", levels_src)
        self.assertIn("drainLines:", levels_src)
        self.assertIn("l3-manhole-1", levels_src)
        self.assertIn("l3-river-n", levels_src)


if __name__ == "__main__":
    unittest.main()
