import { GAME_CONFIG } from "./core/constants.js";

/**
 * Phase 01 bootstrap entry point.
 * Verifies the canvas element and 2D rendering context without starting gameplay features.
 */
export function initializeShell(doc = document) {
  const canvas = doc.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Missing #game-canvas element in index.html");
  }

  canvas.width = GAME_CONFIG.canvasWidth;
  canvas.height = GAME_CONFIG.canvasHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("2D canvas context is unavailable");
  }

  return { canvas, context, config: GAME_CONFIG };
}

if (typeof document !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    const shell = initializeShell();
    console.info(
      `[${shell.config.id}] ${shell.config.title} shell ready (${shell.config.canvasWidth}x${shell.config.canvasHeight}, ${shell.config.totalLevels} levels planned).`
    );
  });
}
