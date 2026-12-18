"""Phase 14 mission management and six separate level config tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestMissionManagement(unittest.TestCase):
    """Verify six separate mission config files, MissionManager, and completion modal."""

    def test_six_separate_mission_files_and_managers_exist_and_serve(self) -> None:
        expected = [
            "src/data/missions/missionSchema.js",
            "src/data/missions/missionRegistry.js",
            "src/data/missions/level1Mission.js",
            "src/data/missions/level2Mission.js",
            "src/data/missions/level3Mission.js",
            "src/data/missions/level4Mission.js",
            "src/data/missions/level5Mission.js",
            "src/data/missions/level6Mission.js",
            "src/levels/MissionManager.js",
            "src/ui/MissionCompleteComponent.js",
        ]
        for rel in expected:
            self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing mission module: {rel}")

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

    def test_each_mission_config_defines_all_required_sections(self) -> None:
        required_sections = (
            "environment:",
            "objectives:",
            "pollutionSources:",
            "evidence:",
            "hazards:",
            "difficulty:",
        )
        for num in range(1, 7):
            path = PROJECT_ROOT / "src" / "data" / "missions" / f"level{num}Mission.js"
            text = path.read_text(encoding="utf-8")
            self.assertIn(f"LEVEL_{num}_MISSION", text)
            for section in required_sections:
                self.assertIn(section, text, f"{path.name} missing section '{section}'")

    def test_mission_manager_and_completion_modal_wired(self) -> None:
        mm_src = (PROJECT_ROOT / "src" / "levels" / "MissionManager.js").read_text(encoding="utf-8")
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")

        self.assertIn("evaluateAndComplete(", mm_src)
        self.assertIn("EVENTS.MISSION_COMPLETED", mm_src)
        self.assertIn("markLevelCompleted", mm_src)
        self.assertIn('id="mission-complete-modal"', html)
        self.assertIn('data-mission-action="next-level"', html)


if __name__ == "__main__":
    unittest.main()
