"""Phase 07 player character and movement verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestPlayerMovement(unittest.TestCase):
    """Verify animated detective sprite, WASD/Arrow movement, and boundary clamping."""

    def test_player_modules_exist_and_serve(self) -> None:
        expected = [
            "src/player/DetectiveSprite.js",
            "src/player/PlayerController.js",
            "src/player/PlayerState.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing player module: {rel}")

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

    def test_wasd_arrow_input_and_boundary_clamping_present(self) -> None:
        input_src = (PROJECT_ROOT / "src" / "engine" / "InputManager.js").read_text(encoding="utf-8")
        controller_src = (PROJECT_ROOT / "src" / "player" / "PlayerController.js").read_text(
            encoding="utf-8"
        )
        collision_src = (PROJECT_ROOT / "src" / "mechanics" / "CollisionSystem.js").read_text(
            encoding="utf-8"
        )
        sprite_src = (PROJECT_ROOT / "src" / "player" / "DetectiveSprite.js").read_text(
            encoding="utf-8"
        )

        for key_code in ("KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"):
            self.assertIn(key_code, input_src)
        self.assertIn("getMovementVector()", input_src)

        self.assertIn("moveWithCollisions", controller_src)
        self.assertIn("clamp(candidateX, minX, maxX)", collision_src)
        self.assertIn("clamp(candidateY, minY, maxY)", collision_src)
        self.assertIn("walkPhase", controller_src)

        self.assertIn("_drawScannerArm", sprite_src)
        self.assertIn("_drawLeg", sprite_src)


if __name__ == "__main__":
    unittest.main()
