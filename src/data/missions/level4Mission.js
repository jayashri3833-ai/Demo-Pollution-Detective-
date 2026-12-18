import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[3];

/**
 * Level 04 Mission Configuration — Greenfield Basin (Challenging).
 */
export const LEVEL_4_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Humid valley air carrying agricultural chemical runoff.",
  },
  objectives: [
    { id: "collect-evidence", label: "Sample ditches, pad soil & spray ledgers", type: "collect", required: true },
    { id: "inspect-evidence", label: "Run lab analysis on basin samples [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Broken Backflow Valve", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Broken Backflow Injection Valve",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.25,
    recoveryMultiplier: 0.9,
    safetyThreshold: 45,
    advisory: "Organophosphate pesticide aerosol pockets near Pallet Pad.",
  },
  difficulty: {
    targetTimeSeconds: 200,
    passingScore: 780,
  },
});
