"""Phase 05 six-level selection screen verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import re
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevelSelection(unittest.TestCase):
    """Verify six level cards, difficulty labels, initial lock state, and navigation."""

    def test_all_six_levels_have_difficulty_and_descriptions(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        difficulties = re.findall(r'difficulty:\s*"([^"]+)"', levels_src)
        summaries = re.findall(r'summary:\s*"([^"]+)"', levels_src)

        self.assertEqual(len(difficulties), 6)
        self.assertEqual(
            difficulties,
            ["Beginner", "Easy", "Moderate", "Challenging", "Hard", "Expert"],
        )
        self.assertEqual(len(summaries), 6)
        for summary in summaries:
            self.assertGreater(len(summary.strip()), 15)

    def test_progress_schema_initially_unlocks_only_level_one(self) -> None:
        schema_src = (PROJECT_ROOT / "src" / "storage" / "ProgressSchema.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("unlocked: num === 1", schema_src)

    def test_level_manager_enforces_lock_and_emits_locked_event(self) -> None:
        manager_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("isLevelUnlocked(levelId)", manager_src)
        self.assertIn("respectLock = true", manager_src)
        self.assertIn("EVENTS.LEVEL_LOCKED_ATTEMPT", manager_src)

    def test_level_selection_ui_includes_difficulty_lock_badges_and_navigation(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        overlay_src = (PROJECT_ROOT / "src" / "ui" / "MenuOverlayComponent.js").read_text(
            encoding="utf-8"
        )
        self.assertIn('data-level-select="progress-count"', html)
        self.assertIn('data-level-select="feedback"', html)
        self.assertIn('data-action="open-level-select"', html)
        self.assertIn("pd-difficulty", overlay_src)
        self.assertIn("UNLOCKED", overlay_src)
        self.assertIn("LOCKED", overlay_src)
        self.assertIn("showLockedFeedback", overlay_src)


if __name__ == "__main__":
    unittest.main()
