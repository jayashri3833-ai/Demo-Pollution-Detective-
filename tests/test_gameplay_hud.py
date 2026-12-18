"""Phase 13 gameplay HUD verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestGameplayHUD(unittest.TestCase):
    """Verify GameplayStatsSystem, HUD elements, and dynamic updates."""

    def test_gameplay_stats_module_exists_and_serves(self) -> None:
        rel = "src/mechanics/GameplayStatsSystem.js"
        self.assertTrue((PROJECT_ROOT / rel).is_file())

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

    def test_hud_declares_timer_score_health_safety_evidence_and_objectives(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        stats_src = (PROJECT_ROOT / "src" / "mechanics" / "GameplayStatsSystem.js").read_text(
            encoding="utf-8"
        )
        hud_src = (PROJECT_ROOT / "src" / "ui" / "HUDComponent.js").read_text(encoding="utf-8")

        required_hooks = (
            'data-hud="timer"',
            'data-hud="score"',
            'data-hud="health-value"',
            'data-hud="health-bar"',
            'data-hud="safety-value"',
            'data-hud="safety-bar"',
            'data-hud="evidence-count"',
            'data-hud="objectives-list"',
            'data-hud="objectives-summary"',
        )
        for hook in required_hooks:
            self.assertIn(hook, html, f"Missing HUD hook: {hook}")

        self.assertIn("formatDuration", stats_src)
        self.assertIn("EVENTS.HUD_UPDATED", stats_src)
        self.assertIn("getObjectives()", stats_src)
        self.assertIn("renderGameplayStats", hud_src)


if __name__ == "__main__":
    unittest.main()
