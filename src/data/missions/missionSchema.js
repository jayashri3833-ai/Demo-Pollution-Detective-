/**
 * Shared mission configuration builder and validator for all six levels.
 * Keeps per-level mission configs clean without duplicating boilerplate.
 */

const REQUIRED_MISSION_SECTIONS = [
  "levelId",
  "environment",
  "objectives",
  "pollutionSources",
  "evidence",
  "hazards",
  "difficulty",
];

export function defineMissionConfig(baseLevel, missionSpec) {
  const config = {
    levelId: baseLevel.id,
    number: baseLevel.number,
    title: baseLevel.title,
    environment: Object.freeze({
      biome: baseLevel.biome,
      mapSize: baseLevel.mapSize,
      bounds: baseLevel.bounds,
      spawn: baseLevel.spawn,
      palette: baseLevel.palette,
      obstacles: baseLevel.obstacles,
      weatherNote: missionSpec.environment?.weatherNote ?? `${baseLevel.biome} field survey`,
      drainageNetwork: missionSpec.environment?.drainageNetwork ?? null,
      minDrainageJunctions: missionSpec.environment?.minDrainageJunctions ?? 0,
      weatherRunoff: missionSpec.environment?.weatherRunoff ?? null,
      minRunoffTrails: missionSpec.environment?.minRunoffTrails ?? 0,
      tidalMechanics: missionSpec.environment?.tidalMechanics ?? null,
      minMarineTrails: missionSpec.environment?.minMarineTrails ?? 0,
    }),
    objectives: Object.freeze(
      (missionSpec.objectives ?? []).map((obj) => Object.freeze({ ...obj }))
    ),
    pollutionSources: Object.freeze({
      pollutantType: baseLevel.pollutantType,
      initialReading: baseLevel.initialReading,
      trails: missionSpec.pollutionSources?.trails ?? baseLevel.pollutionTrails ?? [],
      candidates: missionSpec.pollutionSources?.candidates ?? baseLevel.sourceCandidates ?? [],
      primarySourceLabel: missionSpec.pollutionSources?.primarySourceLabel ?? "",
      minEvidenceToConfirm: missionSpec.pollutionSources?.minEvidenceToConfirm ?? 0,
      falseLeadScoreDelta: missionSpec.pollutionSources?.falseLeadScoreDelta ?? 40,
    }),
    evidence: Object.freeze({
      targetCount: baseLevel.targetEvidenceCount,
      items: missionSpec.evidence?.items ?? baseLevel.investigationPoints ?? [],
      requiredCategories: Object.freeze(
        missionSpec.evidence?.requiredCategories ?? ["water_sample", "soil_sample", "pollution_evidence"]
      ),
    }),
    hazards: Object.freeze({
      zones: missionSpec.hazards?.zones ?? baseLevel.pollutionZones ?? [],
      dynamicHazards: Object.freeze(missionSpec.hazards?.dynamicHazards ?? []),
      drainMultiplier: missionSpec.hazards?.drainMultiplier ?? 1.0,
      recoveryMultiplier: missionSpec.hazards?.recoveryMultiplier ?? 1.0,
      safetyThreshold: missionSpec.hazards?.safetyThreshold ?? 40,
      advisory: missionSpec.hazards?.advisory ?? "Monitor exposure near active contamination plumes.",
    }),
    difficulty: Object.freeze({
      label: baseLevel.difficulty,
      tier: baseLevel.difficultyTier ?? 1,
      targetTimeSeconds: missionSpec.difficulty?.targetTimeSeconds ?? 180,
      timeLimitSeconds:
        missionSpec.difficulty?.timeLimitSeconds ??
        Math.round((missionSpec.difficulty?.targetTimeSeconds ?? 180) * 1.5),
      passingScore: missionSpec.difficulty?.passingScore ?? 600,
    }),
    reportTemplate: missionSpec.reportTemplate ? Object.freeze({ ...missionSpec.reportTemplate }) : null,
  };

  for (const section of REQUIRED_MISSION_SECTIONS) {
    if (!config[section]) {
      throw new Error(`Mission config for "${baseLevel.id}" missing section "${section}".`);
    }
  }

  return Object.freeze(config);
}
