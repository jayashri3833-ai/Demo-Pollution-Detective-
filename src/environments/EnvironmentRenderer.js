import { GAME_CONFIG } from "../core/config.js";
import { BRAND_THEME } from "../core/theme.js";

/**
 * Pure Canvas 2D environment renderer applying a consistent, animated
 * nature-inspired indie visual style across all six levels.
 */
export class EnvironmentRenderer {
  render(ctx, levelDefinition, { time = 0, reducedMotion = false } = {}) {
    const { canvasWidth, canvasHeight } = GAME_CONFIG;
    const palette = levelDefinition.palette;
    const horizonY = Math.round(canvasHeight * 0.6);
    const animTime = reducedMotion ? 0 : time;

    // 1. Atmospheric sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGradient.addColorStop(0, palette.skyTop);
    skyGradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvasWidth, horizonY);

    // 2. Drifting atmospheric mist
    this._renderAnimatedMist(ctx, canvasWidth, horizonY, palette, animTime);

    // 3. Distant natural ridge silhouette
    this._renderRidgeLayer(ctx, canvasWidth, horizonY, palette.farRidge ?? "#13353d");

    // 4. Midground dark forest tree-line
    this._renderForestTreeline(ctx, canvasWidth, horizonY, palette.treeLine ?? "#163b2d");

    // 5. Ground & water channel band
    const groundGradient = ctx.createLinearGradient(0, horizonY, 0, canvasHeight);
    groundGradient.addColorStop(0, palette.ground);
    groundGradient.addColorStop(1, BRAND_THEME.palette.canopyBlack);
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, horizonY, canvasWidth, canvasHeight - horizonY);

    // Animated water / survey channel band
    this._renderWaterChannel(ctx, canvasWidth, horizonY, palette, animTime);

    // Crisp horizon line
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(canvasWidth, horizonY);
    ctx.stroke();

    // 6. Subtle tactical survey grid
    this._renderSurveyGrid(ctx, canvasWidth, canvasHeight);

    // 7. Ambient environmental motes
    this._renderAmbientMotes(ctx, canvasWidth, canvasHeight, palette.accent, animTime, reducedMotion);

    // 8. Soft vignette framing
    const vignette = ctx.createRadialGradient(
      canvasWidth / 2,
      canvasHeight / 2,
      canvasHeight * 0.35,
      canvasWidth / 2,
      canvasHeight / 2,
      canvasWidth * 0.72
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(4, 12, 9, 0.42)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 9. Cohesive in-canvas Field Dossier Plaque & subtle controls badge
    this._renderCasePlaque(ctx, levelDefinition, palette);
    this._renderControlHint(ctx, canvasWidth, canvasHeight, palette);
  }

  _renderAnimatedMist(ctx, width, horizonY, palette, time) {
    const mistGradient = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 24);
    mistGradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    mistGradient.addColorStop(1, palette.horizonMist ?? "rgba(137, 194, 217, 0.16)");
    ctx.fillStyle = mistGradient;
    ctx.fillRect(0, horizonY - 120, width, 144);

    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const bandWidth = 420;
      const x = (((i * 440) + time * (12 + i * 5)) % (width + bandWidth)) - bandWidth;
      const y = horizonY - 85 + i * 28;
      const puff = ctx.createRadialGradient(
        x + bandWidth / 2,
        y,
        8,
        x + bandWidth / 2,
        y,
        bandWidth / 2
      );
      puff.addColorStop(0, palette.horizonMist ?? "rgba(137, 194, 217, 0.14)");
      puff.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = puff;
      ctx.fillRect(x, y - 34, bandWidth, 68);
    }
    ctx.restore();
  }

  _renderWaterChannel(ctx, width, horizonY, palette, time) {
    ctx.save();
    ctx.fillStyle = palette.waterTint ?? BRAND_THEME.palette.riverBlue;
    ctx.globalAlpha = 0.26;
    ctx.fillRect(0, horizonY + 18, width, 44);

    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 2; row += 1) {
      const y = horizonY + 30 + row * 18;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 48) {
        const wave = Math.sin(x * 0.018 + time * (1.5 + row * 0.4) + row) * 2.5;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderAmbientMotes(ctx, width, height, accent, time, reducedMotion) {
    ctx.save();
    ctx.fillStyle = accent;
    for (let i = 0; i < 16; i += 1) {
      const baseX = (i * 97) % width;
      const baseY = (i * 61) % Math.round(height * 0.85);
      const x = reducedMotion ? baseX : (baseX + time * (7 + (i % 4) * 3)) % width;
      const y = reducedMotion ? baseY : baseY + Math.sin(time * 1.6 + i) * 10;
      const alpha = reducedMotion ? 0.25 : 0.2 + 0.3 * Math.abs(Math.sin(time * 1.3 + i));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderRidgeLayer(ctx, width, horizonY, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const peaks = [
      [0, -42],
      [180, -88],
      [360, -52],
      [560, -108],
      [780, -64],
      [980, -96],
      [1160, -54],
      [width, -74],
    ];
    for (const [px, offset] of peaks) {
      ctx.lineTo(px, horizonY + offset);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderForestTreeline(ctx, width, horizonY, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const step = 36;
    for (let x = 0; x <= width + step; x += step) {
      const height = 22 + ((x * 17) % 34);
      ctx.lineTo(x - step / 2, horizonY);
      ctx.lineTo(x, horizonY - height);
      ctx.lineTo(x + step / 2, horizonY);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderSurveyGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = "rgba(149, 213, 178, 0.05)";
    ctx.lineWidth = 1;
    const gridSize = 64;
    for (let x = gridSize; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = gridSize; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderCasePlaque(ctx, levelDefinition, palette) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 26, 20, 0.84)";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(30, 26, 560, 102, 12);
    ctx.fill();
    ctx.stroke();

    // Left vertical forest accent bar
    ctx.fillStyle = BRAND_THEME.palette.mossBright;
    ctx.beginPath();
    ctx.roundRect(42, 38, 4, 78, 2);
    ctx.fill();

    ctx.fillStyle = palette.accent;
    ctx.font = `700 12px ${BRAND_THEME.typography.mono}`;
    ctx.fillText(
      `CASE ${String(levelDefinition.number).padStart(2, "0")} / 06  •  ${levelDefinition.biome.toUpperCase()}`,
      58,
      56
    );

    ctx.fillStyle = BRAND_THEME.palette.creamText;
    ctx.font = `700 24px ${BRAND_THEME.typography.display}`;
    ctx.fillText(levelDefinition.title, 58, 88);

    ctx.fillStyle = BRAND_THEME.palette.sageMuted;
    ctx.font = `13px ${BRAND_THEME.typography.body}`;
    ctx.fillText(levelDefinition.summary, 58, 112);
    ctx.restore();
  }

  _renderControlHint(ctx, width, height, palette) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 26, 20, 0.72)";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(width - 234, height - 46, 206, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BRAND_THEME.palette.sageMuted;
    ctx.font = `600 11px ${BRAND_THEME.typography.mono}`;
    ctx.textAlign = "center";
    ctx.fillText("MOVE: WASD / ARROW KEYS", width - 131, height - 28);
    ctx.restore();
  }
}
