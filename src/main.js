import { AssetLoader } from "./assets/AssetLoader.js";
import { AudioManager } from "./audio/AudioManager.js";
import { EVENTS, GAME_CONFIG, GAME_STATES, SCREENS } from "./core/config.js";
import { CanvasRenderer } from "./engine/CanvasRenderer.js";
import { EventBus } from "./engine/EventBus.js";
import { GameEngine } from "./engine/GameEngine.js";
import { InputManager } from "./engine/InputManager.js";
import { SceneManager } from "./engine/SceneManager.js";
import { ViewportScaler } from "./engine/ViewportScaler.js";
import { EnvironmentRenderer } from "./environments/EnvironmentRenderer.js";
import { MenuBackgroundScene } from "./environments/MenuBackgroundScene.js";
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
export function createApplication({ doc = document, win = typeof window !== "undefined" ? window : null } = {}) {
  const logger = createLogger("App", true);
  const { canvas, context, config } = initializeShell(doc);

  const eventBus = new EventBus();
  const assetLoader = new AssetLoader();
  const audioManager = new AudioManager(eventBus);
  const saveManager = new SaveManager({ eventBus });
  const viewportScaler = new ViewportScaler({
    canvas,
    container: doc.getElementById("game-root"),
    eventBus,
    targetWindow: win,
  });
  const canvasRenderer = new CanvasRenderer({
    canvas,
    context,
    viewportScaler,
  });
  const inputManager = new InputManager(canvas, win, viewportScaler);
  const sceneManager = new SceneManager();

  const pollutionSystem = new PollutionSystem(eventBus);
  const evidenceSystem = new EvidenceSystem(eventBus);
  const environmentRenderer = new EnvironmentRenderer();
  const menuBackgroundScene = new MenuBackgroundScene();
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

  sceneManager.register("menu", menuBackgroundScene);
  sceneManager.register("investigation", {
    enter() {},
    update(dt) {
      levelManager.update(dt);
    },
    render(ctx) {
      levelManager.render(ctx);
    },
    exit() {},
  });

  const engine = new GameEngine({
    canvas,
    context,
    eventBus,
    inputManager,
    levelManager,
    sceneManager,
    viewportScaler,
    canvasRenderer,
    targetDocument: doc,
  });

  let currentScreen = SCREENS.MAIN_MENU;
  let isMapOpen = false;
  let isNotebookOpen = false;

  const setNotebookOpen = (open) => {
    const nextOpen = currentScreen === SCREENS.INVESTIGATION ? Boolean(open) : false;
    if (isNotebookOpen === nextOpen) return;
    if (nextOpen && isMapOpen) setMapOpen(false);
    isNotebookOpen = nextOpen;
    if (currentScreen === SCREENS.INVESTIGATION) {
      engine.setState(isNotebookOpen || isMapOpen ? GAME_STATES.PAUSED : GAME_STATES.INVESTIGATING);
    }
    eventBus.emit(EVENTS.NOTEBOOK_TOGGLED, { open: isNotebookOpen });
  };

  const setMapOpen = (open) => {
    const nextOpen = currentScreen === SCREENS.INVESTIGATION ? Boolean(open) : false;
    if (isMapOpen === nextOpen) return;
    if (nextOpen && isNotebookOpen) setNotebookOpen(false);
    isMapOpen = nextOpen;
    if (currentScreen === SCREENS.INVESTIGATION) {
      engine.setState(isMapOpen || isNotebookOpen ? GAME_STATES.PAUSED : GAME_STATES.INVESTIGATING);
    }
    eventBus.emit(EVENTS.MAP_TOGGLED, {
      open: isMapOpen,
      map: levelManager.getMapSnapshot(),
    });
  };

  const navigateToScreen = (nextScreen) => {
    if (isMapOpen && nextScreen !== SCREENS.INVESTIGATION) {
      setMapOpen(false);
    }
    if (isNotebookOpen && nextScreen !== SCREENS.INVESTIGATION) {
      setNotebookOpen(false);
    }
    currentScreen = nextScreen;
    if (nextScreen === SCREENS.INVESTIGATION) {
      sceneManager.transitionTo("investigation");
      engine.setState(GAME_STATES.INVESTIGATING);
    } else {
      sceneManager.transitionTo("menu");
      engine.setState(GAME_STATES.READY);
    }

    eventBus.emit(EVENTS.SCREEN_CHANGED, {
      currentScreen,
      levels: levelManager.getAllLevelSummaries(),
    });
    viewportScaler.resize();
  };

  const launchLevel = (levelId) => {
    eventBus.emit(EVENTS.UI_LEVEL_SELECTED, { levelId });
    const loaded = levelManager.loadLevel(levelId, { respectLock: true });
    if (!loaded) {
      return false;
    }
    const progress = saveManager.load();
    saveManager.save({ ...progress, currentLevelId: levelId });
    navigateToScreen(SCREENS.INVESTIGATION);
    return true;
  };

  const emitSettingsSnapshot = () => {
    const progress = saveManager.load();
    eventBus.emit(EVENTS.SETTINGS_UPDATED, {
      muted: audioManager.isMuted(),
      reducedMotion: Boolean(progress.reducedMotion),
    });
  };

  const uiManager = new UIManager({
    doc,
    eventBus,
    onSelectLevel: (levelId) => {
      eventBus.emit(EVENTS.UI_LEVEL_SELECTED, { levelId });
      levelManager.loadLevel(levelId);
    },
    onLaunchLevel: launchLevel,
    onToggleMute: () => {
      const muted = audioManager.toggleMuted();
      const progress = saveManager.load();
      saveManager.save({ ...progress, muted });
      emitSettingsSnapshot();
    },
    onScanTrace: () => {
      if (currentScreen !== SCREENS.INVESTIGATION || isMapOpen || isNotebookOpen) return null;
      return levelManager.investigateNearby();
    },
    onInspectEvidence: (itemId) => {
      return levelManager.inspectEvidence(itemId);
    },
    onToggleNotebook: (forceState) => {
      if (currentScreen !== SCREENS.INVESTIGATION) return;
      const target = typeof forceState === "boolean" ? forceState : !isNotebookOpen;
      setNotebookOpen(target);
    },
    onToggleMap: (forceState) => {
      if (currentScreen !== SCREENS.INVESTIGATION) return;
      const target = typeof forceState === "boolean" ? forceState : !isMapOpen;
      setMapOpen(target);
    },
    onSetWaypoint: (x, y, label) => {
      levelManager.explorationSystem.setWaypoint(x, y, label);
    },
    onClearWaypoint: () => {
      levelManager.explorationSystem.clearWaypoint();
    },
    onRetryLevel: (levelId) => {
      launchLevel(levelId);
    },
    onCloseOutcome: () => {
      if (currentScreen === SCREENS.INVESTIGATION) {
        engine.setState(GAME_STATES.INVESTIGATING);
      }
    },
    onDismissTutorial: () => {
      levelManager.dismissTutorial();
    },
    onReopenTutorial: () => {
      levelManager.reopenTutorial();
    },
    onToggleReducedMotion: () => {
      const progress = saveManager.load();
      const reducedMotion = !progress.reducedMotion;
      saveManager.save({ ...progress, reducedMotion });
      menuBackgroundScene.setReducedMotion(reducedMotion);
      levelManager.setReducedMotion(reducedMotion);
      emitSettingsSnapshot();
    },
    onResetProgress: () => {
      const resetState = saveManager.reset();
      audioManager.setMuted(Boolean(resetState.muted));
      menuBackgroundScene.setReducedMotion(Boolean(resetState.reducedMotion));
      levelManager.setReducedMotion(Boolean(resetState.reducedMotion));
      levelManager.loadLevel("level-1");
      emitSettingsSnapshot();
      eventBus.emit(EVENTS.SCREEN_CHANGED, {
        currentScreen,
        levels: levelManager.getAllLevelSummaries(),
      });
    },
    onNavigateScreen: navigateToScreen,
    onExitGame: () => {
      if (win && win.opener && typeof win.close === "function") {
        win.close();
      }
      navigateToScreen(SCREENS.EXIT_CONFIRM);
    },
  });

  eventBus.on(EVENTS.MISSION_COMPLETED, () => {
    if (currentScreen === SCREENS.INVESTIGATION) {
      engine.setState(GAME_STATES.CASE_REVIEW);
    }
    eventBus.emit(EVENTS.SCREEN_CHANGED, {
      currentScreen,
      levels: levelManager.getAllLevelSummaries(),
    });
  });

  eventBus.on(EVENTS.MISSION_FAILED, () => {
    if (currentScreen === SCREENS.INVESTIGATION) {
      engine.setState(GAME_STATES.CASE_REVIEW);
    }
  });

  const handleKeyDown = (event) => {
    if (event.code === "KeyM" && !event.repeat && currentScreen === SCREENS.INVESTIGATION) {
      setMapOpen(!isMapOpen);
      return;
    }
    if (event.code === "KeyN" && !event.repeat && currentScreen === SCREENS.INVESTIGATION) {
      setNotebookOpen(!isNotebookOpen);
      return;
    }
    if (
      (event.code === "KeyE" || event.code === "Space") &&
      !event.repeat &&
      currentScreen === SCREENS.INVESTIGATION &&
      !isMapOpen &&
      !isNotebookOpen
    ) {
      if (typeof event.preventDefault === "function") event.preventDefault();
      levelManager.investigateNearby();
      return;
    }
    if (event.key !== "Escape") return;
    if (isMapOpen) {
      setMapOpen(false);
      return;
    }
    if (isNotebookOpen) {
      setNotebookOpen(false);
      return;
    }
    if (currentScreen !== SCREENS.MAIN_MENU) {
      navigateToScreen(SCREENS.MAIN_MENU);
    }
  };

  if (win) {
    win.addEventListener("keydown", handleKeyDown);
  }

  uiManager.mount();

  const savedProgress = saveManager.load();
  audioManager.setMuted(Boolean(savedProgress.muted));
  menuBackgroundScene.setReducedMotion(Boolean(savedProgress.reducedMotion));
  levelManager.setReducedMotion(Boolean(savedProgress.reducedMotion));

  const initialLevelId =
    levelRegistry.getById(savedProgress.currentLevelId) &&
    levelManager.isLevelUnlocked(savedProgress.currentLevelId)
      ? savedProgress.currentLevelId
      : "level-1";

  levelManager.loadLevel(initialLevelId);
  navigateToScreen(SCREENS.MAIN_MENU);
  emitSettingsSnapshot();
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
    viewportScaler,
    canvasRenderer,
    menuBackgroundScene,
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
    getCurrentScreen: () => currentScreen,
    isMapOpen: () => isMapOpen,
    isNotebookOpen: () => isNotebookOpen,
    setMapOpen,
    setNotebookOpen,
    navigateToScreen,
    destroy() {
      if (win) {
        win.removeEventListener("keydown", handleKeyDown);
      }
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
