import { LEVELS_DATA } from "../levelsData.js";
import {
  createPollutionTrail,
  createPollutionZone,
  createSourceCandidate,
} from "../../environments/MapPointFactory.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[4];

const TIDAL_MECHANICS = Object.freeze({
  phases: Object.freeze([
    Object.freeze({
      id: "rising",
      label: "Incoming Flood Tide",
      durationSeconds: 9,
      tideLevel: 0.62,
      shorelineShiftY: -22,
      spillSpread: 0.68,
      currentSpeed: 1.45,
      pollutionBoost: 6,
    }),
    Object.freeze({
      id: "high",
      label: "King High Tide",
      durationSeconds: 9,
      tideLevel: 1.0,
      shorelineShiftY: -44,
      spillSpread: 1.0,
      currentSpeed: 2.0,
      pollutionBoost: 14,
    }),
    Object.freeze({
      id: "ebbing",
      label: "Ebbing Outflow Tide",
      durationSeconds: 8,
      tideLevel: 0.42,
      shorelineShiftY: -10,
      spillSpread: 0.55,
      currentSpeed: -1.35,
      pollutionBoost: 4,
    }),
    Object.freeze({
      id: "low",
      label: "Low Tide Flats",
      durationSeconds: 7,
      tideLevel: 0.0,
      shorelineShiftY: 16,
      spillSpread: 0.34,
      currentSpeed: -0.75,
      pollutionBoost: -4,
    }),
  ]),
  oilSpills: Object.freeze([
    Object.freeze({
      id: "l5-spill-cove",
      label: "Ballast Outfall Oil Slick",
      x: 1755,
      y: 775,
      baseRadius: 88,
      spreadRangeX: 34,
      tideShiftFactor: 0.85,
      baseReading: 74,
    }),
    Object.freeze({
      id: "l5-spill-beach",
      label: "West Beach Tarball Wash",
      x: 1035,
      y: 790,
      baseRadius: 80,
      spreadRangeX: 28,
      tideShiftFactor: 0.82,
      baseReading: 64,
    }),
    Object.freeze({
      id: "l5-spill-mangrove",
      label: "Estuary Mangrove Sheen",
      x: 685,
      y: 605,
      baseRadius: 84,
      spreadRangeX: 22,
      tideShiftFactor: 0.42,
      baseReading: 68,
    }),
    Object.freeze({
      id: "l5-spill-breakwater",
      label: "Breakwater Brine Surge",
      x: 2085,
      y: 760,
      baseRadius: 82,
      spreadRangeX: 30,
      tideShiftFactor: 0.8,
      baseReading: 72,
    }),
  ]),
});

const EXTENDED_TRAILS = Object.freeze([
  ...baseLevel.pollutionTrails,
  createPollutionTrail("l5-trail-oil-beach", {
    label: "High-Tide Tarball Wash",
    isTrueSource: true,
    sourceId: "l5-src-true",
    nodes: [
      { x: 1040, y: 745, concentration: 58, label: "Tarball Surf Line" },
      { x: 1745, y: 725, concentration: 86, label: "Submerged Pipe Plume" },
    ],
  }),
  createPollutionTrail("l5-trail-false-2", {
    label: "East Cove Driftwood Eddy",
    isTrueSource: false,
    sourceId: "l5-src-false-2",
    nodes: [
      { x: 1940, y: 785, concentration: 21, label: "Seafoam Shell Drift" },
      { x: 2145, y: 750, concentration: 16, label: "Clean Reef Backwash" },
    ],
  }),
]);

const EXTENDED_SOURCES = Object.freeze([
  ...baseLevel.sourceCandidates,
  createSourceCandidate("l5-src-false-2", 2240, 720, {
    title: "Abandoned Crab Trap Reef",
    isTrueSource: false,
    sector: "East Coral Cove",
    description: "Weathered wooden traps trapping natural seafoam and harmless kelp.",
  }),
]);

const EXTENDED_ZONES = Object.freeze([
  ...baseLevel.pollutionZones,
  createPollutionZone("l5-pz-4", 1045, 765, {
    label: "Tidal Surge Surf Pocket",
    severity: "elevated",
    reading: 68,
    radius: 95,
  }),
  createPollutionZone("l5-pz-5", 340, 610, {
    label: "Saltmarsh Brine Pool",
    severity: "moderate",
    reading: 60,
    radius: 100,
  }),
]);

/**
 * Level 05 Mission Configuration — Tidewater Bay (Coastal & Tidal Mechanics).
 */
export const LEVEL_5_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Tidal swells shifting oil slicks & marine brine hazards across beaches, mangroves & wetlands.",
    tidalMechanics: TIDAL_MECHANICS,
    minMarineTrails: 3,
  },
  objectives: [
    { id: "collect-evidence", label: "Sample wetlands, beach tarballs & outfall brine", type: "collect", required: true },
    { id: "inspect-evidence", label: "Analyze marine pollution specimens [N]", type: "inspect", required: true },
    { id: "trace-marine", label: "Trace 3 marine oil & tidal spill nodes [E]", type: "marine", target: 3, required: true },
    { id: "confirm-source", label: "Confirm Ballast Outfall (after 4+ samples)", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Corroded Offshore Ballast Outfall",
    trails: EXTENDED_TRAILS,
    candidates: EXTENDED_SOURCES,
    minEvidenceToConfirm: 4,
    falseLeadScoreDelta: -30,
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    zones: EXTENDED_ZONES,
    drainMultiplier: 1.4,
    recoveryMultiplier: 0.85,
    safetyThreshold: 48,
    advisory: "King high tides spread oil slicks and hypersaline brine further inland.",
  },
  difficulty: {
    targetTimeSeconds: 200,
    timeLimitSeconds: 300,
    passingScore: 860,
  },
});
