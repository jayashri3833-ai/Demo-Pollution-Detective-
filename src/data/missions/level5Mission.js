import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[4];

/**
 * Level 05 Mission Configuration — Tidewater Bay (Coastal Environment).
 */
export const LEVEL_5_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Sea breeze carrying oil sheen & brine vapors across mangroves, beaches, and wetlands.",
  },
  objectives: [
    { id: "collect-evidence", label: "Sample wetlands, beach tarballs & outfall brine", type: "collect", required: true },
    { id: "inspect-evidence", label: "Analyze marine pollution specimens [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Offshore Ballast Outfall", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Corroded Offshore Ballast Outfall",
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    drainMultiplier: 1.4,
    recoveryMultiplier: 0.85,
    safetyThreshold: 48,
    advisory: "Marine diesel sheen & hypersaline brine pockets near the Ballast Pump House.",
  },
  difficulty: {
    targetTimeSeconds: 200,
    passingScore: 860,
  },
});
