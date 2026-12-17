import { EVENTS, GAME_CONFIG } from "../core/config.js";

/**
 * Manages responsive 16:9 canvas scaling, HiDPI backing resolution,
 * and client-to-logical coordinate conversion.
 */
export class ViewportScaler {
  constructor({
    canvas,
    container = null,
    eventBus = null,
    targetWindow = typeof window !== "undefined" ? window : null,
    logicalWidth = GAME_CONFIG.canvasWidth,
    logicalHeight = GAME_CONFIG.canvasHeight,
    maxDpr = 2,
  }) {
    this.canvas = canvas;
    this.container = container;
    this.eventBus = eventBus;
    this._window = targetWindow;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.maxDpr = maxDpr;

    this._dpr = 1;
    this._scale = 1;
    this._displayWidth = logicalWidth;
    this._displayHeight = logicalHeight;
    this._attached = false;
    this._resizeObserver = null;

    this._onResize = () => this.resize();
  }

  attach() {
    if (this._attached) return;
    if (this._window) {
      this._window.addEventListener("resize", this._onResize);
    }
    if (this.container && typeof ResizeObserver === "function") {
      this._resizeObserver = new ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.container);
    }
    this._attached = true;
    this.resize();
  }

  detach() {
    if (!this._attached) return;
    if (this._window) {
      this._window.removeEventListener("resize", this._onResize);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    this._attached = false;
  }

  resize() {
    const rawDpr = this._window?.devicePixelRatio ?? 1;
    this._dpr = Math.min(Math.max(rawDpr, 1), this.maxDpr);

    const backingWidth = Math.round(this.logicalWidth * this._dpr);
    const backingHeight = Math.round(this.logicalHeight * this._dpr);
    if (this.canvas.width !== backingWidth) {
      this.canvas.width = backingWidth;
    }
    if (this.canvas.height !== backingHeight) {
      this.canvas.height = backingHeight;
    }

    const available = this._measureAvailableBounds();
    const scale = Math.min(
      available.width / this.logicalWidth,
      available.height / this.logicalHeight
    );
    this._scale = Math.max(scale, 0.1);
    this._displayWidth = Math.round(this.logicalWidth * this._scale);
    this._displayHeight = Math.round(this.logicalHeight * this._scale);

    if (this.canvas.style) {
      this.canvas.style.width = `${this._displayWidth}px`;
      this.canvas.style.height = `${this._displayHeight}px`;
    }

    const metrics = this.getMetrics();
    this.eventBus?.emit(EVENTS.VIEWPORT_RESIZED, metrics);
    return metrics;
  }

  clientToLogical(clientX, clientY) {
    if (!this.canvas || typeof this.canvas.getBoundingClientRect !== "function") {
      return { x: 0, y: 0 };
    }
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  getMetrics() {
    return {
      logicalWidth: this.logicalWidth,
      logicalHeight: this.logicalHeight,
      displayWidth: this._displayWidth,
      displayHeight: this._displayHeight,
      scale: this._scale,
      dpr: this._dpr,
    };
  }

  _measureAvailableBounds() {
    if (this.container && typeof this.container.getBoundingClientRect === "function") {
      const rect = this.container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        // Reserve bezel padding (12px total) cleanly
        return {
          width: Math.max(rect.width - 14, 160),
          height: Math.max(rect.height - 14, 90),
        };
      }
    }

    if (this._window) {
      return {
        width: Math.max((this._window.innerWidth || this.logicalWidth) - 48, 160),
        height: Math.max((this._window.innerHeight || this.logicalHeight) - 140, 90),
      };
    }

    return { width: this.logicalWidth, height: this.logicalHeight };
  }
}
