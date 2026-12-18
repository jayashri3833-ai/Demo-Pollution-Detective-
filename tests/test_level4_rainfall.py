"""Phase 25 Level 4 Rainfall, Fertilizer/Pesticide Runoff, and Weather Flow tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel4RainfallMechanics(unittest.TestCase):
    """Verify WeatherRunoffSystem, Level 4 weather cycle, fertilizer/pesticide runoff, and flow scaling."""

    def test_weather_runoff_system_exists_and_serves(self) -> None:
        rel = "src/mechanics/WeatherRunoffSystem.js"
        self.assertTrue((PROJECT_ROOT / rel).is_file(), f"Missing {rel}")

        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            url = f"http://127.0.0.1:{port}/{rel}"
            with urllib.request.urlopen(url, timeout=5) as response:
                self.assertEqual(response.status, 200)
                self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_weather_runoff_system_implements_cycles_and_dynamic_zones(self) -> None:
        sys_src = (PROJECT_ROOT / "src" / "mechanics" / "WeatherRunoffSystem.js").read_text(
            encoding="utf-8"
        )
        const_src = (PROJECT_ROOT / "src" / "core" / "constants.js").read_text(encoding="utf-8")

        self.assertIn('WEATHER_UPDATED: "weather:updated"', const_src)
        for sym in (
            "export class WeatherRunoffSystem",
            "configureForLevel(",
            "setWeatherPhase(",
            "getActiveRunoffZones(",
            "getEffectivePollutionZones(",
            "fertilizerRunoffRate",
            "pesticideRunoffRate",
            "flowMultiplier",
            "EVENTS.WEATHER_UPDATED",
        ):
            self.assertIn(sym, sys_src)

    def test_level4_mission_and_renderers_wire_rainfall_and_runoff(self) -> None:
        m4_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level4Mission.js").read_text(
            encoding="utf-8"
        )
        ag_src = (PROJECT_ROOT / "src" / "environments" / "AgriculturalRenderer.js").read_text(
            encoding="utf-8"
        )
        env_src = (PROJECT_ROOT / "src" / "environments" / "EnvironmentRenderer.js").read_text(
            encoding="utf-8"
        )
        base_src = (PROJECT_ROOT / "src" / "levels" / "BaseLevel.js").read_text(encoding="utf-8")
        hud_src = (PROJECT_ROOT / "src" / "ui" / "HUDComponent.js").read_text(encoding="utf-8")

        for sym in (
            "WEATHER_RUNOFF",
            "l4-runoff-fert-1",
            "l4-runoff-pest-1",
            "l4-trail-pesticide",
            "l4-src-false-2",
            "minEvidenceToConfirm: 3",
            "falseLeadScoreDelta: -25",
        ):
            self.assertIn(sym, m4_src)

        self.assertIn("_renderRunoffStreams", ag_src)
        self.assertIn("_renderRainfallOverlay", env_src)
        self.assertIn("weatherRunoffSystem", base_src)
        self.assertIn("renderWeather", hud_src)


if __name__ == "__main__":
    unittest.main()
