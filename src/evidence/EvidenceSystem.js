import { EVENTS } from "../core/config.js";
import { EvidenceItem } from "./EvidenceItem.js";
import { EVIDENCE_TYPES } from "./EvidenceTypes.js";

/**
 * Central evidence inventory and forensic inspection tracker per level.
 */
export class EvidenceSystem {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._items = new Map();
    this._targetCount = 0;
  }

  resetForLevel({ targetCount = 0, items = [] } = {}) {
    this._items.clear();
    this._targetCount = targetCount;
    for (const rawItem of items) {
      const item = rawItem instanceof EvidenceItem ? rawItem : new EvidenceItem(rawItem);
      this._items.set(item.id, item);
    }
    this._emitUpdate();
  }

  collect(itemId) {
    const item = this._items.get(itemId);
    if (!item || item.collected) return false;
    item.collected = true;
    this._emitUpdate(item);
    return true;
  }

  inspect(itemId) {
    const item = this._items.get(itemId);
    if (!item || !item.collected) return null;
    const firstAnalysis = !item.analyzed;
    item.analyzed = true;
    const snapshot = item.toSnapshot();
    this._eventBus?.emit(EVENTS.EVIDENCE_INSPECTED, {
      item: snapshot,
      firstAnalysis,
      inventory: this.getSnapshot(),
    });
    if (firstAnalysis) {
      this._emitUpdate(item);
    }
    return snapshot;
  }

  getCollectedCount() {
    let count = 0;
    for (const item of this._items.values()) {
      if (item.collected) count += 1;
    }
    return count;
  }

  getInspectedCount() {
    let count = 0;
    for (const item of this._items.values()) {
      if (item.collected && item.analyzed) count += 1;
    }
    return count;
  }

  getCategoryCounts() {
    const counts = {
      [EVIDENCE_TYPES.WATER_SAMPLE.id]: { collected: 0, total: 0 },
      [EVIDENCE_TYPES.SOIL_SAMPLE.id]: { collected: 0, total: 0 },
      [EVIDENCE_TYPES.POLLUTION_EVIDENCE.id]: { collected: 0, total: 0 },
    };

    for (const item of this._items.values()) {
      const bucket = counts[item.evidenceType];
      if (!bucket) continue;
      bucket.total += 1;
      if (item.collected) bucket.collected += 1;
    }

    return counts;
  }

  getSnapshot() {
    return {
      collectedCount: this.getCollectedCount(),
      inspectedCount: this.getInspectedCount(),
      targetCount: this._targetCount,
      categoryCounts: this.getCategoryCounts(),
      items: Array.from(this._items.values(), (item) => item.toSnapshot()),
    };
  }

  _emitUpdate(latestItem = null) {
    this._eventBus?.emit(EVENTS.EVIDENCE_COLLECTED, {
      ...this.getSnapshot(),
      latestItem: latestItem ? latestItem.toSnapshot() : null,
    });
  }
}
