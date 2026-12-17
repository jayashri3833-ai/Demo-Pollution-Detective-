/**
 * Pure state container for the detective player character.
 */
export class PlayerState {
  constructor({ x = 160, y = 480, speed = 220 } = {}) {
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.facing = "right";
    this.activeTool = "sampler";
  }

  resetForSpawn(spawn = { x: 160, y: 480 }) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.facing = "right";
  }

  toSnapshot() {
    return {
      x: this.x,
      y: this.y,
      facing: this.facing,
      activeTool: this.activeTool,
    };
  }
}
