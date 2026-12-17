import { GAME_CONFIG } from "../core/config.js";
import { clamp } from "../utils/math.js";

/**
 * Smooth 2D camera supporting large scrollable maps with framerate-independent damping
 * and strict world-boundary clamping.
 */
export class Camera2D {
  constructor({
    viewportWidth = GAME_CONFIG.canvasWidth,
    viewportHeight = GAME_CONFIG.canvasHeight,
    worldWidth = GAME_CONFIG.canvasWidth,
    worldHeight = GAME_CONFIG.canvasHeight,
    smoothing = 8.5,
  } = {}) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.smoothing = smoothing;
    this.x = 0;
    this.y = 0;
  }

  configure({
    worldWidth = this.worldWidth,
    worldHeight = this.worldHeight,
    viewportWidth = this.viewportWidth,
    viewportHeight = this.viewportHeight,
  }) {
    this.worldWidth = Math.max(worldWidth, viewportWidth);
    this.worldHeight = Math.max(worldHeight, viewportHeight);
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this._clampPosition();
  }

  snapTo(target) {
    const desired = this._getDesiredPosition(target);
    this.x = desired.x;
    this.y = desired.y;
    this._clampPosition();
  }

  follow(target, dt, { reducedMotion = false } = {}) {
    if (!target) return;
    const desired = this._getDesiredPosition(target);
    if (reducedMotion || dt <= 0) {
      this.x = desired.x;
      this.y = desired.y;
    } else {
      const alpha = 1 - Math.exp(-this.smoothing * Math.min(dt, 0.1));
      this.x += (desired.x - this.x) * alpha;
      this.y += (desired.y - this.y) * alpha;
    }
    this._clampPosition();
  }

  applyTransform(ctx) {
    ctx.save();
    ctx.translate(-Math.round(this.x), -Math.round(this.y));
  }

  restoreTransform(ctx) {
    ctx.restore();
  }

  worldToScreen(wx, wy) {
    return { x: wx - this.x, y: wy - this.y };
  }

  screenToWorld(sx, sy) {
    return { x: sx + this.x, y: sy + this.y };
  }

  getSnapshot() {
    return {
      x: this.x,
      y: this.y,
      viewportWidth: this.viewportWidth,
      viewportHeight: this.viewportHeight,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
    };
  }

  _getDesiredPosition(target) {
    const centerX = target.x + (target.width ?? 0) / 2;
    const centerY = target.y + (target.height ?? 0) / 2;
    return {
      x: centerX - this.viewportWidth / 2,
      y: centerY - this.viewportHeight / 2,
    };
  }

  _clampPosition() {
    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
    this.x = clamp(this.x, 0, maxX);
    this.y = clamp(this.y, 0, maxY);
  }
}
