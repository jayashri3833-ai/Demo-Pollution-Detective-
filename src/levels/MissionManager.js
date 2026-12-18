import { EVENTS } from "../core/config.js";
import { getMissionConfig } from "../data/missions/missionRegistry.js";

/**
 * Coordinates per-level mission configurations, completion & failure evaluation,
 * rank/score breakdown, and progressive unlocking of the next investigation case.
 */
export class MissionManager {
  constructor({ registry, saveManager, eventBus }) {
    this.registry = registry;
    this.saveManager = saveManager;
    this.eventBus = eventBus;
    this._endedCurrentRun = false;
  }

  getConfigForLevel(levelId) {
    return getMissionConfig(levelId);
  }

  resetRunState() {
    this._endedCurrentRun = false;
  }

  isMissionSatisfied(hudSnapshot) {
    const objectives = hudSnapshot?.objectives ?? [];
    return objectives.length > 0 && objectives.every((obj) => obj.completed);
  }

  evaluateAndComplete(levelId, hudSnapshot) {
    if (this._endedCurrentRun || !this.isMissionSatisfied(hudSnapshot)) {
      return null;
    }

    const mission = this.getConfigForLevel(levelId);
    const levelDef = this.registry.getById(levelId);
    if (!mission || !levelDef) return null;

    const targetTime = mission.difficulty?.targetTimeSeconds ?? 180;
    const elapsed = hudSnapshot.elapsedSeconds ?? 0;
    const baseScore = hudSnapshot.score ?? 0;
    const timeBonus = Math.max(0, Math.round((targetTime - elapsed) * 2));
    const safetyBonus = Math.round(((hudSnapshot.health ?? 100) + (hudSnapshot.safety ?? 100)) * 1.5);
    const finalScore = baseScore + timeBonus + safetyBonus;
    const passingScore = mission.difficulty?.passingScore ?? 600;

    if (finalScore < passingScore) {
      return this._triggerFailure(
        "insufficient-score",
        levelId,
        mission,
        levelDef,
        hudSnapshot,
        finalScore
      );
    }

    this._endedCurrentRun = true;

    const rank =
      finalScore >= passingScore + 450
        ? "S"
        : finalScore >= passingScore + 200
          ? "A"
          : "B";

    const nextLevelId = this.registry.getNextLevelId(levelId);
    const nextLevelDef = nextLevelId ? this.registry.getById(nextLevelId) : null;

    this.saveManager.markLevelCompleted(levelId, {
      evidenceFound: hudSnapshot.evidenceCollected ?? 0,
      score: finalScore,
      nextLevelId,
    });

    const summary = {
      outcome: "victory",
      levelId,
      levelNumber: levelDef.number,
      title: levelDef.title,
      difficulty: mission.difficulty.label,
      sourceLabel: mission.pollutionSources?.primarySourceLabel ?? "Confirmed Source",
      evidenceCollected: hudSnapshot.evidenceCollected ?? 0,
      evidenceInspected: hudSnapshot.evidenceInspected ?? 0,
      targetEvidenceCount: hudSnapshot.targetEvidenceCount ?? mission.evidence?.targetCount ?? 0,
      sourceConfirmed: Boolean(hudSnapshot.sourceConfirmed),
      formattedTime: hudSnapshot.formattedTime,
      formattedTimeLimit: hudSnapshot.formattedTimeLimit ?? null,
      baseScore,
      timeBonus,
      safetyBonus,
      finalScore,
      passingScore,
      rank,
      nextLevelId,
      nextLevelTitle: nextLevelDef ? nextLevelDef.title : null,
      unlockedMessage: nextLevelDef
        ? `Case ${String(nextLevelDef.number).padStart(2, "0")}: ${nextLevelDef.title} unlocked!`
        : "All six cases completed!",
    };

    this.eventBus?.emit(EVENTS.MISSION_COMPLETED, summary);
    return summary;
  }

  evaluateFailure(levelId, hudSnapshot) {
    if (this._endedCurrentRun || !hudSnapshot) return null;

    let reason = null;
    if (hudSnapshot.isHealthDepleted) {
      reason = "health-depleted";
    } else if (hudSnapshot.isTimeExpired) {
      reason = "time-expired";
    }
    if (!reason) return null;

    const mission = this.getConfigForLevel(levelId);
    const levelDef = this.registry.getById(levelId);
    if (!mission || !levelDef) return null;

    return this._triggerFailure(reason, levelId, mission, levelDef, hudSnapshot, hudSnapshot.score ?? 0);
  }

  _triggerFailure(reason, levelId, mission, levelDef, hudSnapshot, totalScore) {
    this._endedCurrentRun = true;

    const failureHeading =
      reason === "health-depleted"
        ? "Detective Incapacitated"
        : reason === "time-expired"
          ? "Investigation Window Expired"
          : "Passing Score Not Reached";

    const failureDetail =
      reason === "health-depleted"
        ? "Prolonged toxic exposure depleted field health to 0%. Retreat from severe plumes sooner to recover safety."
        : reason === "time-expired"
          ? `Allowed field window (${hudSnapshot.formattedTimeLimit ?? "limit"}) elapsed before closing the case.`
          : `Final score (${totalScore}) fell below the ${mission.difficulty?.passingScore ?? 600} passing requirement.`;

    const summary = {
      outcome: "failure",
      reason,
      failureHeading,
      failureDetail,
      levelId,
      levelNumber: levelDef.number,
      title: levelDef.title,
      difficulty: mission.difficulty?.label ?? levelDef.difficulty,
      evidenceCollected: hudSnapshot.evidenceCollected ?? 0,
      evidenceInspected: hudSnapshot.evidenceInspected ?? 0,
      targetEvidenceCount: hudSnapshot.targetEvidenceCount ?? mission.evidence?.targetCount ?? 0,
      sourceConfirmed: Boolean(hudSnapshot.sourceConfirmed),
      formattedTime: hudSnapshot.formattedTime ?? "00:00",
      formattedTimeLimit: hudSnapshot.formattedTimeLimit ?? null,
      baseScore: hudSnapshot.score ?? 0,
      finalScore: totalScore,
      passingScore: mission.difficulty?.passingScore ?? 600,
      rank: "F",
    };

    this.eventBus?.emit(EVENTS.MISSION_FAILED, summary);
    return summary;
  }
}
