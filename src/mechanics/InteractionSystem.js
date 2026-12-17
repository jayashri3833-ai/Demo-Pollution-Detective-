import { distance } from "../utils/math.js";

/**
 * Spatial interaction scaffold for checking player proximity to world hotspots.
 */
export class InteractionSystem {
  constructor({ interactionRadius = 64 } = {}) {
    this.interactionRadius = interactionRadius;
  }

  findNearestTarget(actorEntity, targets = []) {
    if (!actorEntity || targets.length === 0) return null;
    const actorCenter = actorEntity.getCenter();

    let nearest = null;
    let nearestDist = Infinity;

    for (const target of targets) {
      if (!target.active) continue;
      const targetCenter = target.getCenter();
      const dist = distance(actorCenter.x, actorCenter.y, targetCenter.x, targetCenter.y);
      if (dist <= this.interactionRadius && dist < nearestDist) {
        nearest = target;
        nearestDist = dist;
      }
    }

    return nearest;
  }
}
