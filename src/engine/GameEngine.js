import { EVENTS, GAME_CONFIG, GAME_STATES } from "../core/config.js";
import { createLogger } from "../utils/logger.js";

/**
 * Central 2D game loop and lifecycle coordinator.
 */
export class GameEngine {
  constructor({ canvas, context, eventBus, inputManager, levelManager, sceneManager = null }) {
    this.canvas = canvas;
    this.context = context;
    this.eventBus = eventBus;
    this.inputManager = inputManager;
    this.levelManager = levelManager;
    this.sceneManager = sceneManager;
    this.state = GAME_STATES.BOOT;

    this._running = false;
    this._rafId = null;
    this._lastTimestamp = 0;
    this._logger = createLogger("Engine", GAME_CONFIG.debug);
    this._tick = this._tick.bind(this);
  }

  setState(nextState) {
    if (this.state === nextState) return;
    const previousState = this.state;
    this.state = nextState;
    this.eventBus.emit(EVENTS.STATE_CHANGED, { previousState, currentState: nextState });
  }

  start() {
    if (this._running) return;
    this.inputManager.attach();
    this._running = true;
    this._lastTimestamp = 0;
    this.setState(GAME_STATES.READY);
    this.eventBus.emit(EVENTS.ENGINE_READY, { config: GAME_CONFIG });
    this._logger.info("GameEngine started");

    if (typeof requestAnimationFrame === "function") {
      this._rafId = requestAnimationFrame(this._tick);
    } else {
      this.step(1 / GAME_CONFIG.targetFps);
    }
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.inputManager.detach();
  }

  step(dt) {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    if (this.state !== GAME_STATES.PAUSED) {
      if (this.sceneManager && this.sceneManager.getActiveScene()) {
        this.sceneManager.update(clampedDt);
      } else if (this.levelManager) {
        this.levelManager.update(clampedDt);
      }
    }

    this.render();
  }

  render() {
    const ctx = this.context;
    ctx.clearRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);

    if (this.sceneManager && this.sceneManager.getActiveScene()) {
      this.sceneManager.render(ctx);
    } else if (this.levelManager) {
      this.levelManager.render(ctx);
    }
  }

  _tick(timestamp) {
    if (!this._running) return;
    const dt = this._lastTimestamp === 0 ? 1 / GAME_CONFIG.targetFps : (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    this.step(dt);
    if (typeof requestAnimationFrame === "function") {
      this._rafId = requestAnimationFrame(this._tick);
    }
  }
}
