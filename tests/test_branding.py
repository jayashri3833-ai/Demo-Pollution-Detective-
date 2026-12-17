"""Phase 03 branding and visual design verification tests for G0500: Pollution Detective."""

from __future__ import annotations

import threading
import unittest
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestBrandingAndVisualDesign(unittest.TestCase):
    """Verify logo SVG, nature palette tokens, reusable UI styles, and 6-level visual consistency."""

    def test_logo_svg_exists_and_is_valid_xml(self) -> None:
        logo_path = PROJECT_ROOT / "assets" / "ui" / "logo.svg"
        self.assertTrue(logo_path.is_file(), "Missing bespoke logo SVG at assets/ui/logo.svg")
        tree = ET.fromstring(logo_path.read_text(encoding="utf-8"))
        self.assertTrue(tree.tag.endswith("svg"))

    def test_index_html_uses_logo_and_reusable_component_classes(self) -> None:
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="assets/ui/logo.svg"', html)
        self.assertIn('src="assets/ui/logo.svg"', html)
        for cls in ("pd-panel", "pd-brand-lockup", "pd-pill", "pd-btn", "game-bezel"):
            self.assertIn(cls, html)

    def test_design_tokens_and_reusable_components_stylesheets_exist(self) -> None:
        tokens_css = (PROJECT_ROOT / "styles" / "tokens.css").read_text(encoding="utf-8")
        components_css = (PROJECT_ROOT / "styles" / "components.css").read_text(encoding="utf-8")
        main_css = (PROJECT_ROOT / "styles" / "main.css").read_text(encoding="utf-8")

        self.assertIn("--pd-green-deep", tokens_css)
        self.assertIn("--pd-blue-river", tokens_css)
        self.assertIn("--pd-font-display", tokens_css)

        for selector in (".pd-panel", ".pd-card", ".pd-btn", ".pd-badge", ".pd-pill", ".pd-case-card"):
            self.assertIn(selector, components_css)

        self.assertIn('./tokens.css', main_css)
        self.assertIn('./components.css', main_css)

    def test_shared_js_theme_and_six_level_palettes_are_consistent(self) -> None:
        theme_js = (PROJECT_ROOT / "src" / "core" / "theme.js").read_text(encoding="utf-8")
        self.assertIn("BRAND_THEME", theme_js)
        self.assertIn("forestMid", theme_js)
        self.assertIn("riverBlue", theme_js)

        levels_js = (PROJECT_ROOT / "src" / "data" / "levelsData.js").read_text(encoding="utf-8")
        for key in ("skyTop", "skyBottom", "horizonMist", "farRidge", "treeLine", "ground", "waterTint", "accent"):
            self.assertEqual(
                levels_js.count(f"{key}:"),
                6,
                f"Expected all 6 levels to declare palette key '{key}'",
            )

    def test_dev_server_serves_branding_assets_with_correct_mime_types(self) -> None:
        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            endpoints = [
                ("/assets/ui/logo.svg", "image/svg+xml"),
                ("/styles/tokens.css", "text/css"),
                ("/styles/components.css", "text/css"),
                ("/src/core/theme.js", "application/javascript"),
            ]
            for route, expected_mime in endpoints:
                url = f"http://127.0.0.1:{port}{route}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn(expected_mime, response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
