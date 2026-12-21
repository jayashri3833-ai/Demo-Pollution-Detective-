/**
 * Central game constants, state enums, screen identifiers, and event channel names
 * for G0500: Pollution Detective.
 */

export const GAME_CONFIG = Object.freeze({
  id: "G0500",
  title: "Pollution Detective",
  version: "0.36.0-states-responsive",
  phase: "PHASE_36_STATES_RESPONSIVE",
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

export const SCREENS = Object.freeze({
  MAIN_MENU: "main-menu",
  LEVEL_SELECT: "level-select",
  HOW_TO_PLAY: "how-to-play",
  SETTINGS: "settings",
  CREDITS: "credits",
  EXIT_CONFIRM: "exit-confirm",
  INVESTIGATION: "investigation",
});

export const EVENTS = Object.freeze({
  ENGINE_READY: "engine:ready",
  STATE_CHANGED: "engine:stateChanged",
  VIEWPORT_RESIZED: "engine:viewportResized",
  SCREEN_CHANGED: "ui:screenChanged",
  LEVEL_LOADED: "level:loaded",
  LEVEL_EXITED: "level:exited",
  LEVEL_LOCKED_ATTEMPT: "level:lockedAttempt",
  MAP_UPDATED: "map:updated",
  MAP_TOGGLED: "map:toggled",
  WAYPOINT_UPDATED: "map:waypointUpdated",
  POLLUTION_TRACE_UPDATED: "pollution:traceUpdated",
  POLLUTION_SOURCE_TRACED: "pollution:sourceTraced",
  DRAINAGE_UPDATED: "drainage:updated",
  WEATHER_UPDATED: "weather:updated",
  TIDE_UPDATED: "tide:updated",
  INVESTIGATION_MESSAGE: "investigation:message",
  HUD_UPDATED: "hud:updated",
  TUTORIAL_UPDATED: "tutorial:updated",
  MISSION_COMPLETED: "mission:completed",
  MISSION_FAILED: "mission:failed",
  NOTEBOOK_TOGGLED: "ui:notebookToggled",
  PAUSE_TOGGLED: "game:pauseToggled",
  POLLUTION_UPDATED: "pollution:updated",
  EVIDENCE_COLLECTED: "evidence:collected",
  EVIDENCE_INSPECTED: "evidence:inspected",
  PROGRESS_SAVED: "storage:saved",
  AUDIO_MUTED_CHANGED: "audio:mutedChanged",
  AUDIO_VOLUME_CHANGED: "audio:volumeChanged",
  SETTINGS_UPDATED: "settings:updated",
  UI_LEVEL_SELECTED: "ui:levelSelected",
});
