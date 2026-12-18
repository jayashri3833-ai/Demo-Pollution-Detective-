import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[0];

/**
 * Level 01 Mission Configuration — Whispering Creek (Beginner).
 */
export const LEVEL_1_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Sunlit morning mist across Whispering Creek Nature Park, stone trails & timber footbridge.",
  },
  objectives: [
    { id: "collect-evidence", label: "Collect creek samples & valve logs", type: "collect", required: true },
    { id: "inspect-evidence", label: "Analyze dye samples in locker [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Dye Mill Outfall Pipe", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Dye Mill Outfall Pipe",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 0.8,
    recoveryMultiplier: 1.2,
    safetyThreshold: 40,
    advisory: "Mild chemical dye vapors near the East Outfall.",
  },
  difficulty: {
    targetTimeSeconds: 240,
    passingScore: 550,
  },
});
