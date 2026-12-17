import { GAME_CONFIG } from "../core/config.js";

/**
 * Pure Canvas 2D environment renderer decoupled from DOM UI components.
 */
export class EnvironmentRenderer {
  render(ctx, levelDefinition) {
    const { canvasWidth, canvasHeight } = GAME_CONFIG;
    const palette = levelDefinition.palette;

    // Sky / upper ambient backdrop
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight * 0.62);
    skyGradient.addColorStop(0, palette.skyTop);
    skyGradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight * 0.62);

    // Terrain / ground band
    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, canvasHeight * 0.62, canvasWidth, canvasHeight * 0.38);

    // Horizon accent line
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, canvasHeight * 0.62);
    ctx.lineTo(canvasWidth, canvasHeight * 0.62);
    ctx.stroke();

    // Subtle spatial reference grid for 2D level layout readiness
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    const gridSize = 64;
    for (let x = gridSize; x < canvasWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
    }
    for (let y = gridSize; y < canvasHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
      ctx.stroke();
    }
    ctx.restore();

    // On-canvas architectural stage plaque (non-gameplay preview)
    ctx.save();
    ctx.fillStyle = "rgba(11, 19, 32, 0.72)";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(32, 28, 520, 96, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText(
      `CASE ${String(levelDefinition.number).padStart(2, "0")} / 06  •  ${levelDefinition.biome.toUpperCase()}`,
      52,
      58
    );

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText(levelDefinition.title, 52, 90);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(levelDefinition.summary, 52, 112);
    ctx.restore();
  }
}
