import { LEVELS_DATA } from "../levelsData.js";
import {
  createPollutionTrail,
  createPollutionZone,
  createSourceCandidate,
} from "../../environments/MapPointFactory.js";
import { defineMissionConfig } from "./missionSchema.js";

const baseLevel = LEVELS_DATA[3];

const WEATHER_RUNOFF = Object.freeze({
  phases: Object.freeze([
    Object.freeze({
      id: "rain",
      label: "Steady Valley Rain",
      durationSeconds: 10,
      rainIntensity: 0.65,
      flowMultiplier: 1.65,
      fertilizerRunoffRate: 0.68,
      pesticideRunoffRate: 0.58,
      pollutionBoost: 8,
    }),
    Object.freeze({
      id: "storm",
      label: "Heavy Cloudburst",
      durationSeconds: 9,
      rainIntensity: 1.0,
      flowMultiplier: 2.35,
      fertilizerRunoffRate: 1.0,
      pesticideRunoffRate: 0.95,
      pollutionBoost: 18,
    }),
    Object.freeze({
      id: "clearing",
      label: "Brief Sunbreak",
      durationSeconds: 7,
      rainIntensity: 0.0,
      flowMultiplier: 0.85,
      fertilizerRunoffRate: 0.14,
      pesticideRunoffRate: 0.12,
      pollutionBoost: -4,
    }),
    Object.freeze({
      id: "overcast",
      label: "Gathering Clouds",
      durationSeconds: 7,
      rainIntensity: 0.18,
      flowMultiplier: 1.1,
      fertilizerRunoffRate: 0.28,
      pesticideRunoffRate: 0.24,
      pollutionBoost: 2,
    }),
  ]),
  runoffStreams: Object.freeze([
    Object.freeze({
      id: "l4-runoff-fert-1",
      kind: "fertilizer",
      label: "Fertilizer Barn Apron",
      baseRadius: 88,
      baseReading: 62,
      plumeCenter: Object.freeze({ x: 890, y: 585 }),
      points: Object.freeze([
        { x: 840, y: 535 },
        { x: 890, y: 585 },
        { x: 1080, y: 632 },
        { x: 1380, y: 665 },
      ]),
    }),
    Object.freeze({
      id: "l4-runoff-fert-2",
      kind: "fertilizer",
      label: "West Cornfield Ditch",
      baseRadius: 76,
      baseReading: 52,
      plumeCenter: Object.freeze({ x: 350, y: 635 }),
      points: Object.freeze([
        { x: 255, y: 710 },
        { x: 310, y: 655 },
        { x: 350, y: 580 },
      ]),
    }),
    Object.freeze({
      id: "l4-runoff-pest-1",
      kind: "pesticide",
      label: "Pallet Pad Wash",
      baseRadius: 94,
      baseReading: 68,
      plumeCenter: Object.freeze({ x: 1140, y: 715 }),
      points: Object.freeze([
        { x: 1115, y: 705 },
        { x: 1210, y: 675 },
        { x: 1415, y: 665 },
      ]),
    }),
    Object.freeze({
      id: "l4-runoff-pest-2",
      kind: "pesticide",
      label: "East Wheat Spray Wash",
      baseRadius: 82,
      baseReading: 60,
      plumeCenter: Object.freeze({ x: 1860, y: 695 }),
      points: Object.freeze([
        { x: 1840, y: 760 },
        { x: 1860, y: 695 },
        { x: 2120, y: 730 },
      ]),
    }),
  ]),
});

const EXTENDED_TRAILS = Object.freeze([
  ...baseLevel.pollutionTrails,
  createPollutionTrail("l4-trail-pesticide", {
    label: "Rain-Triggered Pesticide Plume",
    isTrueSource: true,
    sourceId: "l4-src-true",
    nodes: [
      { x: 1850, y: 710, concentration: 64, label: "Wheat Trench Runoff" },
      { x: 1735, y: 665, concentration: 84, label: "Shed Discharge Drain" },
    ],
  }),
  createPollutionTrail("l4-trail-false-2", {
    label: "South Pasture Spring Swale",
    isTrueSource: false,
    sourceId: "l4-src-false-2",
    nodes: [
      { x: 380, y: 840, concentration: 18, label: "Filter Berm Overflow" },
      { x: 520, y: 845, concentration: 15, label: "Clean Retention Swale" },
    ],
  }),
]);

const EXTENDED_SOURCES = Object.freeze([
  ...baseLevel.sourceCandidates,
  createSourceCandidate("l4-src-false-2", 720, 845, {
    title: "East Meadow Retention Pond",
    isTrueSource: false,
    sector: "South Swale",
    description: "Vegetated rainwater detention pond filtering clean surface runoff.",
  }),
]);

const EXTENDED_ZONES = Object.freeze([
  ...baseLevel.pollutionZones,
  createPollutionZone("l4-pz-4", 1900, 695, {
    label: "Wheat Field Runoff Wash",
    severity: "moderate",
    reading: 61,
    radius: 95,
  }),
]);

/**
 * Level 04 Mission Configuration — Greenfield Basin (Rainfall & Agricultural Runoff).
 */
export const LEVEL_4_MISSION = defineMissionConfig(baseLevel, {
  environment: {
    weatherNote: "Dynamic valley rainstorms accelerating fertilizer nitrate & pesticide runoff across ditches.",
    weatherRunoff: WEATHER_RUNOFF,
    minRunoffTrails: 2,
  },
  objectives: [
    { id: "collect-evidence", label: "Sample ditches, pad soil & spray ledgers", type: "collect", required: true },
    { id: "inspect-evidence", label: "Run lab analysis on basin samples [N]", type: "inspect", required: true },
    { id: "trace-runoff", label: "Trace 2 agricultural runoff trail nodes [E]", type: "runoff", target: 2, required: true },
    { id: "confirm-source", label: "Confirm Backflow Valve (after 3+ samples)", type: "source", required: true },
  ],
  pollutionSources: {
    primarySourceLabel: "Broken Backflow Injection Valve",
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
    drainMultiplier: 1.25,
    recoveryMultiplier: 0.9,
    safetyThreshold: 45,
    advisory: "Heavy cloudbursts intensify fertilizer and organophosphate runoff plumes.",
  },
  difficulty: {
    targetTimeSeconds: 200,
    timeLimitSeconds: 300,
    passingScore: 780,
  },
});
