import { EVENTS, GAME_CONFIG } from "../core/config.js";
import { safeClone } from "../utils/compatibility.js";
import { createDefaultProgress, normalizeProgress } from "./ProgressSchema.js";

/**
 * Persistent save and progress manager with safe fallback when Web Storage is unavailable.
 */
export class SaveManager {
  constructor({ eventBus = null, storageKey = GAME_CONFIG.storageKey, storage = null } = {}) {
    this._eventBus = eventBus;
    this._storageKey = storageKey;
    this._storage = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    this._memoryFallback = null;
  }

  load() {
    if (!this._storage) {
      return this._memoryFallback
        ? normalizeProgress(safeClone(this._memoryFallback))
        : createDefaultProgress();
    }

    try {
      const raw = this._storage.getItem(this._storageKey);
      if (!raw) return createDefaultProgress();
      return normalizeProgress(JSON.parse(raw));
    } catch {
      return createDefaultProgress();
    }
  }

  save(progress) {
    const normalized = normalizeProgress({
      ...progress,
      lastSavedAt: new Date().toISOString(),
    });
    const snapshot = safeClone(normalized);
    this._memoryFallback = snapshot;

    if (this._storage) {
      try {
        this._storage.setItem(this._storageKey, JSON.stringify(snapshot));
      } catch {
        // Keep in-memory copy when storage quota or privacy mode blocks persistence.
      }
    }

    this._eventBus?.emit(EVENTS.PROGRESS_SAVED, { progress: snapshot });
    return snapshot;
  }

  updateSettings({ muted, reducedMotion, audioVolumes } = {}) {
    const progress = this.load();
    return this.save({
      ...progress,
      muted: typeof muted === "boolean" ? muted : progress.muted,
      reducedMotion:
        typeof reducedMotion === "boolean" ? reducedMotion : progress.reducedMotion,
      audioVolumes: audioVolumes
        ? { ...progress.audioVolumes, ...audioVolumes }
        : progress.audioVolumes,
    });
  }

  setCurrentLevel(levelId) {
    const progress = this.load();
    if (!progress.levels[levelId]?.unlocked) return progress;
    return this.save({
      ...progress,
      currentLevelId: levelId,
    });
  }

  canReplayLevel(levelId) {
    const progress = this.load();
    return Boolean(progress.levels[levelId]?.unlocked);
  }

  getCampaignStats() {
    const progress = this.load();
    const entries = Object.values(progress.levels);
    return {
      unlockedCount: entries.filter((entry) => entry.unlocked).length,
      completedCount: entries.filter((entry) => entry.completed).length,
      totalScore: progress.totalScore ?? 0,
      totalEvidence: entries.reduce((sum, entry) => sum + (entry.evidenceFound ?? 0), 0),
    };
  }

  markLevelCompleted(levelId, { evidenceFound = 0, score = 0, nextLevelId = null } = {}) {
    const progress = this.load();
    const current = progress.levels[levelId] ?? {
      unlocked: true,
      completed: false,
      evidenceFound: 0,
      bestScore: 0,
      lastScore: 0,
      completions: 0,
    };

    const safeScore = Math.max(0, Math.round(Number(score) || 0));
    const safeEvidence = Math.max(0, Math.round(Number(evidenceFound) || 0));

    progress.levels[levelId] = {
      ...current,
      unlocked: true,
      completed: true,
      evidenceFound: Math.max(current.evidenceFound, safeEvidence),
      bestScore: Math.max(current.bestScore, safeScore),
      lastScore: safeScore,
      completions: (current.completions ?? 0) + 1,
    };

    if (nextLevelId && progress.levels[nextLevelId]) {
      progress.levels[nextLevelId].unlocked = true;
      progress.currentLevelId = nextLevelId;
    }

    return this.save(progress);
  }

  reset() {
    const fresh = createDefaultProgress();
    return this.save(fresh);
  }
}
