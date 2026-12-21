"""Phase 32 Level 6 final mission (multi-source scoring & environmental investigation report) tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel6FinalMission(unittest.TestCase):
    """Verify Level 6 final mission scoring, campaign summary, and environmental report."""

    def test_mission_manager_builds_multi_source_bonus_and_investigation_report(self) -> None:
        mm_src = (PROJECT_ROOT / "src" / "levels" / "MissionManager.js").read_text(encoding="utf-8")
        level6_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level6Mission.js").read_text(
            encoding="utf-8"
        )

        for sym in (
            "multiSourceBonus",
            "_buildInvestigationReport",
            "campaignSummary",
            "totalCampaignScore",
            "remediationActions",
            "isFinalMission",
        ):
            self.assertIn(sym, mm_src)

        self.assertIn("reportTemplate:", level6_src)
        self.assertIn("remediationActions:", level6_src)

    def test_completion_modal_and_ui_render_investigation_report(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        ui_src = (PROJECT_ROOT / "src" / "ui" / "MissionCompleteComponent.js").read_text(
            encoding="utf-8"
        )

        self.assertIn('data-mission="report"', html)
        self.assertIn("_renderInvestigationReport", ui_src)
        self.assertIn("Final Environmental Investigation Report", ui_src)


if __name__ == "__main__":
    unittest.main()
