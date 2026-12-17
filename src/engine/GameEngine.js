import { EVENTS, GAME_CONFIG, GAME_STATES } from "../core/config.js";
import { createLogger } from "../utils/logger.js";
import { CanvasRenderer } from "./CanvasRenderer.js";

/**
 * Central 2D HTML5 Canvas game loop and rendering lifecycle coordinator.
 */
export class GameEngine {
  constructor({
    canvas,
    context,
    eventBus,
    inputManager,
    levelManager,
    sceneManager = null,
    viewportScaler = null,
    canvasRenderer = null,
    targetDocument = typeof document !== "undefined" ? document : null,
  }) {
    this.canvas = canvas;
    this.context = context;
    this.eventBus = eventBus;
    this.inputManager = inputManager;
    this.levelManager = levelManager;
    this.sceneManager = sceneManager;
    this.viewportScaler = viewportScaler;
    this.renderer =
      canvasRenderer ??
      new CanvasRenderer({
        canvas,
        context,
        viewportScaler,
      });
    this._doc = targetDocument;
    this.state = GAME_STATES.BOOT;

    this._running = false;
    this._rafId = null;
    this._lastTimestamp = 0;
    this._frameCount = 0;
    this._elapsedSeconds = 0;
    this._fpsWindowTime = 0;
    this._fpsWindowFrames = 0;
    this._fps = GAME_CONFIG.targetFps;
    this._lastFrameTimeMs = 1000 / GAME_CONFIG.targetFps;

    this._logger = createLogger("Engine", GAME_CONFIG.debug);
    this._tick = this._tick.bind(this);
    this._onVisibilityChange = () => {
      if (this._doc && !this._doc.hidden) {
        this._lastTimestamp = 0;
      }
    };

    if (this.sceneManager && typeof this.sceneManager.setTransitionHandler === "function") {
      this.sceneManager.setTransitionHandler(() => {
        this.renderer.triggerTransition(0.55);
      });
    }
  }

  setState(nextState) {
    if (this.state === nextState) return;
    const previousState = this.state;
    this.state = nextState;
    this.eventBus.emit(EVENTS.STATE_CHANGED, { previousState, currentState: nextState });
  }

  start() {
    if (this._running) return;
    this.viewportScaler?.attach();
    this.inputManager.attach();
    if (this._doc) {
      this._doc.addEventListener("visibilitychange", this._onVisibilityChange);
    }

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
    if (this._doc) {
      this._doc.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    this.inputManager.detach();
    this.viewportScaler?.detach();
  }

  step(dt) {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    this._frameCount += 1;
    this._elapsedSeconds += clampedDt;
    this._lastFrameTimeMs = clampedDt * 1000;

    this._fpsWindowTime += clampedDt;
    this._fpsWindowFrames += 1;
    if (this._fpsWindowTime >= 0.5) {
      this._fps = Math.round(this._fpsWindowFrames / this._fpsWindowTime);
      this._fpsWindowTime = 0;
      this._fpsWindowFrames = 0;
    }

    this.renderer.updateTransition(clampedDt);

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
    const target =
      this.sceneManager && this.sceneManager.getActiveScene()
        ? this.sceneManager
        : this.levelManager;
    this.renderer.renderTarget(target, this.getMetrics());
  }

  getMetrics() {
    const viewport = this.viewportScaler?.getMetrics() ?? {
      logicalWidth: GAME_CONFIG.canvasWidth,
      logicalHeight: GAME_CONFIG.canvasHeight,
      displayWidth: GAME_CONFIG.canvasWidth,
      displayHeight: GAME_CONFIG.canvasHeight,
      scale: 1,
      dpr: 1,
    };
    return {
      running: this._running,
      state: this.state,
      fps: this._fps,
      frameTimeMs: this._lastFrameTimeMs,
      frameCount: this._frameCount,
      elapsedSeconds: this._elapsedSeconds,
      ...viewport,
    };
  }

  _tick(timestamp) {
    if (!this._running) return;
    const dt =
      this._lastTimestamp === 0
        ? 1 / GAME_CONFIG.targetFps
        : (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    this.step(dt);
    if (typeof requestAnimationFrame === "function") {
      this._rafId = requestAnimationFrame(this._tick);
    }
  }
}
