import { AssetLoader } from "./assets/AssetLoader.js";
import { AudioManager } from "./audio/AudioManager.js";
import { EVENTS, GAME_CONFIG } from "./core/config.js";
import { EventBus } from "./engine/EventBus.js";
import { GameEngine } from "./engine/GameEngine.js";
import { InputManager } from "./engine/InputManager.js";
import { SceneManager } from "./engine/SceneManager.js";
import { EnvironmentRenderer } from "./environments/EnvironmentRenderer.js";
import { EvidenceSystem } from "./evidence/EvidenceSystem.js";
import { LevelManager } from "./levels/LevelManager.js";
import { LevelRegistry } from "./levels/LevelRegistry.js";
import { InteractionSystem } from "./mechanics/InteractionSystem.js";
import { InvestigationTimer } from "./mechanics/InvestigationTimer.js";
import { PlayerController } from "./player/PlayerController.js";
import { PlayerState } from "./player/PlayerState.js";
import { PollutionSystem } from "./pollution/PollutionSystem.js";
import { SaveManager } from "./storage/SaveManager.js";
import { UIManager } from "./ui/UIManager.js";
import { createLogger } from "./utils/logger.js";

/**
 * Verifies canvas readiness and returns the 2D context.
 */
export function initializeShell(doc = document) {
  const canvas = doc.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Missing #game-canvas element in index.html");
  }

  canvas.width = GAME_CONFIG.canvasWidth;
  canvas.height = GAME_CONFIG.canvasHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("2D canvas context is unavailable");
  }

  return { canvas, context, config: GAME_CONFIG };
}

/**
 * Composes and boots the modular Pollution Detective application architecture.
 */
export function createApplication({ doc = document } = {}) {
  const logger = createLogger("App", true);
  const { canvas, context, config } = initializeShell(doc);

  const eventBus = new EventBus();
  const assetLoader = new AssetLoader();
  const audioManager = new AudioManager(eventBus);
  const saveManager = new SaveManager({ eventBus });
  const inputManager = new InputManager(canvas);
  const sceneManager = new SceneManager();

  const pollutionSystem = new PollutionSystem(eventBus);
  const evidenceSystem = new EvidenceSystem(eventBus);
  const environmentRenderer = new EnvironmentRenderer();
  const interactionSystem = new InteractionSystem();
  const investigationTimer = new InvestigationTimer();

  const playerState = new PlayerState();
  const playerController = new PlayerController({ playerState, inputManager });

  const levelRegistry = new LevelRegistry();
  const levelManager = new LevelManager({
    registry: levelRegistry,
    eventBus,
    saveManager,
    environmentRenderer,
    pollutionSystem,
    evidenceSystem,
    playerController,
  });

  const engine = new GameEngine({
    canvas,
    context,
    eventBus,
    inputManager,
    levelManager,
    sceneManager,
  });

  const uiManager = new UIManager({
    doc,
    eventBus,
    onSelectLevel: (levelId) => {
      eventBus.emit(EVENTS.UI_LEVEL_SELECTED, { levelId });
      levelManager.loadLevel(levelId);
    },
    onToggleMute: () => {
      const muted = audioManager.toggleMuted();
      const progress = saveManager.load();
      saveManager.save({ ...progress, muted });
    },
  });

  uiManager.mount();

  const savedProgress = saveManager.load();
  audioManager.setMuted(Boolean(savedProgress.muted));

  const initialLevelId = levelRegistry.getById(savedProgress.currentLevelId)
    ? savedProgress.currentLevelId
    : "level-1";

  levelManager.loadLevel(initialLevelId);
  engine.start();

  logger.info(
    `${config.title} (${config.phase}) initialized with ${levelRegistry.getCount()} levels.`
  );

  return {
    config,
    eventBus,
    assetLoader,
    audioManager,
    saveManager,
    inputManager,
    sceneManager,
    pollutionSystem,
    evidenceSystem,
    interactionSystem,
    investigationTimer,
    playerState,
    playerController,
    levelRegistry,
    levelManager,
    engine,
    uiManager,
    destroy() {
      engine.stop();
      uiManager.unmount();
      eventBus.clear();
    },
  };
}

if (typeof document !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    window.__G0500_APP__ = createApplication({ doc: document });
  });
}
