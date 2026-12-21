"""Phase 34 Audio System (music, water/rain/industrial soundscapes, button/gameplay SFX, volume controls) tests."""

from __future__ import annotations

import threading
import unittest
import urllib.request
from pathlib import Path

from scripts.dev_server import create_server

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestAudioSystem(unittest.TestCase):
    """Verify Soundscapes, AudioManager channels, biome soundscapes, button SFX, and volume sliders."""

    def test_audio_modules_exist_and_serve(self) -> None:
        expected = [
            "src/audio/Soundscapes.js",
            "src/audio/AudioManager.js",
        ]
        server = create_server(host="127.0.0.1", port=0, directory=PROJECT_ROOT)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_address[1]
            for rel in expected:
                self.assertTrue((PROJECT_ROOT / rel).is_file())
                url = f"http://127.0.0.1:{port}/{rel}"
                with urllib.request.urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn("application/javascript", response.headers.get("Content-Type", ""))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_audio_tracks_environmental_layers_sfx_and_volumes_wired(self) -> None:
        sound_src = (PROJECT_ROOT / "src" / "audio" / "Soundscapes.js").read_text(encoding="utf-8")
        audio_src = (PROJECT_ROOT / "src" / "audio" / "AudioManager.js").read_text(encoding="utf-8")
        main_src = (PROJECT_ROOT / "src" / "main.js").read_text(encoding="utf-8")
        ui_src = (PROJECT_ROOT / "src" / "ui" / "UIManager.js").read_text(encoding="utf-8")
        html = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")

        for track in ("menu-theme", "nature-theme", "industrial-theme", "water", "rain", "industrial", "ui-click", "ui-hover"):
            self.assertIn(f'"{track}"', sound_src)

        for sym in ("setVolume(", "setEnvironmentLayers(", "applyLevelAudio(", "playSfx("):
            self.assertIn(sym, audio_src)

        for hook in ("onChangeVolume", "onPlayUiSfx", "EVENTS.WEATHER_UPDATED", "EVENTS.TIDE_UPDATED"):
            self.assertIn(hook, main_src)

        self.assertIn("ui-click", ui_src)
        self.assertIn("ui-hover", ui_src)

        for channel in ("master", "music", "ambient", "sfx"):
            self.assertIn(f'data-volume-slider="{channel}"', html)
            self.assertIn(f'data-volume-value="{channel}"', html)


if __name__ == "__main__":
    unittest.main()
