"""Phase 18 Level 2 Industrial Environment verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel2IndustrialEnvironment(unittest.TestCase):
    """Verify IndustrialRenderer, factory/chimney/drain-pipe elements, and Level 2 geometry."""

    def test_industrial_renderer_exists_and_serves(self) -> None:
        rel = "src/environments/IndustrialRenderer.js"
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

    def test_factory_chimney_drain_pipe_builders_and_renderers_present(self) -> None:
        factory_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleFactory.js").read_text(
            encoding="utf-8"
        )
        obs_ren_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleRenderer.js").read_text(
            encoding="utf-8"
        )
        ind_src = (PROJECT_ROOT / "src" / "environments" / "IndustrialRenderer.js").read_text(
            encoding="utf-8"
        )

        for sym in ("createChimney(", "createDrainPipe(", 'variant = "standard"'):
            self.assertIn(sym, factory_src)
        for fn in ("_renderChimney", "_renderDrainPipe", '"factory"'):
            self.assertIn(fn, obs_ren_src)
        for fn in (
            "_renderIndustrialApron",
            "_renderAsphaltLanes",
            "_renderPollutedCanalAndDrains",
            "_renderSteelCatwalkDeck",
        ):
            self.assertIn(fn, ind_src)

    def test_level_2_declares_industrial_factories_chimneys_pipes_and_canal(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertIn('biome: "Industrial Environment"', levels_src)
        self.assertIn("industrialZone:", levels_src)
        self.assertIn("drainOutfalls:", levels_src)
        self.assertIn("l2-chimney-1", levels_src)
        self.assertIn("l2-pipe-1", levels_src)
        self.assertIn("l2-canal-n", levels_src)


if __name__ == "__main__":
    unittest.main()
