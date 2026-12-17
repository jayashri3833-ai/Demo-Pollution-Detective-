/**
 * Central game constants, state enums, and event channel names
 * for G0500: Pollution Detective.
 */

export const GAME_CONFIG = Object.freeze({
  id: "G0500",
  title: "Pollution Detective",
  version: "0.2.0-architecture",
  phase: "PHASE_02_ARCHITECTURE",
  totalLevels: 6,
  canvasWidth: 1280,
  canvasHeight: 720,
  targetFps: 60,
  storageKey: "g0500_pollution_detective_save_v1",
  debug: false,
});

export const GAME_STATES = Object.freeze({
  BOOT: "BOOT",
  READY: "READY",
  INVESTIGATING: "INVESTIGATING",
  PAUSED: "PAUSED",
  CASE_REVIEW: "CASE_REVIEW",
});

export const EVENTS = Object.freeze({
  ENGINE_READY: "engine:ready",
  STATE_CHANGED: "engine:stateChanged",
  LEVEL_LOADED: "level:loaded",
  LEVEL_EXITED: "level:exited",
  POLLUTION_UPDATED: "pollution:updated",
  EVIDENCE_COLLECTED: "evidence:collected",
  PROGRESS_SAVED: "storage:saved",
  AUDIO_MUTED_CHANGED: "audio:mutedChanged",
  UI_LEVEL_SELECTED: "ui:levelSelected",
});
