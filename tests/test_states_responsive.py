"""Phase 36 Game States (pause, resume, restart, victory, game-over, return-to-menu) & Responsive Design tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestGameStatesAndResponsiveDesign(unittest.TestCase):
    """Verify PauseMenuComponent, full state transitions, and responsive CSS media queries."""

    def test_pause_component_exists_and_serves(self) -> None:
        rel = "src/ui/PauseMenuComponent.js"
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

    def test_all_game_states_and_responsive_breakpoints_present(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        main_src = (PROJECT_ROOT / "src" / "main.js").read_text(encoding="utf-8")
        hud_src = (PROJECT_ROOT / "src" / "ui" / "HUDComponent.js").read_text(encoding="utf-8")
        main_css = (PROJECT_ROOT / "styles" / "main.css").read_text(encoding="utf-8")
        comp_css = (PROJECT_ROOT / "styles" / "components.css").read_text(encoding="utf-8")

        for hook in (
            'id="pause-modal"',
            'data-action="toggle-pause"',
            'data-pause-action="resume"',
            'data-pause-action="restart"',
            'data-pause-action="main-menu"',
            'data-mission-action="main-menu"',
        ):
            self.assertIn(hook, html)

        for sym in ("setPaused(", "onPauseResume", "onPauseRestart", "KeyP"):
            self.assertIn(sym, main_src)
        self.assertIn("renderPaused(", hud_src)

        self.assertIn("@media (max-width: 960px)", main_css)
        self.assertIn("@media (max-width: 760px)", main_css)
        self.assertIn("@media (max-width: 820px)", comp_css)
        self.assertIn("@media (max-width: 600px)", comp_css)


if __name__ == "__main__":
    unittest.main()
