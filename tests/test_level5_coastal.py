"""Phase 27 Level 5 Coastal Environment verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel5CoastalEnvironment(unittest.TestCase):
    """Verify CoastalRenderer, beaches, ocean, wetlands, mangroves, and Level 5 marine pollution points."""

    def test_coastal_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/CoastalRenderer.js"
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

    def test_coastal_renderers_cover_beaches_ocean_wetlands_mangroves(self) -> None:
        coast_src = (PROJECT_ROOT / "src" / "environments" / "CoastalRenderer.js").read_text(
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
            "_renderCoastalGroundAndWetlands",
            "_renderSandyBeaches",
            "_renderOceanAndSurf",
            "_renderTidalEstuaryCreek",
            "_renderCoastalBridgeDeck",
        ):
            self.assertIn(fn, coast_src)
        for sym in ('"mangrove"', '"coastal-station"', '"driftwood"', '"buoy"'):
            self.assertIn(sym, obs_src)
        self.assertIn("_renderCoastalHorizon", env_src)
        self.assertIn("coastalZone", map_src)

    def test_level5_declares_coastal_beaches_ocean_wetlands_mangroves_and_clues(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        for sym in (
            'title: "Tidewater Bay"',
            'biome: "Coastal Environment"',
            "coastalZone:",
            "wetlands:",
            "oceanY:",
            "beachTopY:",
            "marineSlicks:",
            "l5-ocean-barrier",
            "l5-tree-5",
            "l5-pt-1",
            "l5-pt-6",
        ):
            self.assertIn(sym, levels_src)


if __name__ == "__main__":
    unittest.main()
