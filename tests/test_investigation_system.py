"""Phase 11 investigation system verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestInvestigationSystem(unittest.TestCase):
    """Verify InvestigationSystem, EvidenceNotebookComponent, E-key clues, and object inspection."""

    def test_investigation_modules_exist_and_serve(self) -> None:
        expected = [
            "src/mechanics/InvestigationSystem.js",
            "src/ui/EvidenceNotebookComponent.js",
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

    def test_object_inspection_clues_and_notebook_ui_present(self) -> None:
        inv_src = (PROJECT_ROOT / "src" / "mechanics" / "InvestigationSystem.js").read_text(
            encoding="utf-8"
        )
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        main_src = (PROJECT_ROOT / "src" / "main.js").read_text(encoding="utf-8")

        for obj_type in ("tree:", "building:", "wall:", "obstacle:"):
            self.assertIn(obj_type, inv_src)
        self.assertIn("EVENTS.INVESTIGATION_MESSAGE", inv_src)
        self.assertIn("interact()", inv_src)

        self.assertIn('id="evidence-notebook-modal"', html)
        self.assertIn('data-action="toggle-notebook"', html)
        self.assertIn('event.code === "KeyN"', main_src)
        self.assertIn('event.code === "KeyE"', main_src)


if __name__ == "__main__":
    unittest.main()
