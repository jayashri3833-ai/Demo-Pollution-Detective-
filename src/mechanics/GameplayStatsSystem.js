import { EVENTS } from "../core/config.js";
import { clamp, distance } from "../utils/math.js";
import { InvestigationTimer } from "./InvestigationTimer.js";

/**
 * Formats seconds into MM:SS for the gameplay HUD timer.
 */
export function formatDuration(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Tracks dynamic investigation HUD metrics: timer, score, health,
 * environmental safety meter, evidence progress, and mission-specific objectives.
 */
export class GameplayStatsSystem {
  constructor({ eventBus = null, timer = new InvestigationTimer() } = {}) {
    this._eventBus = eventBus;
    this._timer = timer;
    this._score = 0;
    this._health = 100;
    this._safety = 100;
    this._targetEvidenceCount = 0;
    this._evidenceCollected = 0;
    this._evidenceInspected = 0;
    this._categoryCounts = {};
    this._sourceConfirmed = false;
    this._confirmedSourcesCount = 0;
    this._totalTrueSources = 1;
    this._drainageTraced = 0;
    this._drainageTotal = 0;
    this._targetDrainageCount = 0;
    this._trailsTraced = 0;
    this._trailsTotal = 0;
    this._targetRunoffTrails = 0;
    this._weatherEnabled = false;
    this._stormActions = 0;
    this._tidalEnabled = false;
    this._targetMarineTrails = 0;
    this._highTideActions = 0;

    this._objectivesConfig = [];
    this._timeLimitSeconds = 0;
    this._hazardConfig = {
      drainMultiplier: 1.0,
      recoveryMultiplier: 1.0,
      safetyThreshold: 40,
    };

    this._lastSecond = -1;
    this._lastRoundedHealth = 100;
    this._lastRoundedSafety = 100;
  }

  configureForLevel({
    targetEvidenceCount = 0,
    objectives = null,
    hazards = null,
    timeLimitSeconds = 0,
    targetDrainageCount = 0,
    totalDrainageJunctions = 0,
    targetRunoffTrails = 0,
    weatherEnabled = false,
    targetMarineTrails = 0,
    tidalEnabled = false,
  } = {}) {
    this._timer.reset();
    this._timer.start();
    this._score = 0;
    this._health = 100;
    this._safety = 100;
    this._targetEvidenceCount = targetEvidenceCount;
    this._evidenceCollected = 0;
    this._evidenceInspected = 0;
    this._categoryCounts = {};
    this._sourceConfirmed = false;
    this._confirmedSourcesCount = 0;
    this._totalTrueSources = 1;
    this._drainageTraced = 0;
    this._drainageTotal = Math.max(0, Number(totalDrainageJunctions) || 0);
    this._targetDrainageCount = Math.max(0, Number(targetDrainageCount) || 0);
    this._trailsTraced = 0;
    this._trailsTotal = 0;
    this._targetRunoffTrails = Math.max(0, Number(targetRunoffTrails) || 0);
    this._weatherEnabled = Boolean(weatherEnabled);
    this._stormActions = 0;
    this._tidalEnabled = Boolean(tidalEnabled);
    this._targetMarineTrails = Math.max(0, Number(targetMarineTrails) || 0);
    this._highTideActions = 0;
    this._timeLimitSeconds = Math.max(0, Number(timeLimitSeconds) || 0);

    this._objectivesConfig = Array.isArray(objectives) && objectives.length > 0
      ? objectives
      : [
          { id: "collect-evidence", label: "Collect field evidence", type: "collect" },
          { id: "inspect-evidence", label: "Inspect samples in locker [N]", type: "inspect" },
          { id: "confirm-source", label: "Confirm true pollution source", type: "source" },
        ];

    this._hazardConfig = {
      drainMultiplier: hazards?.drainMultiplier ?? 1.0,
      recoveryMultiplier: hazards?.recoveryMultiplier ?? 1.0,
      safetyThreshold: hazards?.safetyThreshold ?? 40,
    };

    this._lastSecond = 0;
    this._lastRoundedHealth = 100;
    this._lastRoundedSafety = 100;
    this._emit();
  }

  addScore(points) {
    if (!Number.isFinite(points) || points === 0) return;
    this._score = Math.max(0, Math.round(this._score + points));
    this._emit();
  }

  syncProgress({
    evidenceSnapshot = null,
    traceSnapshot = null,
    drainageSnapshot = null,
    weatherSnapshot = null,
    stormAction = false,
    tideSnapshot = null,
    tidalAction = false,
  } = {}) {
    let changed = false;
    if (evidenceSnapshot) {
      if (
        this._evidenceCollected !== evidenceSnapshot.collectedCount ||
        this._evidenceInspected !== (evidenceSnapshot.inspectedCount ?? 0)
      ) {
        this._evidenceCollected = evidenceSnapshot.collectedCount;
        this._evidenceInspected = evidenceSnapshot.inspectedCount ?? 0;
        this._targetEvidenceCount = evidenceSnapshot.targetCount ?? this._targetEvidenceCount;
        this._categoryCounts = evidenceSnapshot.categoryCounts ?? this._categoryCounts;
        changed = true;
      } else if (evidenceSnapshot.categoryCounts) {
        this._categoryCounts = evidenceSnapshot.categoryCounts;
      }
    }
    if (traceSnapshot) {
      const nextConfirmed = Boolean(traceSnapshot.sourceConfirmed);
      const nextConfirmedCount = traceSnapshot.confirmedSourcesCount ?? (nextConfirmed ? 1 : 0);
      const nextTotalSources = Math.max(1, traceSnapshot.totalTrueSources ?? 1);
      const nextTraced = traceSnapshot.tracedCount ?? 0;
      const nextTotal = traceSnapshot.totalNodes ?? this._trailsTotal;
      if (
        this._sourceConfirmed !== nextConfirmed ||
        this._confirmedSourcesCount !== nextConfirmedCount ||
        this._totalTrueSources !== nextTotalSources ||
        this._trailsTraced !== nextTraced ||
        this._trailsTotal !== nextTotal
      ) {
        this._sourceConfirmed = nextConfirmed;
        this._confirmedSourcesCount = nextConfirmedCount;
        this._totalTrueSources = nextTotalSources;
        this._trailsTraced = nextTraced;
        this._trailsTotal = nextTotal;
        changed = true;
      }
    }
    if (drainageSnapshot) {
      const nextTraced = drainageSnapshot.tracedJunctions ?? 0;
      const nextTotal = drainageSnapshot.totalJunctions ?? this._drainageTotal;
      if (this._drainageTraced !== nextTraced || this._drainageTotal !== nextTotal) {
        this._drainageTraced = nextTraced;
        this._drainageTotal = nextTotal;
        changed = true;
      }
    }
    if (weatherSnapshot) {
      const nextWeather = Boolean(weatherSnapshot.enabled);
      if (this._weatherEnabled !== nextWeather) {
        this._weatherEnabled = nextWeather;
        changed = true;
      }
      if (stormAction && (weatherSnapshot.rainIntensity ?? 0) >= 0.45) {
        this._stormActions += 1;
        changed = true;
      }
    }
    if (tideSnapshot) {
      const nextTidal = Boolean(tideSnapshot.enabled);
      if (this._tidalEnabled !== nextTidal) {
        this._tidalEnabled = nextTidal;
        changed = true;
      }
      if (tidalAction && (tideSnapshot.tideLevel ?? 0) >= 0.55) {
        this._highTideActions += 1;
        changed = true;
      }
    }
    if (changed) {
      this._emit();
    }
  }

  update(
    dt,
    { playerCenterX = 0, playerCenterY = 0, pollutionZones = [], dynamicHazards = [] } = {}
  ) {
    const safeDt = Math.max(0, dt);
    this._timer.update(safeDt);
    const elapsed = this._timer.getElapsedSeconds();

    let hazardIntensity = 0;
    for (const zone of pollutionZones) {
      const zoneRadius = (zone.radius ?? 96) * 1.15;
      const dist = distance(playerCenterX, playerCenterY, zone.x, zone.y);
      if (dist < zoneRadius) {
        const proximity = 1 - dist / zoneRadius;
        const severityWeight =
          zone.severity === "high" ? 78 : zone.severity === "elevated" ? 56 : 36;
        hazardIntensity = Math.max(hazardIntensity, severityWeight * (0.45 + 0.55 * proximity));
      }
    }

    for (const vent of dynamicHazards) {
      const period = vent.cycleSeconds ?? 5.5;
      const activeDuration = vent.activeSeconds ?? 2.6;
      const phase = ((elapsed + (vent.phaseOffset ?? 0)) % period + period) % period;
      const isActive = phase >= period - activeDuration;
      if (!isActive) continue;
      const ventRadius = vent.radius ?? 86;
      const dist = distance(playerCenterX, playerCenterY, vent.x, vent.y);
      if (dist < ventRadius) {
        const proximity = 1 - dist / ventRadius;
        hazardIntensity = Math.max(hazardIntensity, 84 * (0.5 + 0.5 * proximity));
      }
    }

    const targetSafety = clamp(100 - hazardIntensity, 10, 100);
    const safetyRate =
      targetSafety < this._safety
        ? 3.2 * this._hazardConfig.drainMultiplier
        : 2.2 * this._hazardConfig.recoveryMultiplier;
    this._safety += (targetSafety - this._safety) * clamp(safeDt * safetyRate, 0, 1);

    const threshold = this._hazardConfig.safetyThreshold;
    if (this._safety < threshold) {
      const drain =
        ((threshold - this._safety) / 30) * 6 * this._hazardConfig.drainMultiplier * safeDt;
      this._health = clamp(this._health - drain, 0, 100);
    } else if (this._safety >= 65 && this._health < 100) {
      const recover = 2.5 * this._hazardConfig.recoveryMultiplier * safeDt;
      this._health = clamp(this._health + recover, 0, 100);
    }

    const wholeSec = Math.floor(this._timer.getElapsedSeconds());
    const roundedHealth = Math.round(this._health);
    const roundedSafety = Math.round(this._safety);

    if (
      wholeSec !== this._lastSecond ||
      roundedHealth !== this._lastRoundedHealth ||
      roundedSafety !== this._lastRoundedSafety
    ) {
      this._lastSecond = wholeSec;
      this._lastRoundedHealth = roundedHealth;
      this._lastRoundedSafety = roundedSafety;
      this._emit();
    }
  }

  getObjectives() {
    return this._objectivesConfig.map((obj) => {
      if (obj.type === "collect" || obj.id === "collect-evidence") {
        return {
          id: obj.id,
          label: obj.label,
          current: this._evidenceCollected,
          target: this._targetEvidenceCount,
          completed:
            this._targetEvidenceCount > 0 && this._evidenceCollected >= this._targetEvidenceCount,
        };
      }
      if (obj.type === "inspect" || obj.id === "inspect-evidence") {
        return {
          id: obj.id,
          label: obj.label,
          current: this._evidenceInspected,
          target: this._targetEvidenceCount,
          completed:
            this._targetEvidenceCount > 0 && this._evidenceInspected >= this._targetEvidenceCount,
        };
      }
      if (obj.type === "drainage" || obj.id === "trace-drainage") {
        const target = Math.max(0, Number(obj.target ?? this._targetDrainageCount) || 0);
        return {
          id: obj.id,
          label: obj.label,
          current: this._drainageTraced,
          target,
          completed: target <= 0 || this._drainageTraced >= target,
        };
      }
      if (obj.type === "runoff" || obj.id === "trace-runoff") {
        const target = Math.max(0, Number(obj.target ?? this._targetRunoffTrails) || 0);
        return {
          id: obj.id,
          label: obj.label,
          current: this._trailsTraced,
          target,
          completed: target <= 0 || this._trailsTraced >= target,
        };
      }
      if (obj.type === "marine" || obj.id === "trace-marine") {
        const target = Math.max(0, Number(obj.target ?? this._targetMarineTrails) || 0);
        return {
          id: obj.id,
          label: obj.label,
          current: this._trailsTraced,
          target,
          completed: target <= 0 || this._trailsTraced >= target,
        };
      }
      const sourceTarget = Math.max(1, this._totalTrueSources || 1);
      return {
        id: obj.id,
        label: obj.label,
        current: Math.min(sourceTarget, this._confirmedSourcesCount),
        target: sourceTarget,
        completed: this._sourceConfirmed,
      };
    });
  }

  getSnapshot() {
    const elapsedSeconds = this._timer.getElapsedSeconds();
    const safety = Math.round(this._safety);
    const health = Math.round(this._health);
    const safetyStatus =
      safety >= 70 ? "safe" : safety >= this._hazardConfig.safetyThreshold ? "caution" : "hazard";
    const timeLimitSeconds = this._timeLimitSeconds;
    const remainingSeconds =
      timeLimitSeconds > 0 ? Math.max(0, timeLimitSeconds - elapsedSeconds) : null;
    const isTimeExpired = timeLimitSeconds > 0 && elapsedSeconds >= timeLimitSeconds;
    const isHealthDepleted = health <= 0;

    return {
      elapsedSeconds,
      formattedTime: formatDuration(elapsedSeconds),
      timeLimitSeconds,
      formattedTimeLimit: timeLimitSeconds > 0 ? formatDuration(timeLimitSeconds) : null,
      remainingSeconds,
      formattedRemainingTime: remainingSeconds !== null ? formatDuration(remainingSeconds) : null,
      isTimeExpired,
      isHealthDepleted,
      score: this._score,
      health,
      maxHealth: 100,
      safety,
      maxSafety: 100,
      safetyStatus,
      evidenceCollected: this._evidenceCollected,
      evidenceInspected: this._evidenceInspected,
      targetEvidenceCount: this._targetEvidenceCount,
      categoryCounts: this._categoryCounts,
      sourceConfirmed: this._sourceConfirmed,
      confirmedSourcesCount: this._confirmedSourcesCount,
      totalTrueSources: this._totalTrueSources,
      drainageTraced: this._drainageTraced,
      drainageTotal: this._drainageTotal,
      targetDrainageCount: this._targetDrainageCount,
      trailsTraced: this._trailsTraced,
      trailsTotal: this._trailsTotal,
      targetRunoffTrails: this._targetRunoffTrails,
      weatherEnabled: this._weatherEnabled,
      stormActions: this._stormActions,
      tidalEnabled: this._tidalEnabled,
      targetMarineTrails: this._targetMarineTrails,
      highTideActions: this._highTideActions,
      objectives: this.getObjectives(),
    };
  }

  _emit() {
    this._eventBus?.emit(EVENTS.HUD_UPDATED, this.getSnapshot());
  }
}
