"""Phase 37 final testing, browser compatibility, performance optimizations, and Vercel build tests."""

from __future__ import annotations

import json
import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.build_dist import build_dist
from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestFinalProductionAndDeployment(unittest.TestCase):
    """Verify compatibility polyfills, viewport culling, Vercel config, and dist production bundle."""

    def test_compatibility_polyfills_and_renderer_optimizations_present(self) -> None:
        compat_src = (PROJECT_ROOT / "src" / "utils" / "compatibility.js").read_text(
            encoding="utf-8"
        )
        save_src = (PROJECT_ROOT / "src" / "storage" / "SaveManager.js").read_text(encoding="utf-8")
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("installBrowserPolyfills", compat_src)
        self.assertIn("roundRect", compat_src)
        self.assertIn("safeClone", compat_src)
        self.assertIn("safeClone", save_src)
        self.assertNotIn("structuredClone", save_src)
        self.assertIn("viewBounds", env_src)
        self.assertIn("_cachedVignette", env_src)

    def test_vercel_config_and_dist_production_build_serve_cleanly(self) -> None:
        vercel_path = PROJECT_ROOT / "vercel.json"
        ignore_path = PROJECT_ROOT / ".vercelignore"
        self.assertTrue(vercel_path.is_file())
        self.assertTrue(ignore_path.is_file())

        vercel_cfg = json.loads(vercel_path.read_text(encoding="utf-8"))
        self.assertEqual(vercel_cfg["outputDirectory"], "dist")
        self.assertIn("build_dist.py", vercel_cfg["buildCommand"])

        manifest = build_dist()
        self.assertGreater(manifest["validatedImports"], 30)
        self.assertGreater(manifest["bundledFiles"], 40)

        dist_dir = PROJECT_ROOT / "dist"
        self.assertTrue((dist_dir / "index.html").is_file())
        self.assertTrue((dist_dir / "src" / "main.js").is_file())

        server = create_server(host="127.0.0.1", port=0, directory=dist_dir)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for rel in ("", "src/main.js", "styles/main.css", "assets/ui/logo.svg"):
                url = f"http://127.0.0.1:{port}/{rel}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
