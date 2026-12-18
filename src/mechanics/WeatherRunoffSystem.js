import { EVENTS } from "../core/config.js";

const DEFAULT_WEATHER_PHASES = Object.freeze([
  Object.freeze({
    id: "rain",
    label: "Steady Valley Rain",
    durationSeconds: 10,
    rainIntensity: 0.65,
    flowMultiplier: 1.65,
    fertilizerRunoffRate: 0.68,
    pesticideRunoffRate: 0.58,
    pollutionBoost: 8,
  }),
  Object.freeze({
    id: "storm",
    label: "Heavy Cloudburst",
    durationSeconds: 9,
    rainIntensity: 1.0,
    flowMultiplier: 2.35,
    fertilizerRunoffRate: 1.0,
    pesticideRunoffRate: 0.95,
    pollutionBoost: 18,
  }),
  Object.freeze({
    id: "clearing",
    label: "Brief Sunbreak",
    durationSeconds: 7,
    rainIntensity: 0.0,
    flowMultiplier: 0.85,
    fertilizerRunoffRate: 0.14,
    pesticideRunoffRate: 0.12,
    pollutionBoost: -4,
  }),
  Object.freeze({
    id: "overcast",
    label: "Gathering Clouds",
    durationSeconds: 7,
    rainIntensity: 0.18,
    flowMultiplier: 1.1,
    fertilizerRunoffRate: 0.28,
    pesticideRunoffRate: 0.24,
    pollutionBoost: 2,
  }),
]);

/**
 * Manages weather cycles (rainfall, cloudbursts, clearing), fertilizer & pesticide runoff plumes,
 * and dynamic pollution flow speed & reading shifts across weather conditions.
 */
export class WeatherRunoffSystem {
  constructor({ eventBus = null, pollutionSystem = null } = {}) {
    this._eventBus = eventBus;
    this._pollutionSystem = pollutionSystem;
    this._enabled = false;
    this._phases = [];
    this._phaseIndex = 0;
    this._phaseTimer = 0;
    this._flowPhase = 0;
    this._runoffStreams = [];
    this._lastPollutionBoost = 0;
  }

  configureForLevel(weatherConfig = null) {
    if (!weatherConfig) {
      this._enabled = false;
      this._phases = [];
      this._phaseIndex = 0;
      this._phaseTimer = 0;
      this._flowPhase = 0;
      this._runoffStreams = [];
      this._lastPollutionBoost = 0;
      this._emitUpdate();
      return;
    }

    this._enabled = true;
    this._phases =
      Array.isArray(weatherConfig.phases) && weatherConfig.phases.length > 0
        ? weatherConfig.phases.map((p) => ({ ...p }))
        : DEFAULT_WEATHER_PHASES.map((p) => ({ ...p }));
    this._phaseIndex = 0;
    this._phaseTimer = 0;
    this._flowPhase = 0;
    this._runoffStreams = (weatherConfig.runoffStreams ?? []).map((stream) => ({
      ...stream,
      points: (stream.points ?? []).map((pt) => ({ ...pt })),
    }));
    this._lastPollutionBoost = 0;
    this._applyAmbientPollutionShift();
    this._emitUpdate();
  }

  setWeatherPhase(phaseId) {
    if (!this._enabled || !this._phases.length) return false;
    const idx = this._phases.findIndex((p) => p.id === phaseId);
    if (idx === -1) return false;
    this._phaseIndex = idx;
    this._phaseTimer = 0;
    this._applyAmbientPollutionShift();
    this._emitUpdate();
    return true;
  }

  update(dt) {
    if (!this._enabled || !this._phases.length) return this.getSnapshot();
    const safeDt = Math.max(0, dt);
    const active = this._getCurrentPhase();

    this._flowPhase += safeDt * (active.flowMultiplier ?? 1);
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

  getActiveRunoffZones() {
    if (!this._enabled) return [];
    const active = this._getCurrentPhase();
    const zones = [];

    for (const stream of this._runoffStreams) {
      const rate =
        stream.kind === "pesticide"
          ? active.pesticideRunoffRate ?? 0
          : active.fertilizerRunoffRate ?? 0;
      if (rate < 0.2) continue;

      const anchor = stream.plumeCenter ?? stream.points?.[stream.points.length - 1];
      if (!anchor) continue;

      const baseRadius = stream.baseRadius ?? 78;
      const radius = Math.round(baseRadius * (0.7 + rate * 0.65));
      const baseReading = stream.baseReading ?? 55;
      const reading = Math.min(100, Math.round(baseReading + rate * 26));
      const severity =
        rate >= 0.85 ? "high" : rate >= 0.48 ? "elevated" : "moderate";

      zones.push({
        id: `${stream.id}-runoff-zone`,
        x: anchor.x,
        y: anchor.y,
        label:
          stream.kind === "pesticide"
            ? `${stream.label} (Pesticide Wash)`
            : `${stream.label} (Nitrate Runoff)`,
        severity,
        reading,
        radius,
        runoffKind: stream.kind,
        rate,
        discovered: true,
      });
    }

    return zones;
  }

  getEffectivePollutionZones(baseZones = []) {
    if (!this._enabled) return baseZones;
    const active = this._getCurrentPhase();
    const rain = active.rainIntensity ?? 0;

    const scaledBase = baseZones.map((z) => ({
      ...z,
      radius: Math.round((z.radius ?? 96) * (0.9 + rain * 0.26)),
      reading: Math.min(100, Math.round((z.reading ?? 60) * (0.92 + rain * 0.2))),
    }));

    return [...scaledBase, ...this.getActiveRunoffZones()];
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
    return this._phases[this._phaseIndex] ?? DEFAULT_WEATHER_PHASES[0];
  }

  getSnapshot() {
    if (!this._enabled || !this._phases.length) {
      return {
        enabled: false,
        conditionId: "clear",
        label: "Clear",
        rainIntensity: 0,
        flowMultiplier: 1,
        flowPhase: 0,
        fertilizerRunoffRate: 0,
        pesticideRunoffRate: 0,
        runoffStreams: [],
        activeRunoffZones: [],
        pollutionBoost: 0,
      };
    }

    const active = this._getCurrentPhase();
    return {
      enabled: true,
      conditionId: active.id,
      label: active.label,
      rainIntensity: active.rainIntensity ?? 0,
      flowMultiplier: active.flowMultiplier ?? 1,
      flowPhase: this._flowPhase,
      fertilizerRunoffRate: active.fertilizerRunoffRate ?? 0,
      pesticideRunoffRate: active.pesticideRunoffRate ?? 0,
      runoffStreams: this._runoffStreams.map((s) => ({
        ...s,
        points: s.points.map((pt) => ({ ...pt })),
      })),
      activeRunoffZones: this.getActiveRunoffZones(),
      pollutionBoost: active.pollutionBoost ?? 0,
    };
  }

  _emitUpdate() {
    this._eventBus?.emit(EVENTS.WEATHER_UPDATED, this.getSnapshot());
  }
}
