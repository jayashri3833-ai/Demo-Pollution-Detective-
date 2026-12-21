"""Phase 26 Level 4 mission completion (agricultural evidence, runoff tracking, rainfall challenges, victory/failure, Level 5 unlock) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel4MissionCompletion(unittest.TestCase):
    """Verify Level 4 completion gates, rainfall runoff tracking/bonus, failure handling, and Level 5 unlock."""

    def test_level4_mission_requires_evidence_runoff_and_source(self) -> None:
        m4_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level4Mission.js").read_text(
            encoding="utf-8"
        )
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")

        for sym in (
            "minRunoffTrails: 2",
            'id: "collect-evidence"',
            'id: "inspect-evidence"',
            'id: "trace-runoff"',
            'type: "runoff"',
            'id: "confirm-source"',
            '"water_sample"',
            '"soil_sample"',
            '"pollution_evidence"',
            "passingScore: 780",
        ):
            self.assertIn(sym, m4_src)

        self.assertIn("Algal Bloom Water Sample", levels_src)
        self.assertIn('id: "level-5"', levels_src)

    def test_runoff_tracking_wired_through_stats_mission_and_modal(self) -> None:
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

        self.assertIn("minRunoffTrails", schema_src)
        for sym in (
            "targetRunoffTrails",
            "stormActions",
            "trailsTraced",
            'obj.type === "runoff"',
        ):
            self.assertIn(sym, stats_src)
        self.assertIn("targetRunoffTrails:", base_src)
        self.assertIn("weatherSnapshot:", mgr_src)
        for sym in (
            "runoffBonus",
            "runoffSatisfied",
            "runoffSummary",
            "insufficient-runoff",
        ):
            self.assertIn(sym, mm_src)
        for sym in ("summary.runoffBonus", "summary.runoffSummary"):
            self.assertIn(sym, comp_src)


if __name__ == "__main__":
    unittest.main()
