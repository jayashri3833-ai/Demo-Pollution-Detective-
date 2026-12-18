"""Phase 15 Level 1 Nature Environment verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel1NatureEnvironment(unittest.TestCase):
    """Verify NatureParkRenderer, bridge/rock/tree elements, and Level 1 configuration."""

    def test_nature_park_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/NatureParkRenderer.js"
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

    def test_obstacle_builders_and_renderers_cover_bridge_rocks_and_trees(self) -> None:
        factory_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleFactory.js").read_text(
            encoding="utf-8"
        )
        renderer_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleRenderer.js").read_text(
            encoding="utf-8"
        )
        park_src = (PROJECT_ROOT / "src" / "environments" / "NatureParkRenderer.js").read_text(
            encoding="utf-8"
        )

        for sym in ("createRock(", "createBridgeRail(", "createWaterBarrier("):
            self.assertIn(sym, factory_src)
        for style in ('"oak"', '"willow"', '"bridge-rail"', '"mossy-rock"', '"rock-cluster"'):
            self.assertIn(style, renderer_src)
        for fn in ("_renderMeadowGrass", "_renderFootpaths", "_renderWaterAndCascade", "_renderBridgeDeck"):
            self.assertIn(fn, park_src)

    def test_level_1_declares_nature_park_bridge_rocks_trees_and_pollution(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertIn('biome: "Nature Park"', levels_src)
        self.assertIn("naturePark:", levels_src)
        self.assertIn("riverPoints:", levels_src)
        self.assertIn("bridge:", levels_src)
        self.assertIn("l1-bridge-rail-n", levels_src)
        self.assertIn("l1-rock-1", levels_src)
        self.assertIn("l1-river-n", levels_src)


if __name__ == "__main__":
    unittest.main()
