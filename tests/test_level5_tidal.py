"""Phase 28 Level 5 Tidal Movement, Oil Spill Spreading, Marine Trails & Coastal Hazards tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel5TidalMechanics(unittest.TestCase):
    """Verify TidalSpillSystem, tidal cycles, spreading oil spills, trails, and coastal hazards."""

    def test_tidal_spill_system_exists_and_serves(self) -> None:
        rel = "src/mechanics/TidalSpillSystem.js"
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

    def test_tidal_spill_system_implements_cycles_and_spreading_spills(self) -> None:
        sys_src = (PROJECT_ROOT / "src" / "mechanics" / "TidalSpillSystem.js").read_text(
            encoding="utf-8"
        )
        const_src = (PROJECT_ROOT / "src" / "core" / "constants.js").read_text(encoding="utf-8")

        self.assertIn('TIDE_UPDATED: "tide:updated"', const_src)
        for sym in (
            "export class TidalSpillSystem",
            "configureForLevel(",
            "setTidePhase(",
            "getActiveSpills(",
            "getEffectivePollutionZones(",
            "shorelineShiftY",
            "spillSpread",
            "currentSpeed",
            "EVENTS.TIDE_UPDATED",
        ):
            self.assertIn(sym, sys_src)

    def test_level5_mission_and_renderers_wire_tidal_mechanics(self) -> None:
        m5_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level5Mission.js").read_text(
            encoding="utf-8"
        )
        coast_src = (PROJECT_ROOT / "src" / "environments" / "CoastalRenderer.js").read_text(
            encoding="utf-8"
        )
        base_src = (PROJECT_ROOT / "src" / "levels" / "BaseLevel.js").read_text(encoding="utf-8")
        hud_src = (PROJECT_ROOT / "src" / "ui" / "HUDComponent.js").read_text(encoding="utf-8")

        for sym in (
            "TIDAL_MECHANICS",
            "l5-spill-cove",
            "l5-spill-beach",
            "l5-trail-oil-beach",
            "l5-src-false-2",
            "minEvidenceToConfirm: 4",
            "falseLeadScoreDelta: -30",
            "l5-pz-5",
        ):
            self.assertIn(sym, m5_src)

        self.assertIn("_renderSpreadingOilSpills", coast_src)
        self.assertIn("tidalSpillSystem", base_src)
        self.assertIn("renderTide", hud_src)


if __name__ == "__main__":
    unittest.main()
