import { EVENTS } from "../core/config.js";
import { distance } from "../utils/math.js";

/**
 * Manages pollution trails, misleading routes, proximity scanning,
 * and source-tracing verification for each level.
 */
export class PollutionDetectionSystem {
  constructor({ eventBus = null, pollutionSystem = null } = {}) {
    this._eventBus = eventBus;
    this._pollutionSystem = pollutionSystem;
    this._trails = [];
    this._sources = [];
    this._nearbyTarget = null;
    this._lastVerdict = null;
    this._sourceConfirmed = false;
    this._scanRadius = 92;
    this._minEvidenceToConfirm = 0;
    this._collectedEvidenceCount = 0;
  }

  configureForLevel({ trails = [], sources = [], minEvidenceToConfirm = 0 }) {
    this._trails = trails.map((trail) => ({
      ...trail,
      nodes: trail.nodes.map((node) => ({
        ...node,
        id: `${trail.id}-node-${node.index}`,
        trailId: trail.id,
        isTrueSource: trail.isTrueSource,
        traced: false,
      })),
    }));

    this._sources = sources.map((src) => ({
      ...src,
      inspected: false,
      status: "unverified", // "unverified" | "false_lead" | "confirmed"
    }));

    this._nearbyTarget = null;
    this._lastVerdict = null;
    this._sourceConfirmed = false;
    this._minEvidenceToConfirm = Math.max(0, Number(minEvidenceToConfirm) || 0);
    this._collectedEvidenceCount = 0;
    this._emitUpdate();
  }

  setCollectedEvidenceCount(count) {
    this._collectedEvidenceCount = Math.max(0, Number(count) || 0);
  }

  updateProximity(playerCenterX, playerCenterY) {
    let best = null;
    let bestDist = this._scanRadius;

    for (const src of this._sources) {
      const dist = distance(playerCenterX, playerCenterY, src.x, src.y);
      if (dist <= bestDist) {
        bestDist = dist;
        best = { kind: "source", item: src, dist };
      }
    }

    if (!best) {
      for (const trail of this._trails) {
        for (const node of trail.nodes) {
          const dist = distance(playerCenterX, playerCenterY, node.x, node.y);
          if (dist <= bestDist) {
            bestDist = dist;
            best = { kind: "trail-node", item: node, trail, dist };
          }
        }
      }
    }

    const prevId = this._nearbyTarget?.item?.id ?? null;
    const nextId = best?.item?.id ?? null;
    this._nearbyTarget = best;

    if (prevId !== nextId) {
      this._emitUpdate();
    }

    return this._nearbyTarget;
  }

  investigateNearby() {
    if (!this._nearbyTarget) {
      this._lastVerdict = {
        tone: "info",
        message: "Move near a contamination trail or source indicator to sample.",
      };
      this._emitUpdate();
      return { ok: false, reason: "no-target" };
    }

    if (this._nearbyTarget.kind === "trail-node") {
      const node = this._nearbyTarget.item;
      const trail = this._nearbyTarget.trail;
      node.traced = true;

      if (this._pollutionSystem && typeof node.concentration === "number") {
        const current = this._pollutionSystem.getSnapshot().reading;
        this._pollutionSystem.adjustReading(node.concentration - current);
      }

      this._lastVerdict = trail.isTrueSource
        ? {
            tone: "alert",
            message: `Active Trail (${node.concentration}): ${node.label} — concentration rising toward culprit!`,
          }
        : {
            tone: "muted",
            message: `Misleading Route (${node.concentration}): ${node.label} — baseline/benign signature.`,
          };

      this._emitUpdate();
      return { ok: true, kind: "trail-node", isTrueSource: trail.isTrueSource, node };
    }

    // Source candidate inspection
    const source = this._nearbyTarget.item;
    const collectedEvidenceCount = this._collectedEvidenceCount;

    if (
      source.isTrueSource &&
      this._minEvidenceToConfirm > 0 &&
      collectedEvidenceCount < this._minEvidenceToConfirm
    ) {
      this._lastVerdict = {
        tone: "info",
        message: `Lab Proof Required: Collect at least ${this._minEvidenceToConfirm} samples before locking ${source.title} (${collectedEvidenceCount}/${this._minEvidenceToConfirm}).`,
      };
      this._emitUpdate();
      return {
        ok: false,
        kind: "source",
        locked: true,
        requiredEvidence: this._minEvidenceToConfirm,
        collectedEvidenceCount,
        source,
      };
    }

    source.inspected = true;

    if (source.isTrueSource) {
      source.status = "confirmed";
      this._sourceConfirmed = true;
      for (const trail of this._trails) {
        if (trail.sourceId === source.id) {
          for (const node of trail.nodes) node.traced = true;
        }
      }
      this._lastVerdict = {
        tone: "success",
        message: `SOURCE CONFIRMED: ${source.title} (${source.sector})!`,
      };
      this._eventBus?.emit(EVENTS.POLLUTION_SOURCE_TRACED, {
        source: { ...source },
      });
      this._emitUpdate();
      return { ok: true, kind: "source", confirmed: true, source };
    }

    source.status = "false_lead";
    this._lastVerdict = {
      tone: "muted",
      message: `Misleading Source Cleared: ${source.title} is not the culprit. Keep tracing!`,
    };
    this._emitUpdate();
    return { ok: true, kind: "source", confirmed: false, source };
  }

  getSnapshot() {
    let tracedCount = 0;
    let totalNodes = 0;
    for (const trail of this._trails) {
      for (const node of trail.nodes) {
        totalNodes += 1;
        if (node.traced) tracedCount += 1;
      }
    }

    return {
      trails: this._trails.map((trail) => ({
        id: trail.id,
        label: trail.label,
        isTrueSource: trail.isTrueSource,
        sourceId: trail.sourceId,
        nodes: trail.nodes.map((n) => ({ ...n })),
      })),
      sources: this._sources.map((src) => ({ ...src })),
      nearbyTarget: this._nearbyTarget
        ? {
            kind: this._nearbyTarget.kind,
            id: this._nearbyTarget.item.id,
            label:
              this._nearbyTarget.kind === "source"
                ? this._nearbyTarget.item.title
                : this._nearbyTarget.item.label,
          }
        : null,
      tracedCount,
      totalNodes,
      sourceConfirmed: this._sourceConfirmed,
      lastVerdict: this._lastVerdict ? { ...this._lastVerdict } : null,
    };
  }

  _emitUpdate() {
    this._eventBus?.emit(EVENTS.POLLUTION_TRACE_UPDATED, this.getSnapshot());
  }
}
