import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[5];

/**
 * Level 06 Mission Configuration — Summit Reservoir (Expert).
 */
export const LEVEL_6_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "High-altitude alpine headwaters under multi-source toxin threat.",
  },
  objectives: [
    { id: "collect-evidence", label: "Collect tributary, core & override proof", type: "collect", required: true },
    { id: "inspect-evidence", label: "Correlate all 6 reservoir specimens [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Illegal Gatehouse Bypass", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Illegal Gatehouse Bypass & Cache",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.65,
    recoveryMultiplier: 0.75,
    safetyThreshold: 50,
    advisory: "Severe chlorinated solvent exposure near Spruce Clearing and Gatehouse.",
  },
  difficulty: {
    targetTimeSeconds: 180,
    passingScore: 950,
  },
});
