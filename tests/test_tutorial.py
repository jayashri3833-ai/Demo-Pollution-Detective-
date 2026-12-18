"""Phase 16 Level 1 interactive tutorial verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel1Tutorial(unittest.TestCase):
    """Verify TutorialSystem, TutorialComponent, and Level 1 interactive tutorial wiring."""

    def test_tutorial_modules_exist_and_serve(self) -> None:
        expected = [
            "src/mechanics/TutorialSystem.js",
            "src/ui/TutorialComponent.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing tutorial module: {rel}")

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

    def test_tutorial_covers_all_five_skills_for_level_one_only(self) -> None:
        tut_src = (PROJECT_ROOT / "src" / "mechanics" / "TutorialSystem.js").read_text(
            encoding="utf-8"
        )
        for step_id in (
            '"movement"',
            '"map"',
            '"pollution-tracking"',
            '"investigation"',
            '"evidence-collection"',
        ):
            self.assertIn(step_id, tut_src)
        self.assertIn('id === "level-1"', tut_src)
        self.assertIn("EVENTS.TUTORIAL_UPDATED", tut_src)

    def test_tutorial_dom_and_manager_wiring_present(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        ui_src = (PROJECT_ROOT / "src" / "ui" / "UIManager.js").read_text(encoding="utf-8")
        lm_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")

        self.assertIn('id="tutorial-guide"', html)
        self.assertIn('data-action="open-tutorial"', html)
        self.assertIn("EVENTS.TUTORIAL_UPDATED", ui_src)
        self.assertIn("new TutorialComponent(", ui_src)
        self.assertIn("this.tutorialSystem.recordMovement(", lm_src)
        self.assertIn("this.tutorialSystem.recordInteraction(", lm_src)


if __name__ == "__main__":
    unittest.main()
