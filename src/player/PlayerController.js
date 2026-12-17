import { GAME_CONFIG } from "../core/config.js";
import { BaseEntity } from "../entities/BaseEntity.js";
import { clamp } from "../utils/math.js";
import { DetectiveSprite } from "./DetectiveSprite.js";

const DEFAULT_WALK_BOUNDS = Object.freeze({
  minX: 24,
  maxX: GAME_CONFIG.canvasWidth - 24,
  minY: 410,
  maxY: GAME_CONFIG.canvasHeight - 16,
});

/**
 * Controls detective movement (WASD + Arrow keys), boundary clamping,
 * smooth velocity easing, and procedural character animation.
 */
export class PlayerController extends BaseEntity {
  constructor({ playerState, inputManager = null, sprite = new DetectiveSprite() }) {
    super({
      id: "player-detective",
      x: playerState.x,
      y: playerState.y,
      width: 44,
      height: 64,
    });
    this.state = playerState;
    this.inputManager = inputManager;
    this.sprite = sprite;
    this._dustPuffs = [];
    this._dustCooldown = 0;
  }

  syncWithSpawn(spawn) {
    this.state.resetForSpawn(spawn);
    this.x = this.state.x;
    this.y = this.state.y;
    this._dustPuffs = [];
  }

  update(dt, bounds = DEFAULT_WALK_BOUNDS, { reducedMotion = false } = {}) {
    const safeDt = Math.max(dt, 0);
    const input = this.inputManager ? this.inputManager.getMovementVector() : { x: 0, y: 0 };

    const targetVx = input.x * this.state.speed;
    const targetVy = input.y * this.state.speed;

    // Smooth acceleration & deceleration for responsive 2D movement
    const smoothing = input.x !== 0 || input.y !== 0 ? 15 : 18;
    const factor = clamp(safeDt * smoothing, 0, 1);
    this.state.vx += (targetVx - this.state.vx) * factor;
    this.state.vy += (targetVy - this.state.vy) * factor;

    if (Math.abs(this.state.vx) < 1 && input.x === 0) this.state.vx = 0;
    if (Math.abs(this.state.vy) < 1 && input.y === 0) this.state.vy = 0;

    if (input.x < 0) this.state.facing = "left";
    else if (input.x > 0) this.state.facing = "right";
    this.state.lookY = input.y;

    const nextX = this.state.x + this.state.vx * safeDt;
    const nextY = this.state.y + this.state.vy * safeDt;

    const minX = bounds.minX ?? DEFAULT_WALK_BOUNDS.minX;
    const maxX = Math.max(minX, (bounds.maxX ?? DEFAULT_WALK_BOUNDS.maxX) - this.width);
    const minY = bounds.minY ?? DEFAULT_WALK_BOUNDS.minY;
    const maxY = Math.max(minY, (bounds.maxY ?? DEFAULT_WALK_BOUNDS.maxY) - this.height);

    const clampedX = clamp(nextX, minX, maxX);
    const clampedY = clamp(nextY, minY, maxY);

    if (clampedX !== nextX) this.state.vx = 0;
    if (clampedY !== nextY) this.state.vy = 0;

    this.state.x = clampedX;
    this.state.y = clampedY;
    this.x = clampedX;
    this.y = clampedY;

    const currentSpeed = Math.hypot(this.state.vx, this.state.vy);
    this.state.isMoving = currentSpeed > 12;
    this.state.animState = this.state.isMoving ? "walk" : "idle";
    this.state.idleTime += safeDt;

    if (this.state.isMoving) {
      const speedRatio = currentSpeed / Math.max(this.state.speed, 1);
      this.state.walkPhase += safeDt * 12 * speedRatio;
      this._spawnDustIfReady(safeDt, reducedMotion);
    } else {
      this._dustCooldown = 0;
    }

    this._updateDustPuffs(safeDt);
  }

  render(ctx, { reducedMotion = false } = {}) {
    this.sprite.render(ctx, {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      state: this.state,
      dustPuffs: this._dustPuffs,
      reducedMotion,
    });
  }

  _spawnDustIfReady(dt, reducedMotion) {
    if (reducedMotion) return;
    this._dustCooldown -= dt;
    if (this._dustCooldown > 0) return;
    this._dustCooldown = 0.14;
    this._dustPuffs.push({
      x: this.x + this.width / 2 + (this.state.facing === "left" ? 8 : -8),
      y: this.y + this.height - 2,
      radius: 3.2,
      life: 0.36,
      maxLife: 0.36,
    });
    if (this._dustPuffs.length > 8) {
      this._dustPuffs.shift();
    }
  }

  _updateDustPuffs(dt) {
    for (let i = this._dustPuffs.length - 1; i >= 0; i -= 1) {
      const puff = this._dustPuffs[i];
      puff.life -= dt;
      puff.y -= 10 * dt;
      puff.radius += 5 * dt;
      if (puff.life <= 0) {
        this._dustPuffs.splice(i, 1);
      }
    }
  }
}
