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

  evaluateAndComplete(levelId, hudSnapshot, { traceSnapshot = null, evidenceSnapshot = null } = {}) {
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
    const drainageTraced = hudSnapshot.drainageTraced ?? 0;
    const drainageTotal = hudSnapshot.drainageTotal ?? 0;
    const minDrainage = mission.environment?.minDrainageJunctions ?? 0;
    const drainageBonus = drainageTotal > 0 ? drainageTraced * 30 : 0;
    const weatherEnabled = Boolean(hudSnapshot.weatherEnabled || mission.environment?.weatherRunoff);
    const trailsTraced = hudSnapshot.trailsTraced ?? 0;
    const trailsTotal = hudSnapshot.trailsTotal ?? 0;
    const minRunoffTrails = mission.environment?.minRunoffTrails ?? 0;
    const stormActions = hudSnapshot.stormActions ?? 0;
    const runoffBonus = weatherEnabled ? trailsTraced * 20 + stormActions * 15 : 0;
    const tidalEnabled = Boolean(hudSnapshot.tidalEnabled || mission.environment?.tidalMechanics);
    const minMarineTrails = mission.environment?.minMarineTrails ?? 0;
    const highTideActions = hudSnapshot.highTideActions ?? 0;
    const tidalBonus = tidalEnabled ? trailsTraced * 25 + highTideActions * 20 : 0;
    const confirmedSourcesCount =
      hudSnapshot.confirmedSourcesCount ??
      traceSnapshot?.confirmedSourcesCount ??
      (hudSnapshot.sourceConfirmed ? 1 : 0);
    const totalTrueSources = hudSnapshot.totalTrueSources ?? traceSnapshot?.totalTrueSources ?? 1;
    const multiSourceBonus = totalTrueSources > 1 ? confirmedSourcesCount * 100 : 0;
    const finalScore =
      baseScore + timeBonus + safetyBonus + drainageBonus + runoffBonus + tidalBonus + multiSourceBonus;
    const passingScore = mission.difficulty?.passingScore ?? 600;

    const requiredCategories = mission.evidence?.requiredCategories ?? [];
    const categorySummary = this._formatCategorySummary(hudSnapshot.categoryCounts, requiredCategories);
    const categoriesSatisfied = this._hasRequiredCategories(hudSnapshot.categoryCounts, requiredCategories);
    const drainageSatisfied = minDrainage <= 0 || drainageTraced >= minDrainage;
    const drainageSummary =
      drainageTotal > 0 ? `${drainageTraced}/${drainageTotal} junctions traced` : null;
    const runoffSatisfied = minRunoffTrails <= 0 || trailsTraced >= minRunoffTrails;
    const runoffSummary = weatherEnabled
      ? `${trailsTraced} trail nodes • ${stormActions} rain field actions`
      : null;
    const marineSatisfied = minMarineTrails <= 0 || trailsTraced >= minMarineTrails;
    const tidalSummary = tidalEnabled
      ? `${trailsTraced} marine nodes • ${highTideActions} flood/high-tide actions`
      : null;

    if (!categoriesSatisfied) {
      return this._triggerFailure(
        "missing-categories",
        levelId,
        mission,
        levelDef,
        hudSnapshot,
        finalScore
      );
    }

    if (!drainageSatisfied) {
      return this._triggerFailure(
        "insufficient-drainage",
        levelId,
        mission,
        levelDef,
        hudSnapshot,
        finalScore
      );
    }

    if (!runoffSatisfied) {
      return this._triggerFailure(
        "insufficient-runoff",
        levelId,
        mission,
        levelDef,
        hudSnapshot,
        finalScore
      );
    }

    if (!marineSatisfied) {
      return this._triggerFailure(
        "insufficient-marine",
        levelId,
        mission,
        levelDef,
        hudSnapshot,
        finalScore
      );
    }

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

    const investigationReport = this._buildInvestigationReport({
      levelDef,
      mission,
      hudSnapshot,
      traceSnapshot,
      evidenceSnapshot,
      finalScore,
      rank,
    });

    const summary = {
      outcome: "victory",
      levelId,
      levelNumber: levelDef.number,
      title: levelDef.title,
      difficulty: mission.difficulty.label,
      isFinalMission: levelDef.number === 6,
      sourceLabel: mission.pollutionSources?.primarySourceLabel ?? "Confirmed Source",
      evidenceCollected: hudSnapshot.evidenceCollected ?? 0,
      evidenceInspected: hudSnapshot.evidenceInspected ?? 0,
      targetEvidenceCount: hudSnapshot.targetEvidenceCount ?? mission.evidence?.targetCount ?? 0,
      categorySummary,
      categoriesSatisfied,
      sourceConfirmed: Boolean(hudSnapshot.sourceConfirmed),
      confirmedSourcesCount,
      totalTrueSources,
      multiSourceBonus,
      drainageTraced,
      drainageTotal,
      minDrainage,
      drainageSatisfied,
      drainageSummary,
      drainageBonus,
      weatherEnabled,
      trailsTraced,
      trailsTotal,
      minRunoffTrails,
      stormActions,
      runoffSatisfied,
      runoffSummary,
      runoffBonus,
      tidalEnabled,
      minMarineTrails,
      highTideActions,
      marineSatisfied,
      tidalSummary,
      tidalBonus,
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
      investigationReport,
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
    const requiredCategories = mission.evidence?.requiredCategories ?? [];
    const categorySummary = this._formatCategorySummary(hudSnapshot.categoryCounts, requiredCategories);
    const categoriesSatisfied = this._hasRequiredCategories(hudSnapshot.categoryCounts, requiredCategories);

    const failureHeading =
      reason === "health-depleted"
        ? "Detective Incapacitated"
        : reason === "time-expired"
          ? "Investigation Window Expired"
          : reason === "missing-categories"
            ? "Incomplete Forensic Categories"
            : reason === "insufficient-drainage"
              ? "Incomplete Drainage Tracking"
              : reason === "insufficient-runoff"
                ? "Incomplete Runoff Tracking"
                : reason === "insufficient-marine"
                  ? "Incomplete Marine Tracking"
                  : "Passing Score Not Reached";

    const minDrainage = mission.environment?.minDrainageJunctions ?? 0;
    const drainageTraced = hudSnapshot.drainageTraced ?? 0;
    const drainageTotal = hudSnapshot.drainageTotal ?? 0;
    const weatherEnabled = Boolean(hudSnapshot.weatherEnabled || mission.environment?.weatherRunoff);
    const trailsTraced = hudSnapshot.trailsTraced ?? 0;
    const minRunoffTrails = mission.environment?.minRunoffTrails ?? 0;
    const tidalEnabled = Boolean(hudSnapshot.tidalEnabled || mission.environment?.tidalMechanics);
    const minMarineTrails = mission.environment?.minMarineTrails ?? 0;

    const failureDetail =
      reason === "health-depleted"
        ? "Prolonged toxic exposure depleted field health to 0%. Retreat from severe plumes sooner to recover safety."
        : reason === "time-expired"
          ? `Allowed field window (${hudSnapshot.formattedTimeLimit ?? "limit"}) elapsed before closing the case.`
          : reason === "missing-categories"
            ? "Required water, soil, and facility evidence categories were not all secured."
            : reason === "insufficient-drainage"
              ? `Only ${drainageTraced}/${minDrainage} required storm sewer junctions were traced.`
              : reason === "insufficient-runoff"
                ? `Only ${trailsTraced}/${minRunoffTrails} required agricultural runoff trail nodes were traced.`
                : reason === "insufficient-marine"
                  ? `Only ${trailsTraced}/${minMarineTrails} required marine oil & tidal spill nodes were traced.`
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
      categorySummary,
      categoriesSatisfied,
      drainageTraced,
      drainageTotal,
      minDrainage,
      drainageSummary:
        drainageTotal > 0 ? `${drainageTraced}/${drainageTotal} junctions traced` : null,
      weatherEnabled,
      trailsTraced,
      minRunoffTrails,
      runoffSummary: weatherEnabled ? `${trailsTraced}/${minRunoffTrails} runoff nodes` : null,
      tidalEnabled,
      minMarineTrails,
      tidalSummary: tidalEnabled ? `${trailsTraced}/${minMarineTrails} marine nodes` : null,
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

  _buildInvestigationReport({
    levelDef,
    mission,
    hudSnapshot,
    traceSnapshot,
    evidenceSnapshot,
    finalScore,
    rank,
  }) {
    const progress = this.saveManager.load();
    const allLevels = this.registry.getAll();
    let completedCases = 0;
    let totalCampaignScore = 0;
    let totalEvidenceSecured = 0;

    for (const def of allLevels) {
      const saved = progress.levels?.[def.id];
      if (saved?.completed) completedCases += 1;
      totalCampaignScore += saved?.bestScore ?? 0;
      totalEvidenceSecured += saved?.evidenceFound ?? 0;
    }

    const agencyGrade =
      completedCases >= allLevels.length
        ? rank === "S"
          ? "MASTER ECO DETECTIVE"
          : "SENIOR WATERSHED INVESTIGATOR"
        : "FIELD INVESTIGATOR";

    const rawSources = traceSnapshot?.sources ?? mission.pollutionSources?.candidates ?? [];
    const confirmedSources = rawSources
      .filter((src) => src.isTrueSource && (!traceSnapshot || src.status === "confirmed"))
      .map((src) => ({
        id: src.id,
        title: src.title,
        sector: src.sector,
        description: src.description,
      }));
    const falseLeadsCleared = rawSources.filter(
      (src) => !src.isTrueSource && src.status === "false_lead"
    ).length;

    const evidenceItems = evidenceSnapshot?.items ?? mission.evidence?.items ?? [];
    const keyFindings = evidenceItems.slice(0, 6).map((item) => ({
      id: item.id,
      title: item.title,
      sector: item.sector,
      evidenceBadge: item.evidenceBadge ?? (item.evidenceType === "water_sample" ? "WATER" : item.evidenceType === "soil_sample" ? "SOIL" : "EVIDENCE"),
      labFindings: item.labFindings,
    }));

    return {
      caseCode: `CASE-${String(levelDef.number).padStart(2, "0")} • G0500`,
      watershedScope:
        mission.reportTemplate?.watershedScope ?? `${levelDef.title} (${mission.environment.biome})`,
      executiveSummary:
        mission.reportTemplate?.executiveSummary ??
        `${levelDef.title} contamination traced and verified with ${hudSnapshot.evidenceCollected ?? 0} analyzed specimens.`,
      confirmedSources,
      falseLeadsCleared,
      evidenceSummary: this._formatCategorySummary(hudSnapshot.categoryCounts),
      keyFindings,
      remediationActions: mission.reportTemplate?.remediationActions ?? [
        `Isolate ${mission.pollutionSources?.primarySourceLabel || "verified culprit"} and remediate impacted watershed zones.`,
      ],
      campaignSummary: {
        completedCases,
        totalCases: allLevels.length,
        totalCampaignScore,
        totalEvidenceSecured,
        caseFinalScore: finalScore,
        agencyGrade,
      },
    };
  }

  _hasRequiredCategories(categoryCounts, requiredCategories) {
    if (!categoryCounts || !requiredCategories?.length) return true;
    return requiredCategories.every((cat) => (categoryCounts[cat]?.collected ?? 0) > 0);
  }

  _formatCategorySummary(categoryCounts) {
    if (!categoryCounts) return null;
    const soil = categoryCounts.soil_sample?.collected ?? 0;
    const water = categoryCounts.water_sample?.collected ?? 0;
    const logs = categoryCounts.pollution_evidence?.collected ?? 0;
    return `Soil ${soil} • Water ${water} • Records ${logs}`;
  }
}
