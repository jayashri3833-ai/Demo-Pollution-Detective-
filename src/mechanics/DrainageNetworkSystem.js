import { EVENTS } from "../core/config.js";
import { distance } from "../utils/math.js";

/**
 * Simulates an interconnected urban drainage network of storm junctions,
 * directional contaminated & clean pipe segments, and flow tracing.
 */
export class DrainageNetworkSystem {
  constructor(eventBus = null) {
    this._eventBus = eventBus;
    this._junctions = [];
    this._segments = [];
    this._nearbyJunction = null;
  }

  configureForLevel(networkConfig = null) {
    if (!networkConfig) {
      this._junctions = [];
      this._segments = [];
      this._nearbyJunction = null;
      this._emit();
      return;
    }

    this._junctions = (networkConfig.junctions ?? []).map((j) => ({
      ...j,
      traced: false,
    }));
    this._segments = (networkConfig.segments ?? []).map((seg) => ({
      ...seg,
      traced: false,
    }));
    this._nearbyJunction = null;
    this._emit();
  }

  updateProximity(playerCenterX, playerCenterY, radius = 84) {
    let best = null;
    let bestDist = radius;
    for (const j of this._junctions) {
      const dist = distance(playerCenterX, playerCenterY, j.x, j.y);
      if (dist <= bestDist) {
        bestDist = dist;
        best = j;
      }
    }
    this._nearbyJunction = best;
    return best;
  }

  inspectNearbyJunction() {
    if (!this._nearbyJunction) return null;
    const j = this._nearbyJunction;
    const newlyTraced = !j.traced;
    j.traced = true;

    for (const seg of this._segments) {
      if (seg.from === j.id || seg.to === j.id) {
        seg.traced = true;
      }
    }

    this._emit();
    return {
      junction: { ...j },
      newlyTraced,
      connectedCount: this._segments.filter((s) => s.from === j.id || s.to === j.id).length,
    };
  }

  getSnapshot() {
    const tracedJunctions = this._junctions.filter((j) => j.traced).length;
    const tracedSegments = this._segments.filter((s) => s.traced).length;
    return {
      enabled: this._junctions.length > 0 || this._segments.length > 0,
      junctions: this._junctions.map((j) => ({ ...j })),
      segments: this._segments.map((s) => ({ ...s })),
      tracedJunctions,
      totalJunctions: this._junctions.length,
      tracedSegments,
      totalSegments: this._segments.length,
      nearbyJunction: this._nearbyJunction ? { ...this._nearbyJunction } : null,
    };
  }

  _emit() {
    this._eventBus?.emit(EVENTS.DRAINAGE_UPDATED, this.getSnapshot());
  }
}
