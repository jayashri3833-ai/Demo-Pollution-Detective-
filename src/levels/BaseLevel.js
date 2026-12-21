import { GAME_CONFIG } from "../core/config.js";
import { Camera2D } from "../engine/Camera2D.js";
import { EnvironmentZone } from "../environments/EnvironmentZone.js";
import { ExplorationSystem } from "../mechanics/ExplorationSystem.js";
import { GameplayStatsSystem } from "../mechanics/GameplayStatsSystem.js";
import { DrainageNetworkSystem } from "../mechanics/DrainageNetworkSystem.js";
import { InvestigationSystem } from "../mechanics/InvestigationSystem.js";
import { PollutionDetectionSystem } from "../mechanics/PollutionDetectionSystem.js";
import { TidalSpillSystem } from "../mechanics/TidalSpillSystem.js";
import { WeatherRunoffSystem } from "../mechanics/WeatherRunoffSystem.js";

const DEFAULT_LEVEL_BOUNDS = Object.freeze({
  minX: 24,
  maxX: GAME_CONFIG.canvasWidth - 24,
  minY: 410,
  maxY: GAME_CONFIG.canvasHeight - 16,
});

/**
 * Reusable base level lifecycle shared across all six large-map levels,
 * coordinating collision, exploration, pollution tracing, investigation clues, and Camera2D.
 */
export class BaseLevel {
  constructor({
    definition,
    missionConfig = null,
    environmentRenderer,
    pollutionSystem,
    evidenceSystem,
    playerController,
    camera = new Camera2D(),
    explorationSystem = new ExplorationSystem(),
    pollutionDetectionSystem = new PollutionDetectionSystem({ pollutionSystem }),
    investigationSystem = null,
    gameplayStats = new GameplayStatsSystem(),
    drainageNetworkSystem = new DrainageNetworkSystem(),
    weatherRunoffSystem = new WeatherRunoffSystem({ pollutionSystem }),
    tidalSpillSystem = new TidalSpillSystem({ pollutionSystem }),
    reducedMotion = false,
  }) {
    this.definition = definition;
    this.missionConfig = missionConfig;
    this.bounds = missionConfig?.environment?.bounds ?? definition.bounds ?? DEFAULT_LEVEL_BOUNDS;
    this.obstacles = missionConfig?.environment?.obstacles ?? definition.obstacles ?? [];
    this.investigationPoints = missionConfig?.evidence?.items ?? definition.investigationPoints ?? [];
    this.pollutionZones = missionConfig?.hazards?.zones ?? definition.pollutionZones ?? [];
    this.dynamicHazards = missionConfig?.hazards?.dynamicHazards ?? [];
    this.pollutionTrails = missionConfig?.pollutionSources?.trails ?? definition.pollutionTrails ?? [];
    this.sourceCandidates = missionConfig?.pollutionSources?.candidates ?? definition.sourceCandidates ?? [];
    this.camera = camera;
    this.explorationSystem = explorationSystem;
    this.pollutionDetectionSystem = pollutionDetectionSystem;
    this.gameplayStats = gameplayStats;
    this.drainageNetworkSystem = drainageNetworkSystem;
    this.weatherRunoffSystem = weatherRunoffSystem;
    this.tidalSpillSystem = tidalSpillSystem;
    this.investigationSystem =
      investigationSystem ??
      new InvestigationSystem({
        evidenceSystem,
        explorationSystem,
        pollutionDetectionSystem,
      });
    this.zone = new EnvironmentZone({
      id: `${definition.id}-zone`,
      name: definition.title,
      biome: definition.biome,
      palette: definition.palette,
    });
    this.environmentRenderer = environmentRenderer;
    this.pollutionSystem = pollutionSystem;
    this.evidenceSystem = evidenceSystem;
    this.playerController = playerController;
    this.reducedMotion = Boolean(reducedMotion);
    this.elapsedTime = 0;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  enter() {
    this.elapsedTime = 0;
    const worldWidth = this.definition.mapSize?.width ?? GAME_CONFIG.canvasWidth;
    const worldHeight = this.definition.mapSize?.height ?? GAME_CONFIG.canvasHeight;

    this.camera.configure({
      worldWidth,
      worldHeight,
      viewportWidth: GAME_CONFIG.canvasWidth,
      viewportHeight: GAME_CONFIG.canvasHeight,
    });
    this.playerController.syncWithSpawn(this.definition.spawn);
    this.camera.snapTo(this.playerController);

    this.pollutionSystem.configureForLevel({
      pollutantType: this.definition.pollutantType,
      initialReading: this.definition.initialReading,
    });
    this.evidenceSystem.resetForLevel({
      targetCount: this.definition.targetEvidenceCount,
      items: this.investigationPoints,
    });

    this.pollutionDetectionSystem.configureForLevel({
      trails: this.pollutionTrails,
      sources: this.sourceCandidates,
      minEvidenceToConfirm: this.missionConfig?.pollutionSources?.minEvidenceToConfirm ?? 0,
    });
    this.drainageNetworkSystem.configureForLevel(
      this.missionConfig?.environment?.drainageNetwork ?? null
    );
    this.weatherRunoffSystem.configureForLevel(
      this.missionConfig?.environment?.weatherRunoff ?? null
    );
    this.tidalSpillSystem.configureForLevel(
      this.missionConfig?.environment?.tidalMechanics ?? null
    );

    this.explorationSystem.configureForLevel({
      worldWidth,
      worldHeight,
      investigationPoints: this.investigationPoints,
      pollutionZones: this.pollutionZones,
      obstacles: this.obstacles,
      spawn: this.definition.spawn,
      level: this.definition,
      camera: this.camera.getSnapshot(),
    });

    this.investigationSystem.configureForLevel({
      level: this.definition,
      clues: this.investigationPoints,
      obstacles: this.obstacles,
    });

    this.gameplayStats.configureForLevel({
      targetEvidenceCount: this.definition.targetEvidenceCount,
      objectives: this.missionConfig?.objectives ?? null,
      hazards: this.missionConfig?.hazards ?? null,
      timeLimitSeconds: this.missionConfig?.difficulty?.timeLimitSeconds ?? 0,
      targetDrainageCount: this.missionConfig?.environment?.minDrainageJunctions ?? 0,
      totalDrainageJunctions: this.missionConfig?.environment?.drainageNetwork?.junctions?.length ?? 0,
      targetRunoffTrails: this.missionConfig?.environment?.minRunoffTrails ?? 0,
      weatherEnabled: Boolean(this.missionConfig?.environment?.weatherRunoff),
      targetMarineTrails: this.missionConfig?.environment?.minMarineTrails ?? 0,
      tidalEnabled: Boolean(this.missionConfig?.environment?.tidalMechanics),
    });
  }

  update(dt) {
    this.elapsedTime += dt;
    this.playerController.update(dt, this.bounds, {
      obstacles: this.obstacles,
      reducedMotion: this.reducedMotion,
    });
    this.camera.follow(this.playerController, dt, {
      reducedMotion: this.reducedMotion,
    });

    const centerX = this.playerController.x + this.playerController.width / 2;
    const centerY = this.playerController.y + this.playerController.height / 2;

    this.investigationSystem.updateProximity(centerX, centerY);
    this.drainageNetworkSystem.updateProximity(centerX, centerY);
    this.weatherRunoffSystem.update(dt);
    this.tidalSpillSystem.update(dt);
    const effectiveZones = this.tidalSpillSystem.getEffectivePollutionZones(
      this.weatherRunoffSystem.getEffectivePollutionZones(this.pollutionZones)
    );

    const discoveredNew = this.explorationSystem.revealAround(centerX, centerY, {
      player: {
        x: this.playerController.x,
        y: this.playerController.y,
        width: this.playerController.width,
        height: this.playerController.height,
        facing: this.playerController.state.facing,
      },
      camera: this.camera.getSnapshot(),
    });
    if (discoveredNew) {
      this.gameplayStats.addScore(15);
    }

    this.gameplayStats.update(dt, {
      playerCenterX: centerX,
      playerCenterY: centerY,
      pollutionZones: effectiveZones,
      dynamicHazards: this.dynamicHazards,
    });
  }

  render(ctx) {
    const effectiveZones = this.tidalSpillSystem.getEffectivePollutionZones(
      this.weatherRunoffSystem.getEffectivePollutionZones(this.pollutionZones)
    );
    const weatherSnapshot = this.weatherRunoffSystem.getSnapshot();
    const tideSnapshot = this.tidalSpillSystem.getSnapshot();
    this.environmentRenderer.render(ctx, this.definition, {
      time: this.elapsedTime,
      reducedMotion: this.reducedMotion,
      camera: this.camera,
      playerController: this.playerController,
      explorationSnapshot: {
        ...this.getMapSnapshot(),
        pollutionZones: effectiveZones,
        dynamicHazards: this.dynamicHazards,
        drainageNetwork: this.drainageNetworkSystem.getSnapshot(),
        weather: weatherSnapshot,
        tide: tideSnapshot,
      },
      traceSnapshot: this.getTraceSnapshot(),
      investigationSnapshot: this.getInvestigationSnapshot(),
    });
  }

  getTraceSnapshot() {
    return this.pollutionDetectionSystem.getSnapshot();
  }

  getInvestigationSnapshot() {
    return this.investigationSystem.getSnapshot();
  }

  getHudSnapshot() {
    return this.gameplayStats.getSnapshot();
  }

  getMapSnapshot() {
    const trace = this.getTraceSnapshot();
    return this.explorationSystem.getSnapshot({
      player: {
        x: this.playerController.x,
        y: this.playerController.y,
        width: this.playerController.width,
        height: this.playerController.height,
        facing: this.playerController.state.facing,
      },
      camera: this.camera.getSnapshot(),
      level: this.definition,
      trails: trace.trails,
      sources: trace.sources,
      drainageNetwork: this.drainageNetworkSystem.getSnapshot(),
      weather: this.weatherRunoffSystem.getSnapshot(),
      tide: this.tidalSpillSystem.getSnapshot(),
    });
  }

  exit() {}
}
