import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[4];

/**
 * Level 05 Mission Configuration — Metro Rail Yard (Hard).
 */
export const LEVEL_5_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Overcast transit corridor with industrial coolant & acoustic spikes.",
  },
  objectives: [
    { id: "collect-evidence", label: "Collect washout, brake-dust & rail logs", type: "collect", required: true },
    { id: "inspect-evidence", label: "Analyze heavy-metal specimens [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Unlined Washout & Coolant Pit", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Unlined Washout & Coolant Pit",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.4,
    recoveryMultiplier: 0.85,
    safetyThreshold: 48,
    advisory: "Heavy-metal dust and glycol vapors across Maintenance Bay.",
  },
  difficulty: {
    targetTimeSeconds: 190,
    passingScore: 860,
  },
});
