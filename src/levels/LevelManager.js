import { EVENTS } from "../core/config.js";
import { Camera2D } from "../engine/Camera2D.js";
import { ExplorationSystem } from "../mechanics/ExplorationSystem.js";
import { DrainageNetworkSystem } from "../mechanics/DrainageNetworkSystem.js";
import { GameplayStatsSystem } from "../mechanics/GameplayStatsSystem.js";
import { InvestigationSystem } from "../mechanics/InvestigationSystem.js";
import { PollutionDetectionSystem } from "../mechanics/PollutionDetectionSystem.js";
import { TutorialSystem } from "../mechanics/TutorialSystem.js";
import { TidalSpillSystem } from "../mechanics/TidalSpillSystem.js";
import { WeatherRunoffSystem } from "../mechanics/WeatherRunoffSystem.js";
import { BaseLevel } from "./BaseLevel.js";
import { MissionManager } from "./MissionManager.js";

/**
 * Central level management coordinator handling loading, lock checks, switching, and progression state.
 */
export class LevelManager {
  constructor({
    registry,
    eventBus,
    saveManager,
    environmentRenderer,
    pollutionSystem,
    evidenceSystem,
    playerController,
    camera = new Camera2D(),
    explorationSystem = null,
    pollutionDetectionSystem = null,
    investigationSystem = null,
    gameplayStats = null,
    missionManager = null,
    tutorialSystem = null,
    drainageNetworkSystem = null,
    weatherRunoffSystem = null,
    tidalSpillSystem = null,
  }) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.saveManager = saveManager;
    this.environmentRenderer = environmentRenderer;
    this.pollutionSystem = pollutionSystem;
    this.evidenceSystem = evidenceSystem;
    this.playerController = playerController;
    this.camera = camera;
    this.explorationSystem = explorationSystem ?? new ExplorationSystem(eventBus);
    this.pollutionDetectionSystem =
      pollutionDetectionSystem ?? new PollutionDetectionSystem({ eventBus, pollutionSystem });
    this.gameplayStats = gameplayStats ?? new GameplayStatsSystem({ eventBus });
    this.missionManager =
      missionManager ?? new MissionManager({ registry, saveManager, eventBus });
    this.tutorialSystem = tutorialSystem ?? new TutorialSystem(eventBus);
    this.drainageNetworkSystem = drainageNetworkSystem ?? new DrainageNetworkSystem(eventBus);
    this.weatherRunoffSystem =
      weatherRunoffSystem ?? new WeatherRunoffSystem({ eventBus, pollutionSystem });
    this.tidalSpillSystem =
      tidalSpillSystem ?? new TidalSpillSystem({ eventBus, pollutionSystem });
    this.investigationSystem =
      investigationSystem ??
      new InvestigationSystem({
        eventBus,
        evidenceSystem,
        explorationSystem: this.explorationSystem,
        pollutionDetectionSystem: this.pollutionDetectionSystem,
      });

    this._currentLevel = null;
    this._reducedMotion = false;

    this.eventBus?.on(EVENTS.MAP_TOGGLED, ({ open }) => {
      if (open) {
        this.tutorialSystem.recordMapOpened();
      }
    });
  }

  setReducedMotion(enabled) {
    this._reducedMotion = Boolean(enabled);
    this._currentLevel?.setReducedMotion(this._reducedMotion);
  }

  isLevelUnlocked(levelId) {
    const definition = this.registry.getById(levelId);
    if (!definition) return false;
    const progress = this.saveManager.load();
    const saved = progress.levels[levelId];
    return saved ? Boolean(saved.unlocked) : definition.number === 1;
  }

  loadLevel(levelId, { respectLock = true } = {}) {
    const definition = this.registry.getById(levelId);
    if (!definition) {
      throw new Error(`Unknown level id "${levelId}".`);
    }

    if (respectLock && !this.isLevelUnlocked(levelId)) {
      this.eventBus.emit(EVENTS.LEVEL_LOCKED_ATTEMPT, {
        levelId: definition.id,
        number: definition.number,
        title: definition.title,
        requiredLevelNumber: Math.max(1, definition.number - 1),
      });
      return null;
    }

    if (this._currentLevel) {
      this._currentLevel.exit();
      this.eventBus.emit(EVENTS.LEVEL_EXITED, {
        levelId: this._currentLevel.definition.id,
      });
    }

    const missionConfig = this.missionManager.getConfigForLevel(levelId);
    this.missionManager.resetRunState();

    const levelInstance = new BaseLevel({
      definition,
      missionConfig,
      environmentRenderer: this.environmentRenderer,
      pollutionSystem: this.pollutionSystem,
      evidenceSystem: this.evidenceSystem,
      playerController: this.playerController,
      camera: this.camera,
      explorationSystem: this.explorationSystem,
      pollutionDetectionSystem: this.pollutionDetectionSystem,
      investigationSystem: this.investigationSystem,
      gameplayStats: this.gameplayStats,
      drainageNetworkSystem: this.drainageNetworkSystem,
      weatherRunoffSystem: this.weatherRunoffSystem,
      tidalSpillSystem: this.tidalSpillSystem,
      reducedMotion: this._reducedMotion,
    });

    this._currentLevel = levelInstance;
    this._currentLevel.enter();
    this.tutorialSystem.configureForLevel(definition);

    this.eventBus.emit(EVENTS.LEVEL_LOADED, this.getSnapshot());
    return this._currentLevel;
  }

  getCurrentLevel() {
    return this._currentLevel;
  }

  getAllLevelSummaries() {
    const progress = this.saveManager.load();
    return this.registry.getAll().map((def) => {
      const saved = progress.levels[def.id] ?? {
        unlocked: def.number === 1,
        completed: false,
        bestScore: 0,
        lastScore: 0,
        evidenceFound: 0,
        completions: 0,
      };
      return {
        id: def.id,
        number: def.number,
        title: def.title,
        biome: def.biome,
        difficulty: def.difficulty,
        difficultyTier: def.difficultyTier ?? 1,
        pollutantType: def.pollutantType,
        targetEvidenceCount: def.targetEvidenceCount,
        summary: def.summary,
        unlocked: Boolean(saved.unlocked),
        completed: Boolean(saved.completed),
        bestScore: saved.bestScore ?? 0,
        lastScore: saved.lastScore ?? 0,
        evidenceFound: saved.evidenceFound ?? 0,
        completions: saved.completions ?? 0,
        active: this._currentLevel?.definition.id === def.id,
      };
    });
  }

  getSnapshot() {
    const def = this._currentLevel?.definition ?? null;
    return {
      currentLevel: def,
      levels: this.getAllLevelSummaries(),
      pollution: this.pollutionSystem.getSnapshot(),
      evidence: this.evidenceSystem.getSnapshot(),
      map: this._currentLevel ? this._currentLevel.getMapSnapshot() : null,
      trace: this._currentLevel ? this._currentLevel.getTraceSnapshot() : null,
      investigation: this._currentLevel ? this._currentLevel.getInvestigationSnapshot() : null,
      hud: this._currentLevel ? this._currentLevel.getHudSnapshot() : null,
      tutorial: this.tutorialSystem.getSnapshot(),
      weather: this.weatherRunoffSystem.getSnapshot(),
      tide: this.tidalSpillSystem.getSnapshot(),
    };
  }

  getMapSnapshot() {
    return this._currentLevel ? this._currentLevel.getMapSnapshot() : null;
  }

  getTraceSnapshot() {
    return this._currentLevel ? this._currentLevel.getTraceSnapshot() : null;
  }

  getInvestigationSnapshot() {
    return this._currentLevel ? this._currentLevel.getInvestigationSnapshot() : null;
  }

  getHudSnapshot() {
    return this._currentLevel ? this._currentLevel.getHudSnapshot() : null;
  }

  investigateNearby() {
    this.playerController.triggerScanAnimation?.();
    if (this._currentLevel) {
      const centerX = this.playerController.x + this.playerController.width / 2;
      const centerY = this.playerController.y + this.playerController.height / 2;
      this.investigationSystem.updateProximity(centerX, centerY);
      this._currentLevel.drainageNetworkSystem?.updateProximity(centerX, centerY);
    }
    const prevEvidence = this.evidenceSystem.getCollectedCount();
    const prevSource = this.getTraceSnapshot()?.sourceConfirmed ?? false;
    const result = this.investigationSystem.interact();

    const nextEvidence = this.evidenceSystem.getCollectedCount();
    const traceSnap = this.getTraceSnapshot();
    const nextSource = traceSnap?.sourceConfirmed ?? false;

    if (nextEvidence > prevEvidence) {
      this.gameplayStats.addScore(150);
    } else if (result?.kind === "source" && result.confirmed && result.newlyConfirmed) {
      this.gameplayStats.addScore(result.allConfirmed ? 300 : 180);
    } else if (nextSource && !prevSource) {
      this.gameplayStats.addScore(300);
    } else if (result?.kind === "trail-node") {
      this.gameplayStats.addScore(result.tone === "alert" ? 50 : 15);
    } else if (result?.kind === "source" && !result.locked && !result.confirmed) {
      const delta = this._currentLevel?.missionConfig?.pollutionSources?.falseLeadScoreDelta ?? 40;
      this.gameplayStats.addScore(delta);
    } else if (result?.kind === "object") {
      this.gameplayStats.addScore(10);
    }

    const junctionTrace = this._currentLevel?.drainageNetworkSystem?.inspectNearbyJunction();
    if (junctionTrace?.newlyTraced) {
      this.gameplayStats.addScore(25);
    }

    const weatherSnap = this._currentLevel?.weatherRunoffSystem?.getSnapshot() ?? null;
    const tideSnap = this._currentLevel?.tidalSpillSystem?.getSnapshot() ?? null;
    const isFieldAction =
      nextEvidence > prevEvidence ||
      result?.kind === "trail-node" ||
      Boolean(result?.kind === "source" && result.newlyConfirmed) ||
      (nextSource && !prevSource);

    this.gameplayStats.syncProgress({
      evidenceSnapshot: this.evidenceSystem.getSnapshot(),
      traceSnapshot: traceSnap,
      drainageSnapshot: this._currentLevel?.drainageNetworkSystem?.getSnapshot() ?? null,
      weatherSnapshot: weatherSnap,
      stormAction: isFieldAction,
      tideSnapshot: tideSnap,
      tidalAction: isFieldAction,
    });

    if (result) {
      this.tutorialSystem.recordInteraction(result);
    }

    if (this._currentLevel) {
      this.eventBus.emit(EVENTS.MAP_UPDATED, this._currentLevel.getMapSnapshot());
      this.missionManager.evaluateAndComplete(
        this._currentLevel.definition.id,
        this.gameplayStats.getSnapshot(),
        {
          traceSnapshot: traceSnap,
          evidenceSnapshot: this.evidenceSystem.getSnapshot(),
        }
      );
    }
    return result;
  }

  inspectEvidence(itemId) {
    const prevInspected = this.evidenceSystem.getInspectedCount();
    const inspected = this.evidenceSystem.inspect(itemId);
    const nextInspected = this.evidenceSystem.getInspectedCount();
    if (nextInspected > prevInspected) {
      this.gameplayStats.addScore(75);
    }
    if (inspected) {
      this.tutorialSystem.recordEvidenceInspected();
    }
    this.gameplayStats.syncProgress({
      evidenceSnapshot: this.evidenceSystem.getSnapshot(),
      traceSnapshot: this.getTraceSnapshot(),
      drainageSnapshot: this._currentLevel?.drainageNetworkSystem?.getSnapshot() ?? null,
      weatherSnapshot: this._currentLevel?.weatherRunoffSystem?.getSnapshot() ?? null,
      tideSnapshot: this._currentLevel?.tidalSpillSystem?.getSnapshot() ?? null,
    });

    if (this._currentLevel) {
      this.missionManager.evaluateAndComplete(
        this._currentLevel.definition.id,
        this.gameplayStats.getSnapshot(),
        {
          traceSnapshot: this.getTraceSnapshot(),
          evidenceSnapshot: this.evidenceSystem.getSnapshot(),
        }
      );
    }
    return inspected;
  }

  dismissTutorial() {
    this.tutorialSystem.dismiss();
  }

  reopenTutorial() {
    this.tutorialSystem.reopen();
  }

  getTutorialSnapshot() {
    return this.tutorialSystem.getSnapshot();
  }

  update(dt) {
    if (!this._currentLevel) return;
    const prevX = this.playerController.x;
    const prevY = this.playerController.y;
    this._currentLevel.update(dt);
    this.tutorialSystem.recordMovement(
      this.playerController.x - prevX,
      this.playerController.y - prevY
    );
    this.missionManager.evaluateFailure(
      this._currentLevel.definition.id,
      this.gameplayStats.getSnapshot()
    );
  }

  render(ctx) {
    this._currentLevel?.render(ctx);
  }
}
