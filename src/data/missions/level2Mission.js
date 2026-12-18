import { createPollutionTrail, createPollutionZone, createSourceCandidate } from "../../environments/MapPointFactory.js";
import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[1];

const EXTENDED_TRAILS = Object.freeze([
  ...baseLevel.pollutionTrails,
  createPollutionTrail("l2-trail-branch", {
    label: "Crosswind Solvent Eddy",
    isTrueSource: true,
    sourceId: "l2-src-true",
    nodes: [
      { x: 1765, y: 785, concentration: 72, label: "Drum Vapor Eddy" },
      { x: 1665, y: 700, concentration: 86, label: "Plant Leeward Plume" },
      { x: 1585, y: 645, concentration: 92, label: "Damper Exhaust Rim" },
    ],
  }),
  createPollutionTrail("l2-trail-false-2", {
    label: "East Kiln Sulfur Decoy",
    isTrueSource: false,
    sourceId: "l2-src-false-2",
    nodes: [
      { x: 1860, y: 610, concentration: 64, label: "Windblown Kiln Soot" },
      { x: 2080, y: 660, concentration: 48, label: "Diluting Ash Trace" },
      { x: 2230, y: 645, concentration: 31, label: "Old Flue Residue" },
    ],
  }),
]);

const EXTENDED_SOURCES = Object.freeze([
  ...baseLevel.sourceCandidates,
  createSourceCandidate("l2-src-false-2", 2295, 635, {
    title: "Decommissioned Kiln Flue",
    isTrueSource: false,
    sector: "East Kiln Row",
    description: "Cold idle stack emitting trace residual soot — concentrations drop on approach.",
  }),
]);

const EXTENDED_ZONES = Object.freeze([
  ...baseLevel.pollutionZones,
  createPollutionZone("l2-pz-4", 845, 535, {
    label: "West Pipe Leachate Spill",
    severity: "elevated",
    reading: 76,
    radius: 95,
  }),
  createPollutionZone("l2-pz-5", 1775, 735, {
    label: "Solvent Barrel Acid Vapor",
    severity: "high",
    reading: 91,
    radius: 115,
  }),
]);

const STEAM_VENT_HAZARDS = Object.freeze([
  { id: "l2-vent-1", x: 960, y: 655, radius: 82, cycleSeconds: 5.5, activeSeconds: 2.5, phaseOffset: 0.4, label: "Catwalk West Steam Valve" },
  { id: "l2-vent-2", x: 1365, y: 675, radius: 86, cycleSeconds: 5.5, activeSeconds: 2.5, phaseOffset: 2.6, label: "Venting Yard Relief Jet" },
  { id: "l2-vent-3", x: 1940, y: 685, radius: 84, cycleSeconds: 6.0, activeSeconds: 2.6, phaseOffset: 1.4, label: "Kiln Row Pressure Vent" },
]);

/**
 * Level 02 Mission Configuration — Smokestack Row (Industrial Hazards & Investigation Challenges).
 */
export const LEVEL_2_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Dense industrial smog, crosswind trails, deceptive routes & pressurized steam vents.",
  },
  objectives: [
    { id: "collect-evidence", label: "Gather 5 ash, pipe & venting samples", type: "collect", required: true },
    { id: "inspect-evidence", label: "Verify all 5 samples in Locker [N]", type: "inspect", required: true },
    { id: "confirm-source", label: "Confirm Damper (after 3+ samples)", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Unfiltered Night Venting Damper",
    trails: EXTENDED_TRAILS,
    candidates: EXTENDED_SOURCES,
    minEvidenceToConfirm: 3,
    falseLeadScoreDelta: -25,
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    zones: EXTENDED_ZONES,
    dynamicHazards: STEAM_VENT_HAZARDS,
    drainMultiplier: 1.15,
    recoveryMultiplier: 0.9,
    safetyThreshold: 45,
    advisory: "5 toxic smog zones + 3 pulsing steam vents! Collect >=3 samples before locking true culprit.",
  },
  difficulty: {
    targetTimeSeconds: 220,
    timeLimitSeconds: 280,
    passingScore: 720,
  },
});
