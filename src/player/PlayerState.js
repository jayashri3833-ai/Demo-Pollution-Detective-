/**
 * Pure state container for the environmental detective player character.
 */
export class PlayerState {
  constructor({ x = 160, y = 480, speed = 250 } = {}) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.speed = speed;
    this.facing = "right";
    this.lookY = 0;
    this.isMoving = false;
    this.animState = "idle";
    this.walkPhase = 0;
    this.idleTime = 0;
    this.lastCollision = null;
    this.activeTool = "sampler";
  }

  resetForSpawn(spawn = { x: 160, y: 480 }) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = "right";
    this.lookY = 0;
    this.isMoving = false;
    this.animState = "idle";
    this.walkPhase = 0;
    this.idleTime = 0;
    this.lastCollision = null;
  }

  toSnapshot() {
    return {
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      facing: this.facing,
      isMoving: this.isMoving,
      animState: this.animState,
      lastCollision: this.lastCollision,
      activeTool: this.activeTool,
    };
  }
}
