import { GAME_CONFIG } from "../core/config.js";
import { Camera2D } from "../engine/Camera2D.js";
import { EnvironmentZone } from "../environments/EnvironmentZone.js";

const DEFAULT_LEVEL_BOUNDS = Object.freeze({
  minX: 24,
  maxX: GAME_CONFIG.canvasWidth - 24,
  minY: 410,
  maxY: GAME_CONFIG.canvasHeight - 16,
});

/**
 * Reusable base level lifecycle shared across all six large-map levels,
 * coordinating collision boundaries, obstacles, and smooth Camera2D tracking.
 */
export class BaseLevel {
  constructor({
    definition,
    environmentRenderer,
    pollutionSystem,
    evidenceSystem,
    playerController,
    camera = new Camera2D(),
    reducedMotion = false,
  }) {
    this.definition = definition;
    this.bounds = definition.bounds ?? DEFAULT_LEVEL_BOUNDS;
    this.obstacles = definition.obstacles ?? [];
    this.camera = camera;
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
    this.camera.configure({
      worldWidth: this.definition.mapSize?.width ?? GAME_CONFIG.canvasWidth,
      worldHeight: this.definition.mapSize?.height ?? GAME_CONFIG.canvasHeight,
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
      items: [],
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
  }

  render(ctx) {
    this.environmentRenderer.render(ctx, this.definition, {
      time: this.elapsedTime,
      reducedMotion: this.reducedMotion,
      camera: this.camera,
      playerController: this.playerController,
    });
  }

  exit() {}
}
