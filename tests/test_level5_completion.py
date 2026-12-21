"""Phase 29 Level 5 mission completion (marine evidence, oil spill source, tidal scoring, victory/failure, Level 6 unlock) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel5MissionCompletion(unittest.TestCase):
    """Verify Level 5 completion gates, marine spill tracking/bonus, failure handling, and Level 6 unlock."""

    def test_level5_mission_requires_marine_evidence_spill_tracking_and_source(self) -> None:
        m5_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level5Mission.js").read_text(
            encoding="utf-8"
        )
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")

        for sym in (
            "minMarineTrails: 3",
            'id: "collect-evidence"',
            'id: "inspect-evidence"',
            'id: "trace-marine"',
            'type: "marine"',
            'id: "confirm-source"',
            '"water_sample"',
            '"soil_sample"',
            '"pollution_evidence"',
            "passingScore: 860",
        ):
            self.assertIn(sym, m5_src)

        self.assertIn("Tidal Pool Oil Sheen Sample", levels_src)
        self.assertIn('id: "level-6"', levels_src)

    def test_tidal_tracking_wired_through_stats_mission_and_modal(self) -> None:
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

        self.assertIn("minMarineTrails", schema_src)
        for sym in (
            "targetMarineTrails",
            "highTideActions",
            "tidalEnabled",
            'obj.type === "marine"',
        ):
            self.assertIn(sym, stats_src)
        self.assertIn("targetMarineTrails:", base_src)
        self.assertIn("tideSnapshot:", mgr_src)
        for sym in (
            "tidalBonus",
            "marineSatisfied",
            "tidalSummary",
            "insufficient-marine",
        ):
            self.assertIn(sym, mm_src)
        for sym in ("summary.tidalBonus", "summary.tidalSummary"):
            self.assertIn(sym, comp_src)


if __name__ == "__main__":
    unittest.main()
