import { GAME_CONFIG } from "../core/config.js";

/**
 * Creates a clean initial save-state structure covering all planned levels and user settings.
 */
export function createDefaultProgress(totalLevels = GAME_CONFIG.totalLevels) {
  const levels = {};
  for (let num = 1; num <= totalLevels; num += 1) {
    const levelId = `level-${num}`;
    levels[levelId] = {
      unlocked: num === 1,
      completed: false,
      evidenceFound: 0,
      bestScore: 0,
    };
  }

  return {
    version: 1,
    currentLevelId: "level-1",
    muted: false,
    reducedMotion: false,
    levels,
  };
}
