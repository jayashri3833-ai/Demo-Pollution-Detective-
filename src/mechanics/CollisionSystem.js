import { clamp, rectsOverlap } from "../utils/math.js";

/**
 * Axis-separated AABB collision solver for trees, buildings, walls, and obstacles.
 * Uses the entity's ground-foot hitbox so top-down 2.5D movement slides cleanly.
 */
export class CollisionSystem {
  getEntityHitbox(entity, x = entity.x, y = entity.y) {
    const padX = 8;
    const footHeight = 22;
    return {
      x: x + padX,
      y: y + entity.height - footHeight,
      width: Math.max(8, entity.width - padX * 2),
      height: footHeight,
      offsetX: padX,
      offsetY: entity.height - footHeight,
    };
  }

  getObstacleCollider(obstacle) {
    return obstacle.collider ?? {
      x: obstacle.x,
      y: obstacle.y,
      width: obstacle.width,
      height: obstacle.height,
    };
  }

  moveWithCollisions(entity, dx, dy, bounds, obstacles = []) {
    let resolvedX = entity.x;
    let resolvedY = entity.y;
    let blockedX = false;
    let blockedY = false;
    const collisions = [];

    const minX = bounds.minX ?? 0;
    const maxX = Math.max(minX, (bounds.maxX ?? 1280) - entity.width);
    const minY = bounds.minY ?? 0;
    const maxY = Math.max(minY, (bounds.maxY ?? 720) - entity.height);

    // 1. Resolve X axis
    const candidateX = resolvedX + dx;
    resolvedX = clamp(candidateX, minX, maxX);
    if (resolvedX !== candidateX) blockedX = true;

    let hitbox = this.getEntityHitbox(entity, resolvedX, resolvedY);
    for (const obstacle of obstacles) {
      if (obstacle.solid === false) continue;
      const box = this.getObstacleCollider(obstacle);
      if (rectsOverlap(hitbox, box)) {
        if (dx > 0) {
          resolvedX = box.x - hitbox.width - hitbox.offsetX;
        } else if (dx < 0) {
          resolvedX = box.x + box.width - hitbox.offsetX;
        }
        blockedX = true;
        collisions.push(obstacle);
        hitbox = this.getEntityHitbox(entity, resolvedX, resolvedY);
      }
    }

    // 2. Resolve Y axis (allows smooth sliding along walls/trees/buildings)
    const candidateY = resolvedY + dy;
    resolvedY = clamp(candidateY, minY, maxY);
    if (resolvedY !== candidateY) blockedY = true;

    hitbox = this.getEntityHitbox(entity, resolvedX, resolvedY);
    for (const obstacle of obstacles) {
      if (obstacle.solid === false) continue;
      const box = this.getObstacleCollider(obstacle);
      if (rectsOverlap(hitbox, box)) {
        if (dy > 0) {
          resolvedY = box.y - hitbox.height - hitbox.offsetY;
        } else if (dy < 0) {
          resolvedY = box.y + box.height - hitbox.offsetY;
        }
        blockedY = true;
        if (!collisions.includes(obstacle)) {
          collisions.push(obstacle);
        }
        hitbox = this.getEntityHitbox(entity, resolvedX, resolvedY);
      }
    }

    return {
      x: clamp(resolvedX, minX, maxX),
      y: clamp(resolvedY, minY, maxY),
      blockedX,
      blockedY,
      collisions,
    };
  }
}
