import { EVENTS } from "../core/config.js";

/**
 * Central audio manager scaffold handling sound effects, ambient tracks, and mute state.
 */
export class AudioManager {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._tracks = new Map();
    this._muted = false;
    this._activeAmbientKey = null;
  }

  registerTrack(key, src, category = "sfx") {
    this._tracks.set(key, { key, src, category });
  }

  hasTrack(key) {
    return this._tracks.has(key);
  }

  isMuted() {
    return this._muted;
  }

  setMuted(muted) {
    const nextMuted = Boolean(muted);
    if (this._muted === nextMuted) return;
    this._muted = nextMuted;
    this._eventBus?.emit(EVENTS.AUDIO_MUTED_CHANGED, { muted: this._muted });
  }

  toggleMuted() {
    this.setMuted(!this._muted);
    return this._muted;
  }

  playSfx(key) {
    if (this._muted || !this._tracks.has(key)) return false;
    return true;
  }

  playAmbient(key) {
    if (!this._tracks.has(key)) return false;
    this._activeAmbientKey = key;
    return !this._muted;
  }

  getActiveAmbientKey() {
    return this._activeAmbientKey;
  }
}
