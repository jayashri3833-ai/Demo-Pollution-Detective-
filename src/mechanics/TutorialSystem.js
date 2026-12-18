import { EVENTS } from "../core/config.js";

const LEVEL1_TUTORIAL_STEPS = Object.freeze([
  {
    id: "movement",
    number: 1,
    shortLabel: "Move",
    title: "Field Movement",
    prompt: "Use WASD or Arrow keys to patrol the Whispering Creek trailhead.",
    hint: "WASD / ARROWS",
  },
  {
    id: "map",
    number: 2,
    shortLabel: "Map",
    title: "Environmental Map",
    prompt: "Press [M] (or click Map [M]) to inspect park sectors, river crossings, and clue signals.",
    hint: "KEY [M]",
  },
  {
    id: "pollution-tracking",
    number: 3,
    shortLabel: "Trace",
    title: "Pollution Tracking",
    prompt: "Walk near a glowing dye trail node on the path and press [E] to scan contamination levels.",
    hint: "[E] SCAN TRAIL",
  },
  {
    id: "investigation",
    number: 4,
    shortLabel: "Inspect",
    title: "Park Investigation",
    prompt: "Approach the Park Trail Map signpost, trees, or structures and press [E] to inspect.",
    hint: "[E] INSPECT OBJECT",
  },
  {
    id: "evidence-collection",
    number: 5,
    shortLabel: "Evidence",
    title: "Evidence Collection",
    prompt: "Collect a Creek sample with [E], then open Clues [N] and click the sample to analyze lab results.",
    collectedPrompt: "Sample collected! Now open Clues [N] and click your sample to complete lab inspection.",
    hint: "[E] COLLECT • [N] ANALYZE",
  },
]);

/**
 * Interactive guided tutorial state machine for Level 1 (Whispering Creek).
 * Tracks movement, map usage, pollution tracing, object inspection, and evidence collection.
 */
export class TutorialSystem {
  constructor(eventBus = null) {
    this._eventBus = eventBus;
    this._enabled = false;
    this._dismissed = false;
    this._distanceTraveled = 0;
    this._flags = this._createEmptyFlags();
  }

  _createEmptyFlags() {
    return {
      movement: false,
      map: false,
      pollutionTracking: false,
      investigation: false,
      evidenceCollected: false,
      evidenceInspected: false,
    };
  }

  configureForLevel(levelDefinition) {
    this._enabled = levelDefinition?.id === "level-1";
    this._dismissed = false;
    this._distanceTraveled = 0;
    this._flags = this._createEmptyFlags();
    this._emit();
  }

  recordMovement(dx, dy) {
    if (!this._enabled || this._flags.movement) return false;
    const step = Math.hypot(dx, dy);
    if (step <= 0 || step > 200) return false;
    this._distanceTraveled += step;
    if (this._distanceTraveled >= 55) {
      this._flags.movement = true;
      this._emit();
      return true;
    }
    return false;
  }

  recordMapOpened() {
    if (!this._enabled || this._flags.map) return false;
    this._flags.map = true;
    this._emit();
    return true;
  }

  recordInteraction(result) {
    if (!this._enabled || !result) return false;
    let changed = false;

    if ((result.kind === "trail-node" || result.kind === "source") && !this._flags.pollutionTracking) {
      this._flags.pollutionTracking = true;
      changed = true;
    } else if (result.kind === "object" && !this._flags.investigation) {
      this._flags.investigation = true;
      changed = true;
    } else if (result.kind === "clue" && !this._flags.evidenceCollected) {
      this._flags.evidenceCollected = true;
      changed = true;
    }

    if (changed) {
      this._emit();
    }
    return changed;
  }

  recordEvidenceInspected() {
    if (!this._enabled || this._flags.evidenceInspected) return false;
    this._flags.evidenceInspected = true;
    this._emit();
    return true;
  }

  dismiss() {
    if (!this._enabled) return;
    this._dismissed = true;
    this._emit();
  }

  reopen() {
    if (!this._enabled) return;
    this._dismissed = false;
    this._emit();
  }

  isStepDone(stepId) {
    switch (stepId) {
      case "movement":
        return this._flags.movement;
      case "map":
        return this._flags.map;
      case "pollution-tracking":
        return this._flags.pollutionTracking;
      case "investigation":
        return this._flags.investigation;
      case "evidence-collection":
        return this._flags.evidenceCollected && this._flags.evidenceInspected;
      default:
        return false;
    }
  }

  getSnapshot() {
    if (!this._enabled) {
      return {
        enabled: false,
        visible: false,
        dismissed: true,
        completedCount: 0,
        totalSteps: LEVEL1_TUTORIAL_STEPS.length,
        completed: false,
        activeStep: null,
        steps: [],
      };
    }

    const steps = LEVEL1_TUTORIAL_STEPS.map((step) => ({
      ...step,
      done: this.isStepDone(step.id),
    }));

    const completedCount = steps.filter((s) => s.done).length;
    const completed = completedCount === steps.length;
    const activeRaw = steps.find((s) => !s.done) ?? null;

    let activeStep = activeRaw;
    if (activeRaw?.id === "evidence-collection" && this._flags.evidenceCollected && !this._flags.evidenceInspected) {
      activeStep = {
        ...activeRaw,
        prompt: activeRaw.collectedPrompt,
        hint: "KEY [N] • CLICK SAMPLE",
      };
    }

    return {
      enabled: true,
      visible: !this._dismissed,
      dismissed: this._dismissed,
      completedCount,
      totalSteps: steps.length,
      completed,
      activeStep,
      steps: steps.map((s) => ({
        ...s,
        current: Boolean(activeRaw && activeRaw.id === s.id),
      })),
    };
  }

  _emit() {
    this._eventBus?.emit(EVENTS.TUTORIAL_UPDATED, this.getSnapshot());
  }
}
