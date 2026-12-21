import { EVENTS } from "../core/config.js";
import { clamp } from "../utils/math.js";

const DEFAULT_TIDE_PHASES = Object.freeze([
  Object.freeze({
    id: "rising",
    label: "Incoming Flood Tide",
    durationSeconds: 9,
    tideLevel: 0.62,
    shorelineShiftY: -22,
    spillSpread: 0.68,
    currentSpeed: 1.45,
    pollutionBoost: 6,
  }),
  Object.freeze({
    id: "high",
    label: "King High Tide",
    durationSeconds: 9,
    tideLevel: 1.0,
    shorelineShiftY: -44,
    spillSpread: 1.0,
    currentSpeed: 2.0,
    pollutionBoost: 14,
  }),
  Object.freeze({
    id: "ebbing",
    label: "Ebbing Outflow Tide",
    durationSeconds: 8,
    tideLevel: 0.42,
    shorelineShiftY: -10,
    spillSpread: 0.55,
    currentSpeed: -1.35,
    pollutionBoost: 4,
  }),
  Object.freeze({
    id: "low",
    label: "Low Tide Flats",
    durationSeconds: 7,
    tideLevel: 0.0,
    shorelineShiftY: 16,
    spillSpread: 0.34,
    currentSpeed: -0.75,
    pollutionBoost: -4,
  }),
]);

/**
 * Manages Level 5 coastal tidal movement, rising/receding shoreline levels,
 * spreading marine oil spills, and tide-modulated coastal hazard plumes.
 */
export class TidalSpillSystem {
  constructor({ eventBus = null, pollutionSystem = null } = {}) {
    this._eventBus = eventBus;
    this._pollutionSystem = pollutionSystem;
    this._enabled = false;
    this._phases = [];
    this._phaseIndex = 0;
    this._phaseTimer = 0;
    this._tidalPhase = 0;
    this._smoothTideLevel = 0;
    this._smoothShorelineShiftY = 0;
    this._smoothSpillSpread = 0;
    this._oilSpills = [];
    this._lastPollutionBoost = 0;
  }

  configureForLevel(tidalConfig = null) {
    if (!tidalConfig) {
      this._enabled = false;
      this._phases = [];
      this._phaseIndex = 0;
      this._phaseTimer = 0;
      this._tidalPhase = 0;
      this._smoothTideLevel = 0;
      this._smoothShorelineShiftY = 0;
      this._smoothSpillSpread = 0;
      this._oilSpills = [];
      this._lastPollutionBoost = 0;
      this._emitUpdate();
      return;
    }

    this._enabled = true;
    this._phases =
      Array.isArray(tidalConfig.phases) && tidalConfig.phases.length > 0
        ? tidalConfig.phases.map((p) => ({ ...p }))
        : DEFAULT_TIDE_PHASES.map((p) => ({ ...p }));
    this._phaseIndex = 0;
    this._phaseTimer = 0;
    this._tidalPhase = 0;

    const first = this._getCurrentPhase();
    this._smoothTideLevel = first.tideLevel ?? 0.6;
    this._smoothShorelineShiftY = first.shorelineShiftY ?? -22;
    this._smoothSpillSpread = first.spillSpread ?? 0.65;
    this._oilSpills = (tidalConfig.oilSpills ?? []).map((spill) => ({ ...spill }));
    this._lastPollutionBoost = 0;

    this._applyAmbientPollutionShift();
    this._emitUpdate();
  }

  setTidePhase(phaseId, { immediate = true } = {}) {
    if (!this._enabled || !this._phases.length) return false;
    const idx = this._phases.findIndex((p) => p.id === phaseId);
    if (idx === -1) return false;
    this._phaseIndex = idx;
    this._phaseTimer = 0;
    if (immediate) {
      const active = this._getCurrentPhase();
      this._smoothTideLevel = active.tideLevel ?? 0;
      this._smoothShorelineShiftY = active.shorelineShiftY ?? 0;
      this._smoothSpillSpread = active.spillSpread ?? 0.5;
    }
    this._applyAmbientPollutionShift();
    this._emitUpdate();
    return true;
  }

  update(dt) {
    if (!this._enabled || !this._phases.length) return this.getSnapshot();
    const safeDt = Math.max(0, dt);
    const active = this._getCurrentPhase();

    this._tidalPhase += safeDt * (active.currentSpeed ?? 1);
    const lerpAlpha = clamp(safeDt * 1.8, 0, 1);
    this._smoothTideLevel += ((active.tideLevel ?? 0) - this._smoothTideLevel) * lerpAlpha;
    this._smoothShorelineShiftY +=
      ((active.shorelineShiftY ?? 0) - this._smoothShorelineShiftY) * lerpAlpha;
    this._smoothSpillSpread += ((active.spillSpread ?? 0.5) - this._smoothSpillSpread) * lerpAlpha;

    this._phaseTimer += safeDt;
    const duration = Math.max(1, Number(active.durationSeconds) || 8);
    if (this._phaseTimer >= duration) {
      this._phaseTimer -= duration;
      this._phaseIndex = (this._phaseIndex + 1) % this._phases.length;
      this._applyAmbientPollutionShift();
      this._emitUpdate();
    }

    return this.getSnapshot();
  }

  getActiveSpills() {
    if (!this._enabled) return [];
    const spread = this._smoothSpillSpread;
    const shiftY = this._smoothShorelineShiftY;

    return this._oilSpills.map((spill, idx) => {
      const driftX = Math.sin(this._tidalPhase * 0.45 + idx * 1.3) * (spill.spreadRangeX ?? 26) * spread;
      const driftY = shiftY * (spill.tideShiftFactor ?? 0.78);
      const radius = Math.round((spill.baseRadius ?? 80) * (0.7 + spread * 0.72));
      const reading = Math.min(100, Math.round((spill.baseReading ?? 62) + spread * 24));
      const severity = spread >= 0.82 ? "high" : spread >= 0.5 ? "elevated" : "moderate";

      return {
        id: spill.id,
        label: spill.label,
        x: Math.round(spill.x + driftX),
        y: Math.round(spill.y + driftY),
        radius,
        reading,
        severity,
        spread,
        runoffKind: "oil-spill",
        discovered: true,
      };
    });
  }

  getEffectivePollutionZones(baseZones = []) {
    if (!this._enabled) return baseZones;
    const tide = this._smoothTideLevel;

    const scaledBase = baseZones.map((zone) => ({
      ...zone,
      y: Math.round(zone.y + this._smoothShorelineShiftY * 0.35),
      radius: Math.round((zone.radius ?? 100) * (0.88 + tide * 0.28)),
      reading: Math.min(100, Math.round((zone.reading ?? 70) * (0.9 + tide * 0.18))),
    }));

    return [...scaledBase, ...this.getActiveSpills()];
  }

  _applyAmbientPollutionShift() {
    if (!this._pollutionSystem || !this._enabled) return;
    const targetBoost = this._getCurrentPhase().pollutionBoost ?? 0;
    const delta = targetBoost - this._lastPollutionBoost;
    if (delta !== 0) {
      this._pollutionSystem.adjustReading(delta);
      this._lastPollutionBoost = targetBoost;
    }
  }

  _getCurrentPhase() {
    return this._phases[this._phaseIndex] ?? DEFAULT_TIDE_PHASES[0];
  }

  getSnapshot() {
    if (!this._enabled || !this._phases.length) {
      return {
        enabled: false,
        conditionId: "calm",
        label: "Steady",
        tideLevel: 0,
        shorelineShiftY: 0,
        spillSpread: 0,
        currentSpeed: 1,
        tidalPhase: 0,
        activeSpills: [],
        pollutionBoost: 0,
      };
    }

    const active = this._getCurrentPhase();
    return {
      enabled: true,
      conditionId: active.id,
      label: active.label,
      tideLevel: Number(this._smoothTideLevel.toFixed(2)),
      shorelineShiftY: Number(this._smoothShorelineShiftY.toFixed(1)),
      spillSpread: Number(this._smoothSpillSpread.toFixed(2)),
      currentSpeed: active.currentSpeed ?? 1,
      tidalPhase: this._tidalPhase,
      activeSpills: this.getActiveSpills(),
      pollutionBoost: active.pollutionBoost ?? 0,
    };
  }

  _emitUpdate() {
    this._eventBus?.emit(EVENTS.TIDE_UPDATED, this.getSnapshot());
  }
}
