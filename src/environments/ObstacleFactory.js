/**
 * Declarative factory helpers for world obstacles (trees, buildings, walls, props).
 * Computes consistent 2.5D ground-foot colliders without duplicating geometry math.
 */

export function createTree(id, x, y, { variant = "pine", label = "Forest Tree" } = {}) {
  const width = 76;
  const height = 112;
  return Object.freeze({
    id,
    type: "tree",
    variant,
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 22,
      y: y + height - 26,
      width: 32,
      height: 24,
    }),
  });
}

export function createBuilding(
  id,
  x,
  y,
  { width = 180, height = 132, label = "Facility Building", roofColor = "#24473c" } = {}
) {
  return Object.freeze({
    id,
    type: "building",
    label,
    roofColor,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 6,
      y: y + height - 48,
      width: width - 12,
      height: 46,
    }),
  });
}

export function createWall(
  id,
  x,
  y,
  { width = 200, height = 40, label = "Boundary Wall", material = "stone" } = {}
) {
  return Object.freeze({
    id,
    type: "wall",
    material,
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x,
      y: y + height - 24,
      width,
      height: 24,
    }),
  });
}

export function createObstacle(
  id,
  x,
  y,
  { width = 64, height = 46, variant = "drums", label = "Field Obstacle" } = {}
) {
  return Object.freeze({
    id,
    type: "obstacle",
    variant,
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 4,
      y: y + height - 24,
      width: width - 8,
      height: 22,
    }),
  });
}
