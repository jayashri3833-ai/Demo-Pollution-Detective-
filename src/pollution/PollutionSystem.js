import { EVENTS } from "../core/config.js";
import { clamp } from "../utils/math.js";
import { getPollutantDefinition } from "./PollutantRegistry.js";

/**
 * Tracks environmental contamination readings and emits updates without touching DOM UI.
 */
export class PollutionSystem {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._pollutant = null;
    this._levelReading = 0;
    this._maxReading = 100;
  }

  configureForLevel({ pollutantType, initialReading = 75, maxReading = 100 }) {
    this._pollutant = getPollutantDefinition(pollutantType);
    this._maxReading = maxReading;
    this._levelReading = clamp(initialReading, 0, maxReading);
    this._emitUpdate();
  }

  adjustReading(delta) {
    this._levelReading = clamp(this._levelReading + delta, 0, this._maxReading);
    this._emitUpdate();
  }

  getSnapshot() {
    return {
      pollutantId: this._pollutant?.id ?? "unknown",
      pollutantLabel: this._pollutant?.label ?? "Unknown Pollutant",
      unit: this._pollutant?.unit ?? "",
      reading: this._levelReading,
      maxReading: this._maxReading,
      threshold: this._pollutant?.threshold ?? 50,
    };
  }

  _emitUpdate() {
    this._eventBus?.emit(EVENTS.POLLUTION_UPDATED, this.getSnapshot());
  }
}
