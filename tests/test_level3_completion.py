"""Phase 23 Level 3 mission completion (water samples, drainage tracking, scoring, victory/failure, Level 4 unlock) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel3MissionCompletion(unittest.TestCase):
    """Verify Level 3 completion gates, drainage tracking objective/bonus, failure handling, and Level 4 unlock."""

    def test_level3_mission_requires_samples_drainage_and_source(self) -> None:
        m3_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level3Mission.js").read_text(
            encoding="utf-8"
        )
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")

        for sym in (
            "minDrainageJunctions: 3",
            'id: "collect-evidence"',
            'id: "inspect-evidence"',
            'id: "trace-drainage"',
            'type: "drainage"',
            'id: "confirm-source"',
            '"water_sample"',
            '"soil_sample"',
            '"pollution_evidence"',
            "passingScore: 760",
        ):
            self.assertIn(sym, m3_src)

        self.assertIn("Seawall Oil Slick Sample", levels_src)
        self.assertIn('id: "level-4"', levels_src)

    def test_drainage_tracking_wired_through_stats_mission_and_modal(self) -> None:
        schema_src = (PROJECT_ROOT / "src" / "data" / "missions" / "missionSchema.js").read_text(
            encoding="utf-8"
        )
        stats_src = (PROJECT_ROOT / "src" / "mechanics" / "GameplayStatsSystem.js").read_text(
            encoding="utf-8"
        )
        base_src = (PROJECT_ROOT / "src" / "levels" / "BaseLevel.js").read_text(encoding="utf-8")
        mgr_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")
        mm_src = (PROJECT_ROOT / "src" / "levels" / "MissionManager.js").read_text(encoding="utf-8")
        comp_src = (PROJECT_ROOT / "src" / "ui" / "MissionCompleteComponent.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("minDrainageJunctions", schema_src)
        for sym in (
            "targetDrainageCount",
            "drainageSnapshot",
            "drainageTraced",
            'obj.type === "drainage"',
        ):
            self.assertIn(sym, stats_src)
        self.assertIn("targetDrainageCount:", base_src)
        self.assertIn("drainageSnapshot:", mgr_src)
        for sym in (
            "drainageBonus",
            "drainageSatisfied",
            "drainageSummary",
            "insufficient-drainage",
        ):
            self.assertIn(sym, mm_src)
        for sym in ("summary.drainageBonus", "summary.drainageSummary"):
            self.assertIn(sym, comp_src)


if __name__ == "__main__":
    unittest.main()
