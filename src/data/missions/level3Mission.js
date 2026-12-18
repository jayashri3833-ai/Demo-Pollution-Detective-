import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[2];

/**
 * Level 03 Mission Configuration — Harbor Slip 9 (Moderate).
 */
export const LEVEL_3_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Coastal evening haze across city boulevards, storm drains, manholes & harbor canals.",
  },
  objectives: [
    { id: "collect-evidence", label: "Collect oil slick, nurdle & dock manifests", type: "collect", required: true },
    { id: "inspect-evidence", label: "Verify harbor samples in locker [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Bilge Oil Manifold leak", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Ruptured Bilge Oil Manifold",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.1,
    recoveryMultiplier: 1.0,
    safetyThreshold: 44,
    advisory: "Volatile hydrocarbon fumes concentrated along Service Pier.",
  },
  difficulty: {
    targetTimeSeconds: 210,
    passingScore: 720,
  },
});
