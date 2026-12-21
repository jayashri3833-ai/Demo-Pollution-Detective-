"""Build script preparing a clean static production bundle in dist/ for Vercel."""

from __future__ import annotations

import json
import os
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = PROJECT_ROOT / "dist"
IMPORT_RE = re.compile(r"""(?:import|export)\s+[^'"]*?from\s+['"]([^'"]+)['"]""")


def validate_es_imports(src_root: Path) -> int:
    """Verify every relative ES module import resolves to an existing file."""
    count = 0
    for js_file in src_root.rglob("*.js"):
        text = js_file.read_text(encoding="utf-8")
        for rel in IMPORT_RE.findall(text):
            if rel.startswith("."):
                target = (js_file.parent / rel).resolve()
                if not target.is_file():
                    raise FileNotFoundError(f"Broken ES import '{rel}' in {js_file}")
                count += 1
    return count


def build_dist(output_dir: Path = DIST_DIR) -> dict:
    """Assemble and validate static production assets in dist/."""
    import_count = validate_es_imports(PROJECT_ROOT / "src")

    if output_dir.exists():
        shutil.rmtree(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    shutil.copy2(PROJECT_ROOT / "index.html", output_dir / "index.html")
    for folder in ("src", "styles", "assets"):
        shutil.copytree(PROJECT_ROOT / folder, output_dir / folder)

    file_count = sum(1 for p in output_dir.rglob("*") if p.is_file())
    manifest = {
        "project": "G0500: Pollution Detective",
        "phase": "PHASE_37_FINAL_PRODUCTION",
        "validatedImports": import_count,
        "bundledFiles": file_count,
        "builtAt": datetime.now(timezone.utc).isoformat(),
    }
    (output_dir / "build-manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )
    return manifest


if __name__ == "__main__":
    result = build_dist()
    print(json.dumps(result, indent=2))
