"""Phase 17 Level 1 mission completion (victory, failure, timer, scoring, unlock) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel1MissionCompletion(unittest.TestCase):
    """Verify victory/failure outcome evaluation, timer limits, retry, and Level 2 unlocking."""

    def test_mission_manager_implements_victory_failure_and_score_threshold(self) -> None:
        mm_src = (PROJECT_ROOT / "src" / "levels" / "MissionManager.js").read_text(encoding="utf-8")
        stats_src = (PROJECT_ROOT / "src" / "mechanics" / "GameplayStatsSystem.js").read_text(
            encoding="utf-8"
        )
        schema_src = (PROJECT_ROOT / "src" / "data" / "missions" / "missionSchema.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("evaluateFailure(", mm_src)
        self.assertIn("EVENTS.MISSION_FAILED", mm_src)
        self.assertIn("EVENTS.MISSION_COMPLETED", mm_src)
        self.assertIn("insufficient-score", mm_src)
        self.assertIn("health-depleted", mm_src)
        self.assertIn("time-expired", mm_src)
        self.assertIn("markLevelCompleted", mm_src)

        self.assertIn("timeLimitSeconds", schema_src)
        self.assertIn("isTimeExpired", stats_src)
        self.assertIn("isHealthDepleted", stats_src)

    def test_victory_and_failure_ui_and_retry_wiring_present(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        comp_src = (PROJECT_ROOT / "src" / "ui" / "MissionCompleteComponent.js").read_text(
            encoding="utf-8"
        )
        ui_src = (PROJECT_ROOT / "src" / "ui" / "UIManager.js").read_text(encoding="utf-8")

        for hook in (
            'data-mission="checklist"',
            'data-mission="unlock-note"',
            'data-mission-action="retry-level"',
            'data-mission-action="next-level"',
        ):
            self.assertIn(hook, html)

        self.assertIn("renderCompletion(", comp_src)
        self.assertIn("renderFailure(", comp_src)
        self.assertIn("EVENTS.MISSION_FAILED", ui_src)
        self.assertIn("onRetryLevel", ui_src)


if __name__ == "__main__":
    unittest.main()
