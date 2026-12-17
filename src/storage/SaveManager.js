import { EVENTS, GAME_CONFIG } from "../core/config.js";
import { createDefaultProgress } from "./ProgressSchema.js";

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
    const defaults = createDefaultProgress();
    if (!this._storage) {
      return this._memoryFallback ? structuredClone(this._memoryFallback) : defaults;
    }

    try {
      const raw = this._storage.getItem(this._storageKey);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        levels: {
          ...defaults.levels,
          ...(parsed.levels ?? {}),
        },
      };
    } catch {
      return defaults;
    }
  }

  save(progress) {
    const snapshot = structuredClone(progress);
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

  markLevelCompleted(levelId, { evidenceFound = 0, score = 0, nextLevelId = null } = {}) {
    const progress = this.load();
    const current = progress.levels[levelId] ?? {
      unlocked: true,
      completed: false,
      evidenceFound: 0,
      bestScore: 0,
    };

    progress.levels[levelId] = {
      ...current,
      unlocked: true,
      completed: true,
      evidenceFound: Math.max(current.evidenceFound, evidenceFound),
      bestScore: Math.max(current.bestScore, score),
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
