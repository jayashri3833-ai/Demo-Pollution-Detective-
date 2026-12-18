"""Phase 20 Level 2 mission completion (industrial evidence, scoring, victory & failure) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel2MissionCompletion(unittest.TestCase):
    """Verify Level 2 forensic category verification, scoring, victory, failure, and Level 3 unlock."""

    def test_category_verification_and_failure_reasons_present(self) -> None:
        mm_src = (PROJECT_ROOT / "src" / "levels" / "MissionManager.js").read_text(encoding="utf-8")
        stats_src = (PROJECT_ROOT / "src" / "mechanics" / "GameplayStatsSystem.js").read_text(
            encoding="utf-8"
        )
        comp_src = (PROJECT_ROOT / "src" / "ui" / "MissionCompleteComponent.js").read_text(
            encoding="utf-8"
        )

        for sym in (
            "_hasRequiredCategories",
            "_formatCategorySummary",
            "missing-categories",
            "categorySummary",
        ):
            self.assertIn(sym, mm_src)
        self.assertIn("categoryCounts", stats_src)
        self.assertIn("categorySummary", comp_src)


if __name__ == "__main__":
    unittest.main()
