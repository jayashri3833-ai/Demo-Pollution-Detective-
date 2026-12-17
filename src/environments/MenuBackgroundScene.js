import { GAME_CONFIG } from "../core/config.js";
import { BRAND_THEME } from "../core/theme.js";

/**
 * Animated 2D environmental backdrop scene for the Main Menu and navigation screens.
 * Renders twilight forest ridges, drifting mist, shimmering river water, fireflies,
 * and a subtle eco-sensor scan pulse without touching any DOM elements.
 */
export class MenuBackgroundScene {
  constructor() {
    this._time = 0;
    this._reducedMotion = false;
    this._particles = this._createParticles(34);
    this._mistBands = [
      { y: 315, width: 420, height: 36, speed: 14, offset: 0, alpha: 0.12 },
      { y: 350, width: 520, height: 42, speed: -10, offset: 480, alpha: 0.1 },
      { y: 392, width: 380, height: 30, speed: 18, offset: 860, alpha: 0.09 },
    ];
  }

  setReducedMotion(enabled) {
    this._reducedMotion = Boolean(enabled);
  }

  enter() {
    // Keep elapsed animation continuous when returning to menu screens.
  }

  exit() {}

  update(dt) {
    if (this._reducedMotion) return;
    this._time += dt;
    for (const p of this._particles) {
      p.y -= p.vy * dt;
      p.x += Math.sin(this._time * p.driftFreq + p.phase) * p.driftAmp * dt;
      if (p.y < -12) {
        p.y = GAME_CONFIG.canvasHeight * 0.72;
        p.x = (p.x + 173) % GAME_CONFIG.canvasWidth;
      }
    }
  }

  render(ctx) {
    const { canvasWidth, canvasHeight } = GAME_CONFIG;
    const horizonY = Math.round(canvasHeight * 0.62);

    // 1. Deep forest-to-river-blue twilight sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, "#071612");
    sky.addColorStop(0.55, "#10323a");
    sky.addColorStop(1, "#1d4e6e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvasWidth, horizonY);

    // 2. Soft moon / atmospheric glow
    const moonX = canvasWidth * 0.78;
    const moonY = canvasHeight * 0.22;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 220);
    moonGlow.addColorStop(0, "rgba(137, 194, 217, 0.28)");
    moonGlow.addColorStop(0.5, "rgba(82, 183, 136, 0.1)");
    moonGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, canvasWidth, horizonY);

    // 3. Distant mountain ridges
    this._drawRidges(ctx, canvasWidth, horizonY, "#113038", 1.0, 0);
    this._drawRidges(ctx, canvasWidth, horizonY, "#133a32", 0.72, 120);

    // 4. Drifting valley mist bands
    for (const band of this._mistBands) {
      const shift = this._reducedMotion ? 0 : this._time * band.speed;
      const x = ((band.offset + shift) % (canvasWidth + band.width)) - band.width;
      const grad = ctx.createRadialGradient(
        x + band.width / 2,
        band.y,
        10,
        x + band.width / 2,
        band.y,
        band.width / 2
      );
      grad.addColorStop(0, `rgba(149, 213, 178, ${band.alpha})`);
      grad.addColorStop(1, "rgba(149, 213, 178, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, band.y - band.height, band.width, band.height * 2);
    }

    // 5. Pine treeline silhouette
    this._drawPineForest(ctx, canvasWidth, horizonY);

    // 6. River & forest shoreline
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, canvasHeight);
    waterGrad.addColorStop(0, "#19475c");
    waterGrad.addColorStop(0.42, "#11313a");
    waterGrad.addColorStop(1, BRAND_THEME.palette.canopyBlack);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, canvasWidth, canvasHeight - horizonY);

    // Animated water shimmer ripples
    this._drawWaterRipples(ctx, canvasWidth, canvasHeight, horizonY);

    // Foreground riverbank silhouettes
    ctx.fillStyle = "#091b14";
    ctx.beginPath();
    ctx.moveTo(0, canvasHeight);
    ctx.lineTo(0, canvasHeight - 92);
    ctx.quadraticCurveTo(220, canvasHeight - 54, 470, canvasHeight - 16);
    ctx.lineTo(0, canvasHeight);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(canvasWidth, canvasHeight);
    ctx.lineTo(canvasWidth, canvasHeight - 108);
    ctx.quadraticCurveTo(canvasWidth - 260, canvasHeight - 62, canvasWidth - 520, canvasHeight - 14);
    ctx.lineTo(canvasWidth, canvasHeight);
    ctx.closePath();
    ctx.fill();

    // 7. Subtle eco-radar pulse rings on water
    this._drawSensorPulse(ctx, canvasWidth * 0.5, horizonY + 115);

    // 8. Floating fireflies / spore motes
    this._drawParticles(ctx);

    // 9. Atmospheric vignette
    const vignette = ctx.createRadialGradient(
      canvasWidth / 2,
      canvasHeight / 2,
      canvasHeight * 0.28,
      canvasWidth / 2,
      canvasHeight / 2,
      canvasWidth * 0.72
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(4, 11, 8, 0.58)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  _createParticles(count) {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        x: ((i * 197) % GAME_CONFIG.canvasWidth),
        y: ((i * 113) % (GAME_CONFIG.canvasHeight * 0.75)),
        radius: 1.4 + (i % 3) * 0.85,
        vy: 8 + (i % 5) * 4,
        driftFreq: 0.7 + (i % 4) * 0.35,
        driftAmp: 10 + (i % 3) * 6,
        phase: i * 0.9,
        tint: i % 3 === 0 ? "#89c2d9" : i % 2 === 0 ? "#95d5b2" : "#d99b38",
      });
    }
    return items;
  }

  _drawRidges(ctx, width, horizonY, color, scale, offset) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const points = [
      [0, -52],
      [160, -108],
      [340, -64],
      [520, -134],
      [740, -76],
      [940, -122],
      [1140, -68],
      [width, -92],
    ];
    for (const [px, py] of points) {
      const shiftedX = (px + offset) % (width + 80);
      ctx.lineTo(px === 0 || px === width ? px : shiftedX, horizonY + py * scale);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawPineForest(ctx, width, horizonY) {
    ctx.save();
    ctx.fillStyle = "#0e291f";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const step = 30;
    for (let x = 0; x <= width + step; x += step) {
      const treeHeight = 24 + ((x * 29) % 44);
      ctx.lineTo(x - step * 0.45, horizonY);
      ctx.lineTo(x, horizonY - treeHeight);
      ctx.lineTo(x + step * 0.45, horizonY);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawWaterRipples(ctx, width, height, horizonY) {
    ctx.save();
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 7; row += 1) {
      const y = horizonY + 26 + row * 34;
      if (y > height - 20) break;
      const alpha = 0.24 - row * 0.025;
      ctx.strokeStyle = `rgba(137, 194, 217, ${Math.max(alpha, 0.05)})`;
      ctx.beginPath();
      const wavePhase = this._reducedMotion ? 0 : this._time * (1.1 + row * 0.12);
      for (let x = 0; x <= width; x += 64) {
        const yOffset = Math.sin(x * 0.014 + wavePhase + row) * 3;
        if (x === 0) ctx.moveTo(x, y + yOffset);
        else ctx.lineTo(x, y + yOffset);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSensorPulse(ctx, cx, cy) {
    if (this._reducedMotion) return;
    ctx.save();
    for (let ring = 0; ring < 2; ring += 1) {
      const progress = ((this._time * 0.28) + ring * 0.5) % 1;
      const rx = 40 + progress * 210;
      const ry = 12 + progress * 44;
      const alpha = (1 - progress) * 0.28;
      ctx.strokeStyle = `rgba(82, 183, 136, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawParticles(ctx) {
    ctx.save();
    for (const p of this._particles) {
      const pulse = this._reducedMotion
        ? 0.55
        : 0.4 + 0.5 * Math.sin(this._time * 2.1 + p.phase);
      ctx.globalAlpha = Math.max(0.15, Math.min(0.85, pulse));
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
