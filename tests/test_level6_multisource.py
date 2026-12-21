"""Phase 31 Level 6 multiple pollution sources, evidence types, and combined mechanics tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel6MultiSource(unittest.TestCase):
    """Verify Level 6 combines multiple interconnected true sources, evidence types, and mechanics."""

    def test_pollution_detection_supports_multiple_true_sources(self) -> None:
        src = (PROJECT_ROOT / "src" / "mechanics" / "PollutionDetectionSystem.js").read_text(
            encoding="utf-8"
        )
        hud_src = (PROJECT_ROOT / "src" / "ui" / "HUDComponent.js").read_text(encoding="utf-8")
        self.assertIn("confirmedSourcesCount", src)
        self.assertIn("totalTrueSources", src)
        self.assertIn("totalTrueSources", hud_src)

    def test_level6_combines_all_mechanics_evidence_types_and_three_sources(self) -> None:
        levels_src = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        mission_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level6Mission.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("targetEvidenceCount: 8", levels_src)
        for ev_id in ("l6-pt-1", "l6-pt-4", "l6-pt-6", "l6-pt-8"):
            self.assertIn(ev_id, levels_src)

        for sym in (
            "l6-src-farm",
            "l6-src-refinery",
            "DRAINAGE_NETWORK",
            "WEATHER_RUNOFF",
            "TIDAL_MECHANICS",
            "DYNAMIC_HAZARDS",
            "minEvidenceToConfirm: 6",
            "minDrainageJunctions: 3",
            "minRunoffTrails: 4",
            "minMarineTrails: 4",
        ):
            self.assertIn(sym, mission_src)


if __name__ == "__main__":
    unittest.main()
