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
      lastScore: 0,
      completions: 0,
    };
  }

  return {
    version: 2,
    currentLevelId: "level-1",
    muted: false,
    reducedMotion: false,
    audioVolumes: {
      master: 0.85,
      music: 0.6,
      ambient: 0.7,
      sfx: 0.8,
    },
    totalScore: 0,
    lastSavedAt: null,
    levels,
  };
}

function toUnitVolume(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(1, Math.max(0, num)) * 100) / 100;
}

function toNonNegativeInt(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : fallback;
}

/**
 * Sanitizes parsed storage JSON against the canonical progress schema.
 */
export function normalizeProgress(rawProgress, totalLevels = GAME_CONFIG.totalLevels) {
  const defaults = createDefaultProgress(totalLevels);
  if (!rawProgress || typeof rawProgress !== "object") {
    return defaults;
  }

  const rawLevels = rawProgress.levels && typeof rawProgress.levels === "object"
    ? rawProgress.levels
    : {};

  const levels = {};
  let totalScore = 0;
  for (let num = 1; num <= totalLevels; num += 1) {
    const levelId = `level-${num}`;
    const entry = rawLevels[levelId] && typeof rawLevels[levelId] === "object"
      ? rawLevels[levelId]
      : {};
    const completed = Boolean(entry.completed);
    const unlocked = num === 1 ? true : Boolean(entry.unlocked) || completed;
    const bestScore = toNonNegativeInt(entry.bestScore, 0);
    const lastScore = toNonNegativeInt(entry.lastScore, bestScore);
    const evidenceFound = toNonNegativeInt(entry.evidenceFound, 0);
    const completions = Math.max(completed ? 1 : 0, toNonNegativeInt(entry.completions, 0));

    levels[levelId] = {
      unlocked,
      completed,
      evidenceFound,
      bestScore,
      lastScore,
      completions,
    };
    totalScore += bestScore;
  }

  const requestedLevel = typeof rawProgress.currentLevelId === "string"
    ? rawProgress.currentLevelId
    : "level-1";
  const currentLevelId = levels[requestedLevel]?.unlocked ? requestedLevel : "level-1";

  const rawVols =
    rawProgress.audioVolumes && typeof rawProgress.audioVolumes === "object"
      ? rawProgress.audioVolumes
      : {};

  return {
    version: defaults.version,
    currentLevelId,
    muted: Boolean(rawProgress.muted),
    reducedMotion: Boolean(rawProgress.reducedMotion),
    audioVolumes: {
      master: toUnitVolume(rawVols.master, defaults.audioVolumes.master),
      music: toUnitVolume(rawVols.music, defaults.audioVolumes.music),
      ambient: toUnitVolume(rawVols.ambient, defaults.audioVolumes.ambient),
      sfx: toUnitVolume(rawVols.sfx, defaults.audioVolumes.sfx),
    },
    totalScore,
    lastSavedAt: typeof rawProgress.lastSavedAt === "string" ? rawProgress.lastSavedAt : null,
    levels,
  };
}
