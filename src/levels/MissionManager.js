import { EVENTS } from "../core/config.js";
import { getMissionConfig } from "../data/missions/missionRegistry.js";

/**
 * Coordinates per-level mission configurations, completion checks,
 * rank evaluation, and progressive unlocking of the next investigation case.
 */
export class MissionManager {
  constructor({ registry, saveManager, eventBus }) {
    this.registry = registry;
    this.saveManager = saveManager;
    this.eventBus = eventBus;
    this._completedCurrentRun = false;
  }

  getConfigForLevel(levelId) {
    return getMissionConfig(levelId);
  }

  resetRunState() {
    this._completedCurrentRun = false;
  }

  isMissionSatisfied(hudSnapshot) {
    const objectives = hudSnapshot?.objectives ?? [];
    return objectives.length > 0 && objectives.every((obj) => obj.completed);
  }

  evaluateAndComplete(levelId, hudSnapshot) {
    if (this._completedCurrentRun || !this.isMissionSatisfied(hudSnapshot)) {
      return null;
    }

    const mission = this.getConfigForLevel(levelId);
    const levelDef = this.registry.getById(levelId);
    if (!mission || !levelDef) return null;

    this._completedCurrentRun = true;

    const targetTime = mission.difficulty?.targetTimeSeconds ?? 180;
    const elapsed = hudSnapshot.elapsedSeconds ?? 0;
    const timeBonus = Math.max(0, Math.round((targetTime - elapsed) * 2));
    const safetyBonus = Math.round(((hudSnapshot.health ?? 100) + (hudSnapshot.safety ?? 100)) * 1.5);
    const finalScore = (hudSnapshot.score ?? 0) + timeBonus + safetyBonus;

    const passingScore = mission.difficulty?.passingScore ?? 600;
    const rank =
      finalScore >= passingScore + 450
        ? "S"
        : finalScore >= passingScore + 200
          ? "A"
          : finalScore >= passingScore
            ? "B"
            : "C";

    const nextLevelId = this.registry.getNextLevelId(levelId);
    const nextLevelDef = nextLevelId ? this.registry.getById(nextLevelId) : null;

    this.saveManager.markLevelCompleted(levelId, {
      evidenceFound: hudSnapshot.evidenceCollected ?? 0,
      score: finalScore,
      nextLevelId,
    });

    const summary = {
      levelId,
      levelNumber: levelDef.number,
      title: levelDef.title,
      difficulty: mission.difficulty.label,
      formattedTime: hudSnapshot.formattedTime,
      baseScore: hudSnapshot.score ?? 0,
      timeBonus,
      safetyBonus,
      finalScore,
      rank,
      nextLevelId,
      nextLevelTitle: nextLevelDef ? nextLevelDef.title : null,
    };

    this.eventBus?.emit(EVENTS.MISSION_COMPLETED, summary);
    return summary;
  }
}
