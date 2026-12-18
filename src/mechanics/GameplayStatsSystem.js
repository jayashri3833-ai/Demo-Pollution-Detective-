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
 * environmental safety meter, evidence progress, and mission objectives.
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
    this._sourceConfirmed = false;

    this._lastSecond = -1;
    this._lastRoundedHealth = 100;
    this._lastRoundedSafety = 100;
  }

  configureForLevel({ targetEvidenceCount = 0 } = {}) {
    this._timer.reset();
    this._timer.start();
    this._score = 0;
    this._health = 100;
    this._safety = 100;
    this._targetEvidenceCount = targetEvidenceCount;
    this._evidenceCollected = 0;
    this._evidenceInspected = 0;
    this._sourceConfirmed = false;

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

  syncProgress({ evidenceSnapshot = null, traceSnapshot = null } = {}) {
    let changed = false;
    if (evidenceSnapshot) {
      if (
        this._evidenceCollected !== evidenceSnapshot.collectedCount ||
        this._evidenceInspected !== (evidenceSnapshot.inspectedCount ?? 0)
      ) {
        this._evidenceCollected = evidenceSnapshot.collectedCount;
        this._evidenceInspected = evidenceSnapshot.inspectedCount ?? 0;
        this._targetEvidenceCount = evidenceSnapshot.targetCount ?? this._targetEvidenceCount;
        changed = true;
      }
    }
    if (traceSnapshot && this._sourceConfirmed !== Boolean(traceSnapshot.sourceConfirmed)) {
      this._sourceConfirmed = Boolean(traceSnapshot.sourceConfirmed);
      changed = true;
    }
    if (changed) {
      this._emit();
    }
  }

  update(dt, { playerCenterX = 0, playerCenterY = 0, pollutionZones = [] } = {}) {
    const safeDt = Math.max(0, dt);
    this._timer.update(safeDt);

    // Compute ambient environmental hazard near pollution zones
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

    const targetSafety = clamp(100 - hazardIntensity, 10, 100);
    const safetyRate = targetSafety < this._safety ? 3.2 : 2.2;
    this._safety += (targetSafety - this._safety) * clamp(safeDt * safetyRate, 0, 1);

    // Toxic exposure drains health slowly when safety falls below 40%
    if (this._safety < 40) {
      const drain = ((40 - this._safety) / 30) * 6 * safeDt;
      this._health = clamp(this._health - drain, 15, 100);
    } else if (this._safety >= 65 && this._health < 100) {
      this._health = clamp(this._health + 2.5 * safeDt, 0, 100);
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
    return [
      {
        id: "collect-evidence",
        label: "Collect field evidence",
        current: this._evidenceCollected,
        target: this._targetEvidenceCount,
        completed:
          this._targetEvidenceCount > 0 && this._evidenceCollected >= this._targetEvidenceCount,
      },
      {
        id: "inspect-evidence",
        label: "Inspect samples in locker [N]",
        current: this._evidenceInspected,
        target: this._targetEvidenceCount,
        completed:
          this._targetEvidenceCount > 0 && this._evidenceInspected >= this._targetEvidenceCount,
      },
      {
        id: "confirm-source",
        label: "Confirm true pollution source",
        current: this._sourceConfirmed ? 1 : 0,
        target: 1,
        completed: this._sourceConfirmed,
      },
    ];
  }

  getSnapshot() {
    const elapsedSeconds = this._timer.getElapsedSeconds();
    const safety = Math.round(this._safety);
    const health = Math.round(this._health);
    const safetyStatus = safety >= 70 ? "safe" : safety >= 40 ? "caution" : "hazard";

    return {
      elapsedSeconds,
      formattedTime: formatDuration(elapsedSeconds),
      score: this._score,
      health,
      maxHealth: 100,
      safety,
      maxSafety: 100,
      safetyStatus,
      evidenceCollected: this._evidenceCollected,
      evidenceInspected: this._evidenceInspected,
      targetEvidenceCount: this._targetEvidenceCount,
      objectives: this.getObjectives(),
    };
  }

  _emit() {
    this._eventBus?.emit(EVENTS.HUD_UPDATED, this.getSnapshot());
  }
}
