"""Phase 04 Main Menu and navigation verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestMainMenu(unittest.TestCase):
    """Verify Main Menu screens, all required buttons, animated backdrop, and wiring."""

    def test_html_contains_all_required_menu_buttons_and_screens(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")

        required_menu_actions = (
            'data-menu-action="play"',
            'data-menu-action="level-select"',
            'data-menu-action="how-to-play"',
            'data-menu-action="settings"',
            'data-menu-action="credits"',
            'data-menu-action="exit"',
        )
        for action in required_menu_actions:
            self.assertIn(action, html, f"Missing main menu button: {action}")

        required_screens = (
            'data-screen-panel="main-menu"',
            'data-screen-panel="level-select"',
            'data-screen-panel="how-to-play"',
            'data-screen-panel="settings"',
            'data-screen-panel="credits"',
            'data-screen-panel="exit-confirm"',
        )
        for panel in required_screens:
            self.assertIn(panel, html, f"Missing screen panel: {panel}")

        self.assertIn('data-nav-action="back-to-menu"', html)
        self.assertIn('data-action="open-menu"', html)
        self.assertIn('data-settings-action="toggle-mute"', html)
        self.assertIn('data-settings-action="toggle-motion"', html)
        self.assertIn('data-settings-action="reset-progress"', html)

    def test_play_button_navigates_to_level_selection_screen(self) -> None:
        ui_manager_src = (PROJECT_ROOT / "src" / "ui" / "UIManager.js").read_text(encoding="utf-8")
        self.assertIn("onPlayGame: () => onNavigateScreen?.(SCREENS.LEVEL_SELECT)", ui_manager_src)

    def test_menu_background_scene_and_overlay_modules_exist_and_serve(self) -> None:
        backdrop_path = PROJECT_ROOT / "src" / "environments" / "MenuBackgroundScene.js"
        overlay_path = PROJECT_ROOT / "src" / "ui" / "MenuOverlayComponent.js"
        self.assertTrue(backdrop_path.is_file())
        self.assertTrue(overlay_path.is_file())

        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for route in (
                "/src/environments/MenuBackgroundScene.js",
                "/src/ui/MenuOverlayComponent.js",
            ):
                url = f"http://127.0.0.1:{port}{route}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
