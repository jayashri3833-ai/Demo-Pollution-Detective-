"""Phase 22 Level 3 Drainage Network verification tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestLevel3DrainageNetwork(unittest.TestCase):
    """Verify DrainageNetworkSystem, interconnected routes, junctions, and Level 3 multi-path flow."""

    def test_drainage_network_system_exists_and_serves(self) -> None:
        rel = "src/mechanics/DrainageNetworkSystem.js"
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

    def test_drainage_network_system_implements_junction_and_flow_tracking(self) -> None:
        sys_src = (PROJECT_ROOT / "src" / "mechanics" / "DrainageNetworkSystem.js").read_text(
            encoding="utf-8"
        )
        const_src = (PROJECT_ROOT / "src" / "core" / "constants.js").read_text(encoding="utf-8")

        self.assertIn('DRAINAGE_UPDATED: "drainage:updated"', const_src)
        for sym in (
            "export class DrainageNetworkSystem",
            "configureForLevel(",
            "updateProximity(",
            "inspectNearbyJunction(",
            "getSnapshot(",
            "EVENTS.DRAINAGE_UPDATED",
        ):
            self.assertIn(sym, sys_src)

    def test_level3_mission_declares_interconnected_network_and_paths(self) -> None:
        m3_src = (PROJECT_ROOT / "src" / "data" / "missions" / "level3Mission.js").read_text(
            encoding="utf-8"
        )
        for sym in (
            "DRAINAGE_NETWORK",
            "l3-trail-east-branch",
            "l3-trail-false-2",
            "l3-src-false-2",
            "minEvidenceToConfirm: 3",
            "falseLeadScoreDelta: -25",
            "l3-pz-5",
        ):
            self.assertIn(sym, m3_src)

    def test_drainage_network_wired_into_level_renderer_and_map(self) -> None:
        base_src = (PROJECT_ROOT / "src" / "levels" / "BaseLevel.js").read_text(encoding="utf-8")
        mgr_src = (PROJECT_ROOT / "src" / "levels" / "LevelManager.js").read_text(encoding="utf-8")
        urb_src = (PROJECT_ROOT / "src" / "environments" / "UrbanRenderer.js").read_text(
            encoding="utf-8"
        )
        map_src = (PROJECT_ROOT / "src" / "ui" / "EnvironmentalMapComponent.js").read_text(
            encoding="utf-8"
        )

        self.assertIn("DrainageNetworkSystem", base_src)
        self.assertIn("drainageNetworkSystem", mgr_src)
        self.assertIn("drainageNetwork", urb_src)
        self.assertIn("drainageNetwork", map_src)


if __name__ == "__main__":
    unittest.main()
