import { EnvironmentZone } from "../environments/EnvironmentZone.js";

/**
 * Reusable base level lifecycle shared across all six levels to eliminate duplication.
 */
export class BaseLevel {
  constructor({ definition, environmentRenderer, pollutionSystem, evidenceSystem, playerController }) {
    this.definition = definition;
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
    this.elapsedTime = 0;
  }

  enter() {
    this.elapsedTime = 0;
    this.playerController.syncWithSpawn(this.definition.spawn);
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
    this.playerController.update(dt);
  }

  render(ctx) {
    this.environmentRenderer.render(ctx, this.definition);
    this.playerController.render(ctx);
  }

  exit() {}
}
