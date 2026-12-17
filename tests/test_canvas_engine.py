"""Phase 06 HTML5 Canvas Engine verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestCanvasEngine(unittest.TestCase):
    """Verify CanvasRenderer, ViewportScaler, GameEngine loop, and animated scenes."""

    def test_canvas_engine_modules_exist_and_serve(self) -> None:
        expected = [
            "src/engine/CanvasRenderer.js",
            "src/engine/ViewportScaler.js",
            "src/engine/GameEngine.js",
            "src/engine/SceneManager.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing engine file: {rel}")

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

    def test_engine_loop_and_viewport_scaler_features_present(self) -> None:
        engine_src = (PROJECT_ROOT / "src" / "engine" / "GameEngine.js").read_text(encoding="utf-8")
        scaler_src = (PROJECT_ROOT / "src" / "engine" / "ViewportScaler.js").read_text(
            encoding="utf-8"
        )
        renderer_src = (PROJECT_ROOT / "src" / "engine" / "CanvasRenderer.js").read_text(
            encoding="utf-8"
        )
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("requestAnimationFrame", engine_src)
        self.assertIn("getMetrics()", engine_src)
        self.assertIn("visibilitychange", engine_src)

        self.assertIn("devicePixelRatio", scaler_src)
        self.assertIn("clientToLogical", scaler_src)
        self.assertIn("EVENTS.VIEWPORT_RESIZED", scaler_src)

        self.assertIn("setTransform", renderer_src)
        self.assertIn("triggerTransition", renderer_src)

        self.assertIn("_renderAnimatedMist", env_src)
        self.assertIn("_renderWaterChannel", env_src)
        self.assertIn("_renderAmbientMotes", env_src)


if __name__ == "__main__":
    unittest.main()
