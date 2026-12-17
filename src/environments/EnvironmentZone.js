/**
 * Represents a configured investigation environment zone for a level.
 */
export class EnvironmentZone {
  constructor({ id, name, biome, palette }) {
    this.id = id;
    this.name = name;
    this.biome = biome;
    this.palette = palette;
  }
}
