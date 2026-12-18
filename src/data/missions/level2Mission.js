import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[1];

/**
 * Level 02 Mission Configuration — Smokestack Row (Easy).
 */
export const LEVEL_2_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Hazy industrial smog, active chimneys, drainage outfalls & effluent canal.",
  },
  objectives: [
    { id: "collect-evidence", label: "Gather ash soil, runoff & venting records", type: "collect", required: true },
    { id: "inspect-evidence", label: "Inspect particulate evidence [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Night Venting Damper", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Unfiltered Night Venting Damper",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 0.95,
    recoveryMultiplier: 1.05,
    safetyThreshold: 42,
    advisory: "Elevated PM2.5 particulate clouds near Boiler House and Venting Plant.",
  },
  difficulty: {
    targetTimeSeconds: 220,
    passingScore: 650,
  },
});
