import { GAME_CONFIG } from "../core/config.js";
import { BaseEntity } from "../entities/BaseEntity.js";
import { CollisionSystem } from "../mechanics/CollisionSystem.js";
import { clamp } from "../utils/math.js";
import { DetectiveSprite } from "./DetectiveSprite.js";

const DEFAULT_WALK_BOUNDS = Object.freeze({
  minX: 24,
  maxX: GAME_CONFIG.canvasWidth - 24,
  minY: 410,
  maxY: GAME_CONFIG.canvasHeight - 16,
});

/**
 * Controls detective movement (WASD + Arrow keys), obstacle collision solving,
 * smooth velocity easing, and procedural character animation.
 */
export class PlayerController extends BaseEntity {
  constructor({
    playerState,
    inputManager = null,
    sprite = new DetectiveSprite(),
    collisionSystem = new CollisionSystem(),
  }) {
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
    this.collisionSystem = collisionSystem;
    this._dustPuffs = [];
    this._dustCooldown = 0;
    this._scanTimer = 0;
  }

  triggerScanAnimation(duration = 0.45) {
    this._scanTimer = Math.max(this._scanTimer, duration);
  }

  syncWithSpawn(spawn) {
    this.state.resetForSpawn(spawn);
    this.x = this.state.x;
    this.y = this.state.y;
    this._dustPuffs = [];
    this._scanTimer = 0;
  }

  update(dt, bounds = DEFAULT_WALK_BOUNDS, { obstacles = [], reducedMotion = false } = {}) {
    const safeDt = Math.max(dt, 0);
    const input = this.inputManager ? this.inputManager.getMovementVector() : { x: 0, y: 0 };

    const targetVx = input.x * this.state.speed;
    const targetVy = input.y * this.state.speed;

    const smoothing = input.x !== 0 || input.y !== 0 ? 15 : 18;
    const factor = clamp(safeDt * smoothing, 0, 1);
    this.state.vx += (targetVx - this.state.vx) * factor;
    this.state.vy += (targetVy - this.state.vy) * factor;

    if (Math.abs(this.state.vx) < 1 && input.x === 0) this.state.vx = 0;
    if (Math.abs(this.state.vy) < 1 && input.y === 0) this.state.vy = 0;

    if (input.x < 0) this.state.facing = "left";
    else if (input.x > 0) this.state.facing = "right";
    this.state.lookY = input.y;

    const dx = this.state.vx * safeDt;
    const dy = this.state.vy * safeDt;

    const resolution = this.collisionSystem.moveWithCollisions(this, dx, dy, bounds, obstacles);
    if (resolution.blockedX) this.state.vx = 0;
    if (resolution.blockedY) this.state.vy = 0;

    this.state.lastCollision =
      resolution.collisions.length > 0
        ? {
            id: resolution.collisions[0].id,
            type: resolution.collisions[0].type,
            label: resolution.collisions[0].label,
          }
        : null;

    this.state.x = resolution.x;
    this.state.y = resolution.y;
    this.x = resolution.x;
    this.y = resolution.y;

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
    if (this._scanTimer > 0) {
      this._scanTimer = Math.max(0, this._scanTimer - safeDt);
    }
  }

  render(ctx, { reducedMotion = false } = {}) {
    this.sprite.render(ctx, {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      state: this.state,
      dustPuffs: this._dustPuffs,
      scanTimer: this._scanTimer,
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
