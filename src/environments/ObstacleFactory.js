/**
 * Declarative factory helpers for world obstacles (trees, buildings, walls, bridges, rocks, props).
 * Computes consistent 2.5D ground-foot colliders without duplicating geometry math.
 */

export function createTree(id, x, y, { variant = "pine", label = "Forest Tree", scale = 1 } = {}) {
  const width = Math.round(76 * scale);
  const height = Math.round(112 * scale);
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
      x: x + Math.round(22 * scale),
      y: y + height - Math.round(26 * scale),
      width: Math.max(20, Math.round(32 * scale)),
      height: Math.max(16, Math.round(24 * scale)),
    }),
  });
}

export function createBuilding(
  id,
  x,
  y,
  {
    width = 180,
    height = 132,
    label = "Facility Building",
    roofColor = "#24473c",
    variant = "standard",
  } = {}
) {
  return Object.freeze({
    id,
    type: "building",
    variant,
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

export function createRock(
  id,
  x,
  y,
  { width = 68, height = 46, variant = "mossy-rock", label = "Park Rock" } = {}
) {
  return createObstacle(id, x, y, { width, height, variant, label });
}

export function createBridgeRail(
  id,
  x,
  y,
  { width = 204, height = 16, position = "north", variant = "timber", label = "Footbridge Railing" } = {}
) {
  return Object.freeze({
    id,
    type: "bridge-rail",
    position,
    variant,
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 4,
      y: y + 6,
      width: width - 8,
      height: 14,
    }),
  });
}

export function createChimney(
  id,
  x,
  y,
  { width = 54, height = 148, label = "Factory Smokestack" } = {}
) {
  return Object.freeze({
    id,
    type: "chimney",
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 8,
      y: y + height - 34,
      width: width - 16,
      height: 32,
    }),
  });
}

export function createDrainPipe(
  id,
  x,
  y,
  { width = 76, height = 50, label = "Drainage Pipe" } = {}
) {
  return Object.freeze({
    id,
    type: "drain-pipe",
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x: x + 4,
      y: y + height - 26,
      width: width - 8,
      height: 24,
    }),
  });
}

export function createManhole(
  id,
  x,
  y,
  { width = 36, height = 22, label = "Storm Sewer Manhole" } = {}
) {
  return Object.freeze({
    id,
    type: "manhole",
    label,
    x,
    y,
    width,
    height,
    solid: false,
    collider: Object.freeze({
      x,
      y,
      width,
      height,
    }),
  });
}

export function createWaterBarrier(
  id,
  x,
  y,
  { width = 96, height = 140, label = "Deep Creek Channel" } = {}
) {
  return Object.freeze({
    id,
    type: "water-barrier",
    label,
    x,
    y,
    width,
    height,
    solid: true,
    collider: Object.freeze({
      x,
      y,
      width,
      height,
    }),
  });
}
