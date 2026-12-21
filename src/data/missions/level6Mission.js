import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[5];

/**
 * Level 06 Mission Configuration — Summit Reservoir (Integrated Final Ecosystem).
 */
export const LEVEL_6_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Integrated 3600px watershed connecting river headwaters, farms, refineries, city streets & coastal bay.",
  },
  objectives: [
    { id: "collect-evidence", label: "Collect samples across all 5 ecosystem zones", type: "collect", required: true },
    { id: "inspect-evidence", label: "Correlate all 6 watershed specimens [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Convergent Gatehouse Bypass", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Convergent Gatehouse Bypass & Outfall",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.65,
    recoveryMultiplier: 0.75,
    safetyThreshold: 50,
    advisory: "Severe convergent toxins near Refinery Effluent Pipe and Coastal Gatehouse.",
  },
  difficulty: {
    targetTimeSeconds: 180,
    passingScore: 950,
  },
});
