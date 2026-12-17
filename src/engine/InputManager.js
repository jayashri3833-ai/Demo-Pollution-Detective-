import { GAME_CONFIG } from "../core/config.js";

const MOVEMENT_PREVENT_DEFAULT_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

/**
 * Tracks keyboard and pointer state normalized to the logical 2D canvas.
 */
export class InputManager {
  constructor(
    canvas,
    targetWindow = typeof window !== "undefined" ? window : null,
    viewportScaler = null
  ) {
    this._canvas = canvas;
    this._window = targetWindow;
    this._viewportScaler = viewportScaler;
    this._keysDown = new Set();
    this._pointer = { x: 0, y: 0, isDown: false };
    this._attached = false;

    this._onKeyDown = (event) => {
      if (MOVEMENT_PREVENT_DEFAULT_CODES.has(event.code) && typeof event.preventDefault === "function") {
        event.preventDefault();
      }
      this._keysDown.add(event.code);
    };
    this._onKeyUp = (event) => {
      this._keysDown.delete(event.code);
    };
    this._onBlur = () => {
      this._keysDown.clear();
      this._pointer.isDown = false;
    };
    this._onPointerMove = (event) => {
      this._updatePointerCoords(event);
    };
    this._onPointerDown = (event) => {
      this._updatePointerCoords(event);
      this._pointer.isDown = true;
    };
    this._onPointerUp = (event) => {
      this._updatePointerCoords(event);
      this._pointer.isDown = false;
    };
  }

  setViewportScaler(viewportScaler) {
    this._viewportScaler = viewportScaler;
  }

  attach() {
    if (this._attached || !this._window || !this._canvas) return;
    this._window.addEventListener("keydown", this._onKeyDown);
    this._window.addEventListener("keyup", this._onKeyUp);
    this._window.addEventListener("blur", this._onBlur);
    this._canvas.addEventListener("pointermove", this._onPointerMove);
    this._canvas.addEventListener("pointerdown", this._onPointerDown);
    this._window.addEventListener("pointerup", this._onPointerUp);
    this._attached = true;
  }

  detach() {
    if (!this._attached || !this._window || !this._canvas) return;
    this._window.removeEventListener("keydown", this._onKeyDown);
    this._window.removeEventListener("keyup", this._onKeyUp);
    this._window.removeEventListener("blur", this._onBlur);
    this._canvas.removeEventListener("pointermove", this._onPointerMove);
    this._canvas.removeEventListener("pointerdown", this._onPointerDown);
    this._window.removeEventListener("pointerup", this._onPointerUp);
    this._keysDown.clear();
    this._attached = false;
  }

  isKeyDown(code) {
    return this._keysDown.has(code);
  }

  /**
   * Returns a unit-length directional movement vector from WASD and Arrow keys.
   */
  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.isKeyDown("KeyA") || this.isKeyDown("ArrowLeft")) x -= 1;
    if (this.isKeyDown("KeyD") || this.isKeyDown("ArrowRight")) x += 1;
    if (this.isKeyDown("KeyW") || this.isKeyDown("ArrowUp")) y -= 1;
    if (this.isKeyDown("KeyS") || this.isKeyDown("ArrowDown")) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  getPointer() {
    return { ...this._pointer };
  }

  _updatePointerCoords(event) {
    if (this._viewportScaler) {
      const point = this._viewportScaler.clientToLogical(event.clientX, event.clientY);
      this._pointer.x = point.x;
      this._pointer.y = point.y;
      return;
    }

    if (!this._canvas || typeof this._canvas.getBoundingClientRect !== "function") return;
    const rect = this._canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scaleX = GAME_CONFIG.canvasWidth / rect.width;
    const scaleY = GAME_CONFIG.canvasHeight / rect.height;
    this._pointer.x = (event.clientX - rect.left) * scaleX;
    this._pointer.y = (event.clientY - rect.top) * scaleY;
  }
}
