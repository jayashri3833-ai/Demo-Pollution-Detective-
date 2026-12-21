import { LEVELS_DATA } from "../levelsData.js";
import {
  createPollutionTrail,
  createPollutionZone,
  createSourceCandidate,
} from "../../environments/MapPointFactory.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[5];

const DRAINAGE_NETWORK = Object.freeze({
  junctions: Object.freeze([
    Object.freeze({
      id: "l6-junc-ref",
      x: 1815,
      y: 690,
      label: "Refinery Intercept Vault",
      contamination: "high",
      flowNote: "High-solvent effluent forced east into Waterfront storm interceptor.",
    }),
    Object.freeze({
      id: "l6-junc-main",
      x: 2280,
      y: 676,
      label: "West Avenue Collector",
      contamination: "high",
      flowNote: "Refinery solvents mixing with urban roadway runoff.",
    }),
    Object.freeze({
      id: "l6-junc-manhole",
      x: 2465,
      y: 676,
      label: "Metro Telemetry Manhole",
      contamination: "high",
      flowNote: "Tampered sensor node routing toxins toward Estuary Gatehouse.",
    }),
    Object.freeze({
      id: "l6-junc-gate",
      x: 2975,
      y: 680,
      label: "Estuary Outfall Gate",
      contamination: "high",
      flowNote: "Bypass discharge spilling combined watershed load into Tidewater Bay.",
    }),
    Object.freeze({
      id: "l6-junc-clean",
      x: 2380,
      y: 540,
      label: "North Municipal Rain Line",
      contamination: "clean",
      flowNote: "Uncontaminated municipal stormwater prior to Avenue Collector.",
    }),
  ]),
  segments: Object.freeze([
    Object.freeze({ from: "l6-junc-ref", to: "l6-junc-main", contamination: "high" }),
    Object.freeze({ from: "l6-junc-main", to: "l6-junc-manhole", contamination: "high" }),
    Object.freeze({ from: "l6-junc-manhole", to: "l6-junc-gate", contamination: "high" }),
    Object.freeze({ from: "l6-junc-clean", to: "l6-junc-manhole", contamination: "clean" }),
  ]),
});

const WEATHER_RUNOFF = Object.freeze({
  phases: Object.freeze([
    Object.freeze({
      id: "mist",
      label: "Watershed Mist",
      durationSeconds: 7,
      rainIntensity: 0.25,
      flowMultiplier: 1.1,
      runoffSpread: 0.25,
      pollutionBoost: 2,
    }),
    Object.freeze({
      id: "steady-rain",
      label: "Steady Basin Rain",
      durationSeconds: 8,
      rainIntensity: 0.62,
      flowMultiplier: 1.55,
      runoffSpread: 0.65,
      pollutionBoost: 7,
    }),
    Object.freeze({
      id: "heavy-squall",
      label: "Convergent Storm Squall",
      durationSeconds: 8,
      rainIntensity: 1.0,
      flowMultiplier: 2.1,
      runoffSpread: 1.0,
      pollutionBoost: 14,
    }),
    Object.freeze({
      id: "clearing",
      label: "Clearing Drizzle",
      durationSeconds: 7,
      rainIntensity: 0.35,
      flowMultiplier: 1.2,
      runoffSpread: 0.35,
      pollutionBoost: 3,
    }),
  ]),
  runoffZoneIds: Object.freeze(["l6-pz-1", "l6-pz-urban", "l6-pz-3"]),
});

const TIDAL_MECHANICS = Object.freeze({
  phases: Object.freeze([
    Object.freeze({
      id: "rising",
      label: "Incoming Flood Tide",
      durationSeconds: 9,
      tideLevel: 0.62,
      shorelineShiftY: -18,
      spillSpread: 0.68,
      currentSpeed: 1.45,
      pollutionBoost: 6,
    }),
    Object.freeze({
      id: "high",
      label: "King High Tide",
      durationSeconds: 9,
      tideLevel: 1.0,
      shorelineShiftY: -36,
      spillSpread: 1.0,
      currentSpeed: 2.0,
      pollutionBoost: 14,
    }),
    Object.freeze({
      id: "ebbing",
      label: "Ebbing Outflow Tide",
      durationSeconds: 8,
      tideLevel: 0.42,
      shorelineShiftY: -8,
      spillSpread: 0.55,
      currentSpeed: -1.35,
      pollutionBoost: 4,
    }),
    Object.freeze({
      id: "low",
      label: "Low Tide Flats",
      durationSeconds: 7,
      tideLevel: 0.0,
      shorelineShiftY: 14,
      spillSpread: 0.34,
      currentSpeed: -0.75,
      pollutionBoost: -4,
    }),
  ]),
  oilSpills: Object.freeze([
    Object.freeze({
      id: "l6-spill-estuary",
      label: "Gatehouse Outfall Slick",
      x: 2945,
      y: 775,
      baseRadius: 84,
      spreadRangeX: 30,
      tideShiftFactor: 0.85,
      baseReading: 76,
    }),
    Object.freeze({
      id: "l6-spill-mangrove",
      label: "Delta Mangrove Sheen",
      x: 3165,
      y: 615,
      baseRadius: 78,
      spreadRangeX: 22,
      tideShiftFactor: 0.45,
      baseReading: 70,
    }),
    Object.freeze({
      id: "l6-spill-shore",
      label: "East Bay Oil Wash",
      x: 3425,
      y: 790,
      baseRadius: 82,
      spreadRangeX: 28,
      tideShiftFactor: 0.82,
      baseReading: 74,
    }),
  ]),
});

const EXTENDED_TRAILS = Object.freeze([
  ...baseLevel.pollutionTrails,
  createPollutionTrail("l6-trail-farm", {
    label: "Agricultural Nitrate Siphon Path",
    isTrueSource: true,
    sourceId: "l6-src-farm",
    nodes: [
      { x: 960, y: 615, concentration: 66, label: "Furrow Runoff Ditch" },
      { x: 1125, y: 585, concentration: 74, label: "Pressurized Nitrate Valve Line" },
    ],
  }),
  createPollutionTrail("l6-trail-refinery", {
    label: "Refinery Chlorinated Solvent Path",
    isTrueSource: true,
    sourceId: "l6-src-refinery",
    nodes: [
      { x: 1685, y: 645, concentration: 85, label: "Smelter Containment Sump" },
      { x: 1935, y: 675, concentration: 88, label: "Solvent Sewer Tie-In" },
    ],
  }),
  createPollutionTrail("l6-trail-false-2", {
    label: "Urban Dockwash Rainwater Eddy",
    isTrueSource: false,
    sourceId: "l6-src-false-2",
    nodes: [
      { x: 2530, y: 790, concentration: 22, label: "Clean Roof Runoff" },
      { x: 2680, y: 780, concentration: 18, label: "Seawall Rain Basin" },
    ],
  }),
]);

const EXTENDED_SOURCES = Object.freeze([
  ...baseLevel.sourceCandidates,
  createSourceCandidate("l6-src-farm", 1160, 505, {
    title: "Terrace Nitrate Siphon Valve",
    isTrueSource: true,
    sector: "Agricultural Terrace",
    description: "Unlogged nitrate injection manifold feeding fertilizer runoff directly into the cooling canal.",
  }),
  createSourceCandidate("l6-src-refinery", 1805, 650, {
    title: "Refinery Solvent Bypass Manifold",
    isTrueSource: true,
    sector: "Industrial Corridor",
    description: "Hidden chemical bypass pumping chlorinated industrial solvents into the urban storm interceptor.",
  }),
  createSourceCandidate("l6-src-false-2", 2620, 795, {
    title: "Decommissioned Dock Bilge Cistern",
    isTrueSource: false,
    sector: "Urban Waterfront",
    description: "Dry concrete cistern holding only benign municipal rainwater.",
  }),
]);

const EXTENDED_ZONES = Object.freeze([
  ...baseLevel.pollutionZones,
  createPollutionZone("l6-pz-urban", 2465, 675, {
    label: "Urban Sewer Overflow Plume",
    severity: "elevated",
    reading: 84,
    radius: 112,
  }),
  createPollutionZone("l6-pz-bay", 3365, 760, {
    label: "Estuary Hydrocarbon Slick",
    severity: "high",
    reading: 91,
    radius: 118,
  }),
]);

const DYNAMIC_HAZARDS = Object.freeze([
  Object.freeze({
    id: "l6-vent-1",
    label: "Smelter Pressure Vent",
    x: 1720,
    y: 615,
    radius: 80,
    cycleSeconds: 5.2,
    activeSeconds: 2.3,
    phaseOffset: 0.4,
  }),
  Object.freeze({
    id: "l6-vent-2",
    label: "Solvent Drum Vapor Vent",
    x: 1940,
    y: 645,
    radius: 82,
    cycleSeconds: 5.6,
    activeSeconds: 2.5,
    phaseOffset: 2.2,
  }),
  Object.freeze({
    id: "l6-vent-3",
    label: "Gatehouse Surge Relief Valve",
    x: 3035,
    y: 685,
    radius: 84,
    cycleSeconds: 5.0,
    activeSeconds: 2.2,
    phaseOffset: 1.1,
  }),
]);

/**
 * Level 06 Mission Configuration — Summit Reservoir (Multi-Source Final Investigation).
 */
export const LEVEL_6_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote:
      "Multi-source watershed crisis: storm runoff, industrial sewer bypasses, chemical vents & tidal oil slicks active simultaneously.",
    drainageNetwork: DRAINAGE_NETWORK,
    minDrainageJunctions: 3,
    weatherRunoff: WEATHER_RUNOFF,
    minRunoffTrails: 4,
    tidalMechanics: TIDAL_MECHANICS,
    minMarineTrails: 4,
  },
  objectives: [
    {
      id: "collect-evidence",
      label: "Collect 8 multi-type samples across all 5 zones",
      type: "collect",
      required: true,
    },
    {
      id: "inspect-evidence",
      label: "Analyze all 8 water, soil & forensic specimens [N]",
      type: "inspect",
      required: true,
    },
    {
      id: "trace-drainage",
      label: "Trace 3 interconnected storm junctions [E]",
      type: "drainage",
      target: 3,
      required: true,
    },
    {
      id: "confirm-source",
      label: "Confirm all 3 interconnected sources (after 6+ samples)",
      type: "source",
      required: true,
    },
  ],
  pollutionSources: {
    primarySourceLabel: "3 Interconnected Sources (Terrace Siphon, Refinery Bypass & Gatehouse Outfall)",
    trails: EXTENDED_TRAILS,
    candidates: EXTENDED_SOURCES,
    minEvidenceToConfirm: 6,
    falseLeadScoreDelta: -35,
  },
  evidence: {
    requiredCategories: ["water_sample", "soil_sample", "pollution_evidence"],
  },
  hazards: {
    zones: EXTENDED_ZONES,
    dynamicHazards: DYNAMIC_HAZARDS,
    drainMultiplier: 1.65,
    recoveryMultiplier: 0.75,
    safetyThreshold: 52,
    advisory:
      "Convergent hazards: storm squalls surge runoff, tides shift coastal spills, and refinery/gatehouse vents pulse.",
  },
  difficulty: {
    targetTimeSeconds: 240,
    timeLimitSeconds: 360,
    passingScore: 1400,
  },
  reportTemplate: {
    watershedScope: "Summit Reservoir Integrated Basin (River, Farm, Industrial, Urban & Coastal)",
    executiveSummary:
      "Multi-biome forensic audit isolated three interconnected discharge points driving convergent nitrate, chlorinated solvent, and hydrocarbon pollution across the 3,600px watershed.",
    remediationActions: Object.freeze([
      "Seal & decommission the pressurized Terrace Nitrate Siphon Valve feeding the Cooling Canal.",
      "Isolate the Refinery Solvent Bypass Manifold, cap vapor pressure vents, and restore closed-loop scrubbing.",
      "Audit Metro storm sewer telemetry and lock the Estuary Gatehouse Bypass against tidal surge releases.",
      "Deploy absorbent booms and bio-remediation along Tidewater Delta mangroves and east bay wetlands.",
    ]),
  },
});
