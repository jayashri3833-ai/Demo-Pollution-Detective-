import { EVENTS } from "../core/config.js";
import { Camera2D } from "../engine/Camera2D.js";
import { ExplorationSystem } from "../mechanics/ExplorationSystem.js";
import { InvestigationSystem } from "../mechanics/InvestigationSystem.js";
import { PollutionDetectionSystem } from "../mechanics/PollutionDetectionSystem.js";
import { BaseLevel } from "./BaseLevel.js";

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

    const levelInstance = new BaseLevel({
      definition,
      environmentRenderer: this.environmentRenderer,
      pollutionSystem: this.pollutionSystem,
      evidenceSystem: this.evidenceSystem,
      playerController: this.playerController,
      camera: this.camera,
      explorationSystem: this.explorationSystem,
      pollutionDetectionSystem: this.pollutionDetectionSystem,
      investigationSystem: this.investigationSystem,
      reducedMotion: this._reducedMotion,
    });

    this._currentLevel = levelInstance;
    this._currentLevel.enter();

    this.eventBus.emit(EVENTS.LEVEL_LOADED, this.getSnapshot());
    return this._currentLevel;
  }

  getCurrentLevel() {
    return this._currentLevel;
  }

  getAllLevelSummaries() {
    const progress = this.saveManager.load();
    return this.registry.getAll().map((def) => {
      const saved = progress.levels[def.id] ?? { unlocked: def.number === 1, completed: false };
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

  investigateNearby() {
    const result = this.investigationSystem.interact();
    if (this._currentLevel) {
      this.eventBus.emit(EVENTS.MAP_UPDATED, this._currentLevel.getMapSnapshot());
    }
    return result;
  }

  inspectEvidence(itemId) {
    return this.evidenceSystem.inspect(itemId);
  }

  update(dt) {
    this._currentLevel?.update(dt);
  }

  render(ctx) {
    this._currentLevel?.render(ctx);
  }
}
