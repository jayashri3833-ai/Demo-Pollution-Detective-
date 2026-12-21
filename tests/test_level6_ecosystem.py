"""Phase 30 Level 6 Final Ecosystem verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel6FinalEcosystem(unittest.TestCase):
    """Verify EcosystemRenderer and Level 6 combined river, agricultural, industrial, urban & coastal zones."""

    def test_ecosystem_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/EcosystemRenderer.js"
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

    def test_ecosystem_renderer_and_map_cover_all_five_biomes(self) -> None:
        eco_src = (PROJECT_ROOT / "src" / "environments" / "EcosystemRenderer.js").read_text(
            encoding="utf-8"
        )
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )
        map_src = (PROJECT_ROOT / "src" / "ui" / "EnvironmentalMapComponent.js").read_text(
            encoding="utf-8"
        )

        for fn in (
            "_renderBiomeGroundZones",
            "_renderNatureAndFarmDetails",
            "_renderIndustrialAndUrbanDetails",
            "_renderCoastalAndOceanDetails",
            "_renderWatershedRiversAndCanals",
            "_renderBridges",
        ):
            self.assertIn(fn, eco_src)
        self.assertIn("_renderEcosystemHorizon", env_src)
        self.assertIn("ecosystemZone", map_src)

    def test_level6_declares_3600px_integrated_five_biome_ecosystem(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        for sym in (
            "width: 3600, height: 1080",
            'biome: "Integrated Final Ecosystem"',
            "ecosystemZone:",
            'id: "river-forest"',
            'id: "agricultural"',
            'id: "industrial"',
            'id: "urban"',
            'id: "coastal"',
            "l6-canal-n",
            "l6-estuary-n",
            "l6-pt-1",
            "l6-pt-6",
        ):
            self.assertIn(sym, levels_src)


if __name__ == "__main__":
    unittest.main()
