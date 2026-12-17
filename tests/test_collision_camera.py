"""Phase 08 collision detection and smooth camera verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestCollisionAndCamera(unittest.TestCase):
    """Verify Camera2D, CollisionSystem, obstacles, and large-map definitions."""

    def test_collision_and_camera_modules_exist_and_serve(self) -> None:
        expected = [
            "src/engine/Camera2D.js",
            "src/mechanics/CollisionSystem.js",
            "src/environments/ObstacleFactory.js",
            "src/environments/ObstacleRenderer.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing module: {rel}")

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

    def test_large_maps_and_all_obstacle_types_configured(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        self.assertIn("width: 2560, height: 960", levels_src)
        for builder in ("createTree(", "createBuilding(", "createWall(", "createObstacle("):
            self.assertIn(builder, levels_src)

        camera_src = (PROJECT_ROOT / "src" / "engine" / "Camera2D.js").read_text(encoding="utf-8")
        self.assertIn("follow(target, dt", camera_src)
        self.assertIn("applyTransform(ctx)", camera_src)
        self.assertIn("_clampPosition()", camera_src)

        collision_src = (PROJECT_ROOT / "src" / "mechanics" / "CollisionSystem.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("moveWithCollisions", collision_src)
        self.assertIn("rectsOverlap", collision_src)


if __name__ == "__main__":
    unittest.main()
