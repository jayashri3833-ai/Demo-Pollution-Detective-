import {
  createPollutionTrail,
  createPollutionZone,
  createSourceCandidate,
} from "../../environments/MapPointFactory.js";
import { LEVELS_DATA } from "../levelsData.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[2];

const DRAINAGE_NETWORK = Object.freeze({
  junctions: Object.freeze([
    { id: "l3-junc-pier", x: 1385, y: 678, label: "Service Pier Junction Vault", kind: "source-inlet", contamination: "high", flowPercent: 92 },
    { id: "l3-junc-siphon", x: 1265, y: 682, label: "Under-River Siphon Valve", kind: "valve-junction", contamination: "high", flowPercent: 84 },
    { id: "l3-junc-dock", x: 885, y: 676, label: "Harbor Trunk Junction", kind: "junction", contamination: "elevated", flowPercent: 72 },
    { id: "l3-junc-seawall", x: 640, y: 725, label: "Seawall Retention Sump", kind: "junction", contamination: "elevated", flowPercent: 68 },
    { id: "l3-junc-west", x: 420, y: 674, label: "West Avenue Storm Junction", kind: "junction", contamination: "elevated", flowPercent: 52 },
    { id: "l3-junc-west-out", x: 360, y: 465, label: "West Harbor Outfall #1", kind: "outfall", contamination: "elevated", flowPercent: 52 },
    { id: "l3-junc-east", x: 1650, y: 680, label: "Pellet Silo Splitter Vault", kind: "valve-junction", contamination: "elevated", flowPercent: 66 },
    { id: "l3-junc-blvd", x: 1840, y: 682, label: "East Boulevard Catch Junction", kind: "junction", contamination: "moderate", flowPercent: 48 },
    { id: "l3-junc-east-out", x: 2060, y: 465, label: "East Breakwater Outfall #4", kind: "outfall", contamination: "moderate", flowPercent: 45 },
    { id: "l3-junc-clean", x: 560, y: 515, label: "North Kelp Stormwater Loop", kind: "junction", contamination: "clean", flowPercent: 18 },
  ]),
  segments: Object.freeze([
    { id: "l3-seg-1", from: "l3-junc-pier", to: "l3-junc-siphon", contamination: "high", routeLabel: "Main Bilge Siphon" },
    { id: "l3-seg-2", from: "l3-junc-siphon", to: "l3-junc-dock", contamination: "high", routeLabel: "Under-Bridge Trunk" },
    { id: "l3-seg-3", from: "l3-junc-dock", to: "l3-junc-seawall", contamination: "elevated", routeLabel: "South Seawall Branch" },
    { id: "l3-seg-4", from: "l3-junc-dock", to: "l3-junc-west", contamination: "elevated", routeLabel: "West Avenue Lateral" },
    { id: "l3-seg-5", from: "l3-junc-west", to: "l3-junc-west-out", contamination: "elevated", routeLabel: "Harbor Outfall #1 Line" },
    { id: "l3-seg-6", from: "l3-junc-pier", to: "l3-junc-east", contamination: "elevated", routeLabel: "East Splitter Main" },
    { id: "l3-seg-7", from: "l3-junc-east", to: "l3-junc-blvd", contamination: "moderate", routeLabel: "Pellet Wash Line" },
    { id: "l3-seg-8", from: "l3-junc-blvd", to: "l3-junc-east-out", contamination: "moderate", routeLabel: "Harbor Outfall #4 Line" },
    { id: "l3-seg-9", from: "l3-junc-dock", to: "l3-junc-clean", contamination: "clean", routeLabel: "North Clean Relief Bypass" },
  ]),
});

const EXTENDED_TRAILS = Object.freeze([
  ...baseLevel.pollutionTrails,
  createPollutionTrail("l3-trail-east-branch", {
    label: "Silo Storm Drain Contamination",
    isTrueSource: true,
    sourceId: "l3-src-true",
    nodes: [
      { x: 1840, y: 678, concentration: 58, label: "East Blvd Storm Inlet" },
      { x: 1650, y: 678, concentration: 74, label: "Silo Splitter Vault" },
      { x: 1495, y: 685, concentration: 86, label: "Manifold Intake Pipe" },
    ],
  }),
  createPollutionTrail("l3-trail-false-2", {
    label: "Municipal Dewatering Bypass",
    isTrueSource: false,
    sourceId: "l3-src-false-2",
    nodes: [
      { x: 1960, y: 615, concentration: 34, label: "Treated Relief Flow" },
      { x: 2140, y: 635, concentration: 21, label: "Clean Sump Efflux" },
    ],
  }),
]);

const EXTENDED_SOURCES = Object.freeze([
  ...baseLevel.sourceCandidates,
  createSourceCandidate("l3-src-false-2", 2210, 645, {
    title: "Municipal Storm Sump",
    isTrueSource: false,
    sector: "East Pump Annex",
    description: "Filtered rainwater pumping station carrying clean treated runoff only.",
  }),
]);

const EXTENDED_ZONES = Object.freeze([
  ...baseLevel.pollutionZones,
  createPollutionZone("l3-pz-4", 420, 665, {
    label: "West Drain Outflow Plume",
    severity: "elevated",
    reading: 62,
    radius: 95,
  }),
  createPollutionZone("l3-pz-5", 1650, 675, {
    label: "Pellet Siphon Pocket",
    severity: "elevated",
    reading: 73,
    radius: 105,
  }),
]);

/**
 * Level 03 Mission Configuration — Harbor Slip 9 (Interconnected Drainage Network).
 */
export const LEVEL_3_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Coastal evening haze across interconnected storm sewers, junctions & harbor canals.",
    drainageNetwork: DRAINAGE_NETWORK,
    minDrainageJunctions: 3,
  },
  objectives: [
    { id: "collect-evidence", label: "Collect 5 oil slick, nurdle & dock samples", type: "collect", required: true },
    { id: "inspect-evidence", label: "Analyze all 5 harbor samples in Locker [N]", type: "inspect", required: true },
    { id: "trace-drainage", label: "Trace 3 sewer drainage junctions [E]", type: "drainage", target: 3, required: true },
    { id: "confirm-source", label: "Confirm Bilge Manifold (after 3+ samples)", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Ruptured Bilge Oil Manifold",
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
    drainMultiplier: 1.15,
    recoveryMultiplier: 0.95,
    safetyThreshold: 44,
    advisory: "Trace interconnected sewer junctions carefully to separate bilge oil from clean bypass lines.",
  },
  difficulty: {
    targetTimeSeconds: 210,
    timeLimitSeconds: 300,
    passingScore: 760,
  },
});
