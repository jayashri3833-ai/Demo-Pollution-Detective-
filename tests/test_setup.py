"""Phase 01 setup verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import json
import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestProjectSetup(unittest.TestCase):
    """Verify repository structure, configuration files, and local dev server."""

    def test_required_directories_exist(self) -> None:
        expected_dirs = [
            "assets/audio",
            "assets/sprites",
            "assets/tiles",
            "assets/ui",
            "docs",
            "scripts",
            "src/core",
            "src/data",
            "src/engine",
            "src/entities",
            "src/levels",
            "src/systems",
            "src/ui",
            "styles",
            "tests",
        ]
        for rel_path in expected_dirs:
            path = PROJECT_ROOT / rel_path
            self.assertTrue(path.is_dir(), f"Expected directory missing: {rel_path}")

    def test_required_files_exist(self) -> None:
        expected_files = [
            ".editorconfig",
            ".gitignore",
            ".vscode/settings.json",
            "README.md",
            "docs/PHASE_01_ANALYSIS.md",
            "index.html",
            "styles/main.css",
            "src/core/constants.js",
            "src/main.js",
            "scripts/dev_server.py",
        ]
        for rel_path in expected_files:
            path = PROJECT_ROOT / rel_path
            self.assertTrue(path.is_file(), f"Expected file missing: {rel_path}")

    def test_vscode_settings_is_valid_json(self) -> None:
        settings_path = PROJECT_ROOT / ".vscode" / "settings.json"
        data = json.loads(settings_path.read_text(encoding="utf-8"))
        self.assertIsInstance(data, dict)

    def test_index_html_links_shell_assets(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="game-canvas"', html)
        self.assertIn('href="styles/main.css"', html)
        self.assertIn('type="module" src="src/main.js"', html)

    def test_constants_declares_six_levels(self) -> None:
        constants = (PROJECT_ROOT / "src" / "core" / "constants.js").read_text(encoding="utf-8")
        self.assertIn('id: "G0500"', constants)
        self.assertIn("totalLevels: 6", constants)

    def test_dev_server_serves_core_assets(self) -> None:
        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            endpoints = [
                ("/", "text/html"),
                ("/styles/main.css", "text/css"),
                ("/src/main.js", "application/javascript"),
                ("/src/core/constants.js", "application/javascript"),
            ]
            for route, expected_mime in endpoints:
                url = f"http://127.0.0.1:{port}{route}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    content_type = response.headers.get("Content-Type", "")
                    self.assertIn(expected_mime, content_type)
                    body = response.read()
                    self.assertGreater(len(body), 0)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
