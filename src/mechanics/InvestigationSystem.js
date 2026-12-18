import { EVENTS } from "../core/config.js";
import { distance } from "../utils/math.js";

const OBJECT_INSPECTION_TEMPLATES = Object.freeze({
  tree: (obj, level) =>
    `Tree (${obj.label}): Bark and lower foliage show subtle ${level.biome.toLowerCase()} exposure near the survey path.`,
  building: (obj) =>
    `Structure (${obj.label}): Service doors locked; exterior drainage channels lead toward the main sector.`,
  wall: (obj) =>
    `Barrier (${obj.label}): Staining along the base indicates prior runoff accumulation along this wall.`,
  chimney: (obj) =>
    `Smokestack (${obj.label}): Heavy soot ring along the brickwork; thermal exhaust carries particulates downwind.`,
  "drain-pipe": (obj) =>
    `Drainage Culvert (${obj.label}): Riveted industrial discharge pipe leaking murky effluent into the canal.`,
  manhole: (obj) =>
    `Storm Manhole (${obj.label}): Bolted cast-iron street lid — hydrocarbon fumes are rising from the urban sewer main below.`,
  "bridge-rail": (obj) =>
    `Crossing (${obj.label}): Walkway guardrail spanning the waterway — observe contaminated streaks below.`,
  obstacle: (obj) => {
    if (obj.variant === "drums") {
      return `Containers (${obj.label}): Weathered industrial drums — check nearby ground for chemical seepage.`;
    }
    if (obj.variant === "signpost") {
      return `Park Guide (${obj.label}): Trail map marks Whispering Creek West Meadow, the Timber Footbridge, and East Mill Reserve.`;
    }
    if (obj.variant === "park-bench") {
      return `Overlook (${obj.label}): Cedar visitor bench overlooking Whispering River and the bridge crossing.`;
    }
    if (obj.variant === "crates") {
      return `Cargo (${obj.label}): Stacked supply crates with weathered shipping stencils.`;
    }
    return `Formation (${obj.label}): Natural rock outcrop deflecting local surface runoff.`;
  },
});

/**
 * Coordinates E-key interactions across clues, pollution trails/sources,
 * and environmental objects, emitting contextual prompts and messages.
 */
export class InvestigationSystem {
  constructor({
    eventBus = null,
    evidenceSystem = null,
    explorationSystem = null,
    pollutionDetectionSystem = null,
    interactionRadius = 92,
  } = {}) {
    this._eventBus = eventBus;
    this._evidenceSystem = evidenceSystem;
    this._explorationSystem = explorationSystem;
    this._pollutionDetectionSystem = pollutionDetectionSystem;
    this.interactionRadius = interactionRadius;

    this._level = null;
    this._clues = [];
    this._obstacles = [];
    this._inspectedObjectIds = new Set();
    this._nearbyPrompt = null;
    this._messageLog = [];
  }

  configureForLevel({ level, clues = [], obstacles = [] }) {
    this._level = level;
    this._clues = clues.map((pt) => ({ ...pt, collected: false }));
    this._obstacles = obstacles;
    this._inspectedObjectIds.clear();
    this._nearbyPrompt = null;
    this._messageLog = [];

    this._emitMessage({
      tone: "info",
      title: `${level.title} Briefing`,
      text: `${level.summary} Press [E] near clues, trails, or objects to investigate.`,
      kind: "briefing",
    });
  }

  updateProximity(playerCenterX, playerCenterY) {
    let bestClue = null;
    let bestClueDist = this.interactionRadius;
    for (const clue of this._clues) {
      if (clue.collected) continue;
      const dist = distance(playerCenterX, playerCenterY, clue.x, clue.y);
      if (dist <= bestClueDist) {
        bestClueDist = dist;
        bestClue = clue;
      }
    }

    const pollutionTarget = this._pollutionDetectionSystem
      ? this._pollutionDetectionSystem.updateProximity(playerCenterX, playerCenterY)
      : null;

    const nearestObj = this._findNearestObstacle(playerCenterX, playerCenterY);

    const candidates = [];
    if (bestClue) {
      candidates.push({
        score: bestClueDist - 15,
        prompt: {
          kind: "clue",
          id: bestClue.id,
          label: bestClue.title,
          promptText: `[E] Collect Clue: ${bestClue.title}`,
          clue: bestClue,
        },
      });
    }
    if (pollutionTarget) {
      const label =
        pollutionTarget.kind === "source"
          ? pollutionTarget.item.title
          : pollutionTarget.item.label;
      const tracedPenalty =
        pollutionTarget.kind === "trail-node" && pollutionTarget.item.traced ? 45 : 0;
      const sourceBonus = pollutionTarget.kind === "source" ? -12 : 0;
      candidates.push({
        score: pollutionTarget.dist + tracedPenalty + sourceBonus,
        prompt: {
          kind: pollutionTarget.kind,
          id: pollutionTarget.item.id,
          label,
          promptText: `[E] Scan: ${label}`,
        },
      });
    }
    if (nearestObj) {
      candidates.push({
        score: nearestObj.edgeDist,
        prompt: {
          kind: "object",
          id: nearestObj.obstacle.id,
          label: nearestObj.obstacle.label,
          promptText: `[E] Inspect: ${nearestObj.obstacle.label}`,
          obstacle: nearestObj.obstacle,
        },
      });
    }

    candidates.sort((a, b) => a.score - b.score);
    const nextPrompt = candidates[0]?.prompt ?? null;

    const prevKey = this._nearbyPrompt ? `${this._nearbyPrompt.kind}:${this._nearbyPrompt.id}` : null;
    const nextKey = nextPrompt ? `${nextPrompt.kind}:${nextPrompt.id}` : null;
    this._nearbyPrompt = nextPrompt;

    if (prevKey !== nextKey) {
      this._emitMessage(null, { emitOnlyContext: true });
    }

    return this._nearbyPrompt;
  }

  interact() {
    if (!this._nearbyPrompt) {
      return this._emitMessage({
        tone: "info",
        title: "Nothing in Range",
        text: "Move closer to an investigation clue, pollution trail, tree, building, or wall to inspect [E].",
        kind: "empty",
      });
    }

    if (this._nearbyPrompt.kind === "clue") {
      const clue = this._nearbyPrompt.clue;
      clue.collected = true;
      this._evidenceSystem?.collect(clue.id);
      this._explorationSystem?.markPointInspected(clue.id);
      this._nearbyPrompt = null;

      return this._emitMessage({
        tone: "success",
        title: `Collected ${clue.title}`,
        text: `${clue.title} (${clue.sector}) added to Evidence Inventory — press [N] to inspect.`,
        kind: "clue",
        itemId: clue.id,
      });
    }

    if (this._nearbyPrompt.kind === "trail-node" || this._nearbyPrompt.kind === "source") {
      this._pollutionDetectionSystem?.setCollectedEvidenceCount?.(
        this._evidenceSystem?.getCollectedCount() ?? 0
      );
      const res = this._pollutionDetectionSystem?.investigateNearby();
      if (res && this._pollutionDetectionSystem) {
        const snap = this._pollutionDetectionSystem.getSnapshot();
        if (snap.lastVerdict) {
          return this._emitMessage({
            tone: snap.lastVerdict.tone,
            title: res.confirmed ? "Source Confirmed" : res.locked ? "Proof Needed" : "Scanner Reading",
            text: snap.lastVerdict.message,
            kind: this._nearbyPrompt.kind,
            locked: Boolean(res.locked),
            confirmed: Boolean(res.confirmed),
          });
        }
      }
      return null;
    }

    if (this._nearbyPrompt.kind === "object") {
      const obj = this._nearbyPrompt.obstacle;
      this._inspectedObjectIds.add(obj.id);
      const formatter =
        OBJECT_INSPECTION_TEMPLATES[obj.type] ?? OBJECT_INSPECTION_TEMPLATES.obstacle;
      const text = obj.inspectionNote ?? formatter(obj, this._level);

      return this._emitMessage({
        tone: "info",
        title: `Inspected ${obj.label}`,
        text,
        kind: "object",
        objectType: obj.type,
        objectId: obj.id,
      });
    }

    return null;
  }

  getSnapshot() {
    return {
      nearbyPrompt: this._nearbyPrompt
        ? {
            kind: this._nearbyPrompt.kind,
            id: this._nearbyPrompt.id,
            label: this._nearbyPrompt.label,
            promptText: this._nearbyPrompt.promptText,
          }
        : null,
      inspectedObjectsCount: this._inspectedObjectIds.size,
      clues: this._clues.map((c) => ({ ...c })),
      latestMessage: this._messageLog[0] ? { ...this._messageLog[0] } : null,
      messages: this._messageLog.map((m) => ({ ...m })),
    };
  }

  _findNearestObstacle(px, py) {
    let best = null;
    let bestDist = Infinity;

    for (const obs of this._obstacles) {
      if (obs.type === "water-barrier") continue;
      const box = obs.collider ?? obs;
      const closestX = Math.max(box.x, Math.min(px, box.x + box.width));
      const closestY = Math.max(box.y, Math.min(py, box.y + box.height));
      const edgeDist = Math.hypot(px - closestX, py - closestY);
      if (edgeDist <= 56 && edgeDist < bestDist) {
        bestDist = edgeDist;
        best = { obstacle: obs, edgeDist };
      }
    }

    return best;
  }

  _emitMessage(entry, { emitOnlyContext = false } = {}) {
    if (!emitOnlyContext && entry) {
      this._messageLog.unshift({
        ...entry,
        timestamp: Date.now(),
      });
      if (this._messageLog.length > 12) {
        this._messageLog.pop();
      }
    }

    const snapshot = this.getSnapshot();
    this._eventBus?.emit(EVENTS.INVESTIGATION_MESSAGE, snapshot);
    return snapshot.latestMessage;
  }
}
