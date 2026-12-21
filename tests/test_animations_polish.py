"""Phase 35 Animations and Visual Polish tests across player, water, pollution, weather, and transitions."""

from __future__ import annotations

import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestAnimationsAndVisualPolish(unittest.TestCase):
    """Verify player animations, flowing water sparkles, chimney smoke, pollution fumes, weather, and transitions."""

    def test_player_and_obstacle_animations_present(self) -> None:
        sprite_src = (PROJECT_ROOT / "src" / "player" / "DetectiveSprite.js").read_text(
            encoding="utf-8"
        )
        ctrl_src = (PROJECT_ROOT / "src" / "player" / "PlayerController.js").read_text(
            encoding="utf-8"
        )
        obs_src = (PROJECT_ROOT / "src" / "environments" / "ObstacleRenderer.js").read_text(
            encoding="utf-8"
        )
        lm_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")

        self.assertIn("scarfWave", sprite_src)
        self.assertIn("scanTimer", sprite_src)
        self.assertIn("triggerScanAnimation", ctrl_src)
        self.assertIn("triggerScanAnimation", lm_src)
        self.assertIn("swayAngle", obs_src)
        self.assertIn("dripPhase", obs_src)

    def test_water_pollution_weather_and_transitions_present(self) -> None:
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )
        park_src = (PROJECT_ROOT / "src" / "environments" / "NatureParkRenderer.js").read_text(
            encoding="utf-8"
        )
        eco_src = (PROJECT_ROOT / "src" / "environments" / "EcosystemRenderer.js").read_text(
            encoding="utf-8"
        )
        css_src = (PROJECT_ROOT / "styles" / "components.css").read_text(encoding="utf-8")

        self.assertIn("_renderLevelTransitionFade", env_src)
        self.assertIn("stormHaze", env_src)
        self.assertIn("bubbleCount", env_src)
        self.assertIn("glint", park_src.lower())
        self.assertIn("sparkles", eco_src.lower())
        self.assertIn(".pd-map-overlay.is-open .pd-screen-card", css_src)


if __name__ == "__main__":
    unittest.main()
