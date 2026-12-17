"""Phase 02 modular architecture verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import re
import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_ROOT = PROJECT_ROOT / "src"

IMPORT_PATTERN = re.compile(r"""(?:import|export)\s+[^'"]*?from\s+['"]([^'"]+)['"]""")
NAMED_IMPORT_PATTERN = re.compile(r"""import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]""")
EXPORT_DECL_PATTERN = re.compile(r"""export\s+(?:class|function|const|let|var)\s+([A-Za-z0-9_]+)""")
EXPORT_LIST_PATTERN = re.compile(r"""export\s*\{([^}]+)\}""")


class TestGameArchitecture(unittest.TestCase):
    """Verify modular folder layout, import resolution, UI separation, and 6-level structure."""

    def test_phase_02_modular_directories_and_files_exist(self) -> None:
        expected_modules = [
            "src/core/config.js",
            "src/core/constants.js",
            "src/engine/GameEngine.js",
            "src/engine/EventBus.js",
            "src/engine/InputManager.js",
            "src/engine/SceneManager.js",
            "src/player/PlayerState.js",
            "src/player/PlayerController.js",
            "src/environments/EnvironmentZone.js",
            "src/environments/EnvironmentRenderer.js",
            "src/levels/BaseLevel.js",
            "src/levels/LevelRegistry.js",
            "src/levels/LevelManager.js",
            "src/data/levelsData.js",
            "src/mechanics/InteractionSystem.js",
            "src/mechanics/InvestigationTimer.js",
            "src/pollution/PollutantRegistry.js",
            "src/pollution/PollutionSystem.js",
            "src/evidence/EvidenceItem.js",
            "src/evidence/EvidenceSystem.js",
            "src/ui/UIManager.js",
            "src/ui/HUDComponent.js",
            "src/ui/LevelSelectComponent.js",
            "src/ui/CasePanelComponent.js",
            "src/audio/AudioManager.js",
            "src/assets/AssetLoader.js",
            "src/assets/SpriteRegistry.js",
            "src/utils/math.js",
            "src/utils/logger.js",
            "src/utils/validation.js",
            "src/storage/ProgressSchema.js",
            "src/storage/SaveManager.js",
            "src/entities/BaseEntity.js",
            "src/main.js",
        ]
        for rel_path in expected_modules:
            path = PROJECT_ROOT / rel_path
            self.assertTrue(path.is_file(), f"Missing architecture module: {rel_path}")

    def test_all_es_module_imports_resolve_to_existing_files(self) -> None:
        js_files = list(SRC_ROOT.rglob("*.js"))
        self.assertGreater(len(js_files), 20)

        for js_file in js_files:
            content = js_file.read_text(encoding="utf-8")
            for spec in IMPORT_PATTERN.findall(content):
                if spec.startswith("."):
                    target = (js_file.parent / spec).resolve()
                    self.assertTrue(
                        target.is_file(),
                        f"Broken relative import '{spec}' in {js_file.relative_to(PROJECT_ROOT)}",
                    )

    def test_all_named_imports_match_target_exports(self) -> None:
        for js_file in SRC_ROOT.rglob("*.js"):
            content = js_file.read_text(encoding="utf-8")
            for names_raw, spec in NAMED_IMPORT_PATTERN.findall(content):
                if not spec.startswith("."):
                    continue
                target = (js_file.parent / spec).resolve()
                target_text = target.read_text(encoding="utf-8")
                exported = set(EXPORT_DECL_PATTERN.findall(target_text))
                for list_raw in EXPORT_LIST_PATTERN.findall(target_text):
                    for part in list_raw.split(","):
                        alias = part.strip().split(" as ")[-1].strip()
                        if alias:
                            exported.add(alias)
                for imported_raw in names_raw.split(","):
                    symbol = imported_raw.strip().split(" as ")[0].strip()
                    if symbol:
                        self.assertIn(
                            symbol,
                            exported,
                            f"Missing export '{symbol}' in {target.relative_to(PROJECT_ROOT)} imported by {js_file.relative_to(PROJECT_ROOT)}",
                        )

    def test_ui_layer_does_not_import_gameplay_or_storage_modules(self) -> None:
        forbidden_segments = (
            "/player/",
            "/environments/",
            "/levels/",
            "/mechanics/",
            "/pollution/",
            "/evidence/",
            "/storage/",
        )
        ui_files = list((SRC_ROOT / "ui").glob("*.js"))
        self.assertGreater(len(ui_files), 0)

        for ui_file in ui_files:
            content = ui_file.read_text(encoding="utf-8")
            for spec in IMPORT_PATTERN.findall(content):
                for segment in forbidden_segments:
                    self.assertNotIn(
                        segment,
                        spec,
                        f"UI module {ui_file.name} must stay decoupled from '{segment}' (found '{spec}')",
                    )

    def test_six_levels_defined_in_central_data(self) -> None:
        levels_text = (SRC_ROOT / "data" / "levelsData.js").read_text(encoding="utf-8")
        for num in range(1, 7):
            self.assertIn(f'id: "level-{num}"', levels_text)
            self.assertIn(f"number: {num}", levels_text)

    def test_dev_server_serves_all_js_modules(self) -> None:
        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for js_file in SRC_ROOT.rglob("*.js"):
                rel_url = "/" + js_file.relative_to(PROJECT_ROOT).as_posix()
                url = f"http://127.0.0.1:{port}{rel_url}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200, f"Failed serving {rel_url}")
                    self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
