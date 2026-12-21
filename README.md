# G0500: Pollution Detective

A six-level 2D environmental investigation game built with **HTML5 Canvas 2D**, **ES6 Modules**, and **CSS3**, served locally with a zero-dependency **Python 3.12** development server.

## Project Status

- **Current Phase:** Phase 35 — Animations and Visual Polish (Player Scarf & Scanner Pulses, Tree Sway, Chimney Smoke, Flowing Water Shimmer, Pollution Fumes & Transitions)
- **Gameplay Status:** Six dedicated per-level mission configuration modules (`src/data/missions/level1Mission.js`–`level6Mission.js`) defining distinct environments, objectives, pollution sources, evidence, hazards, and difficulty scaling, coordinated by `MissionManager` with rank evaluation and automatic next-level unlocking.

## Architecture Principles

- **Strict UI / Gameplay Separation:** Gameplay systems (`engine`, `player`, `environments`, `levels`, `mechanics`, `pollution`, `evidence`) never manipulate the DOM. All UI updates flow through `EventBus` snapshots into `src/ui/`, and user interactions dispatch intent callbacks.
- **Central Configuration:** `src/core/config.js` holds `GAME_CONFIG`, `GAME_STATES`, and `EVENTS` (re-exported via `src/core/constants.js`).
- **Central Six-Level Management:** `src/data/levelsData.js`, `LevelRegistry`, `BaseLevel`, and `LevelManager` handle all six levels without duplicating level lifecycle code.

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
│   ├── assets/         # AssetLoader and SpriteRegistry (images & sprites)
│   ├── audio/          # AudioManager (SFX, ambient, mute state)
│   ├── core/           # Central config.js and constants.js
│   ├── data/           # Declarative data for all 6 levels
│   ├── engine/         # GameEngine, EventBus, InputManager, SceneManager
│   ├── entities/       # BaseEntity spatial base class
│   ├── environments/   # EnvironmentZone and EnvironmentRenderer
│   ├── evidence/       # EvidenceItem and EvidenceSystem
│   ├── levels/         # BaseLevel, LevelRegistry, LevelManager
│   ├── mechanics/      # InteractionSystem and InvestigationTimer
│   ├── player/         # PlayerState and PlayerController
│   ├── pollution/      # PollutantRegistry and PollutionSystem
│   ├── storage/        # ProgressSchema and SaveManager
│   ├── systems/        # Reserved for cross-cutting systems
│   ├── ui/             # UIManager, HUDComponent, LevelSelectComponent, CasePanelComponent
│   ├── utils/          # Reusable math, logger, and validation utilities
│   └── main.js         # Application composition root
├── styles/
│   └── main.css        # Viewport layout and HUD/selector styling
├── tests/
│   ├── test_setup.py
│   └── test_architecture.py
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

### Run Verification Tests

```powershell
python -m unittest discover -s tests -v
```
