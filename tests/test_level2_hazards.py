"""Phase 19 Level 2 completing hazards, multiple trails, misleading routes, and challenges tests."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel2CompletingHazards(unittest.TestCase):
    """Verify Level 2 multiple pollution trails, misleading routes, steam vents, and proof locks."""

    def test_level2_mission_declares_multiple_trails_decoys_zones_and_vents(self) -> None:
        m2_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level2Mission.js").read_text(
            encoding="utf-8"
        )
        for token in (
            "l2-trail-branch",
            "l2-trail-false-2",
            "l2-src-false-2",
            "l2-pz-4",
            "l2-pz-5",
            "STEAM_VENT_HAZARDS",
            "minEvidenceToConfirm: 3",
            "falseLeadScoreDelta: -25",
        ):
            self.assertIn(token, m2_src)

    def test_systems_support_dynamic_vents_evidence_lock_and_false_lead_penalty(self) -> None:
        stats_src = (PROJECT_ROOT / "src" / "mechanics" / "GameplayStatsSystem.js").read_text(
            encoding="utf-8"
        )
        det_src = (PROJECT_ROOT / "src" / "mechanics" / "PollutionDetectionSystem.js").read_text(
            encoding="utf-8"
        )
        ind_src = (PROJECT_ROOT / "src" / "environments" / "IndustrialRenderer.js").read_text(
            encoding="utf-8"
        )
        lm_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")

        self.assertIn("dynamicHazards", stats_src)
        self.assertIn("_minEvidenceToConfirm", det_src)
        self.assertIn("Lab Proof Required", det_src)
        self.assertIn("_renderSteamVents", ind_src)
        self.assertIn("falseLeadScoreDelta", lm_src)


if __name__ == "__main__":
    unittest.main()
