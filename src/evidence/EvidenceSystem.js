import { EVENTS } from "../core/config.js";
import { EvidenceItem } from "./EvidenceItem.js";

/**
 * Central evidence inventory and verification tracker per level.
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

  getCollectedCount() {
    let count = 0;
    for (const item of this._items.values()) {
      if (item.collected) count += 1;
    }
    return count;
  }

  getSnapshot() {
    return {
      collectedCount: this.getCollectedCount(),
      targetCount: this._targetCount,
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
