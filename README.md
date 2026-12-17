# G0500: Pollution Detective

A six-level 2D environmental investigation game built with **HTML5 Canvas 2D**, **ES6 Modules**, and **CSS3**, served locally with a zero-dependency **Python 3.12** development server.

## Project Status

- **Current Phase:** Phase 01 — Project Analysis and Setup
- **Gameplay Status:** Environment and modular architecture initialized; game features are intentionally deferred to subsequent phases.

## Architecture Overview

Because the local environment provides Python 3.12 without Node.js or Pygame pre-installed, the project uses a zero-build, browser-native 2D game stack:

- **Rendering & Loop:** HTML5 `<canvas>` (1280×720 base resolution) + ES6 Modules (`src/`)
- **UI & Overlays:** Semantic HTML5 + CSS3 (`index.html`, `styles/main.css`) for HUD, evidence inspection, lab analysis, and case-file panels
- **Local Dev Server:** Python 3.12 `http.server` wrapper (`scripts/dev_server.py`) with proper ES module MIME types and no-cache headers
- **Verification:** Python `unittest` suite (`tests/test_setup.py`)

## Directory Structure

```text
.
├── assets/
│   ├── audio/          # Sound effects and ambient tracks
│   ├── sprites/        # Character, NPC, and clue sprites
│   ├── tiles/          # Environment tilesets across 6 levels
│   └── ui/             # Icons, badges, and case-file graphics
├── docs/
│   └── PHASE_01_ANALYSIS.md
├── scripts/
│   └── dev_server.py   # Zero-dependency local HTTP dev server
├── src/
│   ├── core/           # Global constants, config, game state container
│   ├── data/           # Level definitions, clue schemas, pollutant data
│   ├── engine/         # Game loop, asset loader, input, scene manager
│   ├── entities/       # Detective, NPCs, interactive hotspots, clues
│   ├── levels/         # Six environmental investigation case levels
│   ├── systems/        # Evidence locker, lab analysis, deduction, audio
│   ├── ui/             # HUD, dialogue box, notebook, case-closure screens
│   └── main.js         # Application entry point
├── styles/
│   └── main.css        # Viewport layout and base UI styling
├── tests/
│   └── test_setup.py   # Phase 01 setup & server smoke tests
├── .editorconfig
├── .gitignore
└── index.html
```

## Getting Started

### Run the Development Server

```powershell
python scripts/dev_server.py --port 8000
```

Then open `http://127.0.0.1:8000/` in your browser.

### Run Setup Verification Tests

```powershell
python -m unittest discover -s tests -v
```
