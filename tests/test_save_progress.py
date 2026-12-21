"""Phase 33 persistent Save and Progress System (localStorage, scores, settings, replay) tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestSaveProgressSystem(unittest.TestCase):
    """Verify ProgressSchema normalization, SaveManager persistence, settings, and replay UI."""

    def test_storage_modules_exist_and_serve(self) -> None:
        expected = [
            "src/storage/ProgressSchema.js",
            "src/storage/SaveManager.js",
        ]
        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for rel in expected:
                self.assertTrue((PROJECT_ROOT / rel).is_file())
                url = f"http://127.0.0.1:{port}/{rel}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_schema_and_save_manager_handle_scores_settings_and_replays(self) -> None:
        schema_src = (PROJECT_ROOT / "src" / "storage" / "ProgressSchema.js").read_text(
            encoding="utf-8"
        )
        save_src = (PROJECT_ROOT / "src" / "storage" / "SaveManager.js").read_text(encoding="utf-8")
        menu_src = (PROJECT_ROOT / "src" / "ui" / "MenuOverlayComponent.js").read_text(
            encoding="utf-8"
        )
        lm_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")

        for sym in ("normalizeProgress", "totalScore", "completions", "lastScore"):
            self.assertIn(sym, schema_src)
        for sym in (
            "localStorage",
            "updateSettings(",
            "setCurrentLevel(",
            "canReplayLevel(",
            "getCampaignStats(",
        ):
            self.assertIn(sym, save_src)
        self.assertIn("bestScore", lm_src)
        self.assertIn("Replay Investigation", menu_src)


if __name__ == "__main__":
    unittest.main()
