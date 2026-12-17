import { GAME_CONFIG } from "../core/config.js";
import { BRAND_THEME } from "../core/theme.js";

/**
 * Dedicated 2D HTML5 Canvas rendering pipeline handling HiDPI transforms,
 * logical 1280x720 clearing, scene rendering, and smooth curtain transitions.
 */
export class CanvasRenderer {
  constructor({ canvas, context, viewportScaler = null }) {
    this.canvas = canvas;
    this.context = context;
    this.viewportScaler = viewportScaler;
    this._transitionAlpha = 0;
  }

  triggerTransition(initialAlpha = 0.65) {
    this._transitionAlpha = Math.min(Math.max(initialAlpha, 0), 1);
  }

  updateTransition(dt) {
    if (this._transitionAlpha <= 0) return;
    this._transitionAlpha = Math.max(0, this._transitionAlpha - dt * 2.8);
  }

  beginFrame() {
    const ctx = this.context;
    const dpr = this.viewportScaler ? this.viewportScaler.getMetrics().dpr : 1;
    if (typeof ctx.setTransform === "function") {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
  }

  renderTarget(target, metrics = null) {
    this.beginFrame();
    const ctx = this.context;

    if (target && typeof target.render === "function") {
      target.render(ctx);
    }

    if (this._transitionAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = BRAND_THEME.palette.canopyBlack;
      ctx.globalAlpha = this._transitionAlpha;
      ctx.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
      ctx.restore();
    }

    if (GAME_CONFIG.debug && metrics) {
      this._renderDebugOverlay(ctx, metrics);
    }
  }

  _renderDebugOverlay(ctx, metrics) {
    ctx.save();
    ctx.fillStyle = "rgba(9, 24, 18, 0.78)";
    ctx.beginPath();
    ctx.roundRect(GAME_CONFIG.canvasWidth - 196, 16, 176, 44, 6);
    ctx.fill();
    ctx.fillStyle = BRAND_THEME.palette.sprout;
    ctx.font = `600 11px ${BRAND_THEME.typography.mono}`;
    ctx.fillText(
      `${metrics.fps} FPS • ${metrics.frameTimeMs.toFixed(1)}ms • ${metrics.dpr}x`,
      GAME_CONFIG.canvasWidth - 184,
      42
    );
    ctx.restore();
  }
}
