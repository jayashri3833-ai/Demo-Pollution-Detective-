import { EVENTS } from "../core/config.js";
import { clamp } from "../utils/math.js";
import {
  AUDIO_TRACKS,
  LEVEL_AUDIO_PROFILES,
  MUSIC_MOTIFS,
  SFX_RECIPES,
  createNoiseBuffer,
} from "./Soundscapes.js";

const DEFAULT_VOLUMES = Object.freeze({
  master: 0.85,
  music: 0.6,
  ambient: 0.7,
  sfx: 0.8,
});

/**
 * Central procedural Web Audio & track state manager handling background music,
 * environmental layers (water, rain, industrial), button/gameplay SFX, mute, and volumes.
 */
export class AudioManager {
  constructor(eventBus = null, { audioContextFactory = null } = {}) {
    this._eventBus = eventBus;
    this._tracks = new Map();
    this._muted = false;
    this._volumes = { ...DEFAULT_VOLUMES };
    this._activeMusicKey = null;
    this._activeAmbientKey = null;
    this._layers = { water: 0, rain: 0, industrial: 0 };
    this._sfxPlayCount = 0;
    this._lastSfxKey = null;
    this._hoverCooldownUntil = 0;

    this._audioContextFactory = audioContextFactory;
    this._ctx = null;
    this._masterGain = null;
    this._musicGain = null;
    this._ambientGain = null;
    this._sfxGain = null;
    this._ambientNodes = null;
    this._musicTimerId = null;
    this._musicStep = 0;

    for (const track of AUDIO_TRACKS) {
      this.registerTrack(track.key, track.src, track.category);
    }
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
    this._applyGains();
    this._eventBus?.emit(EVENTS.AUDIO_MUTED_CHANGED, { muted: this._muted });
  }

  toggleMuted() {
    this.setMuted(!this._muted);
    return this._muted;
  }

  getVolumes() {
    return { ...this._volumes };
  }

  setVolume(channel, value) {
    if (!(channel in this._volumes)) return this.getVolumes();
    const next = clamp(Number(value), 0, 1);
    if (!Number.isFinite(next)) return this.getVolumes();
    this._volumes[channel] = Math.round(next * 100) / 100;
    this._applyGains();
    this._eventBus?.emit(EVENTS.AUDIO_VOLUME_CHANGED, {
      channel,
      value: this._volumes[channel],
      volumes: this.getVolumes(),
    });
    return this.getVolumes();
  }

  setVolumes(volumes = {}) {
    if (!volumes || typeof volumes !== "object") return this.getVolumes();
    for (const channel of Object.keys(DEFAULT_VOLUMES)) {
      if (channel in volumes) {
        const val = clamp(Number(volumes[channel]), 0, 1);
        if (Number.isFinite(val)) {
          this._volumes[channel] = Math.round(val * 100) / 100;
        }
      }
    }
    this._applyGains();
    return this.getVolumes();
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    if (this._activeMusicKey && !this._musicTimerId) {
      this._startMusicLoop();
    }
    return true;
  }

  playSfx(key) {
    if (!this._tracks.has(key)) return false;
    if (key === "ui-hover") {
      const now = Date.now();
      if (now < this._hoverCooldownUntil) return false;
      this._hoverCooldownUntil = now + 70;
    }

    this._lastSfxKey = key;
    if (this._muted || this._volumes.master <= 0 || this._volumes.sfx <= 0) {
      return false;
    }

    this._sfxPlayCount += 1;
    const recipe = SFX_RECIPES[key];
    const ctx = this._ensureContext();
    if (!ctx || !recipe || !this._sfxGain || ctx.state === "suspended") {
      return true;
    }

    const baseTime = ctx.currentTime;
    for (const note of recipe.notes) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = recipe.wave;
      osc.frequency.setValueAtTime(note.freq, baseTime + note.delay);
      env.gain.setValueAtTime(0.0001, baseTime + note.delay);
      env.gain.exponentialRampToValueAtTime(recipe.gain, baseTime + note.delay + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, baseTime + note.delay + note.dur);
      osc.connect(env);
      env.connect(this._sfxGain);
      osc.start(baseTime + note.delay);
      osc.stop(baseTime + note.delay + note.dur + 0.02);
    }
    return true;
  }

  playMusic(key) {
    if (!this._tracks.has(key)) return false;
    if (this._activeMusicKey === key && this._musicTimerId) {
      return !this._muted;
    }
    this._activeMusicKey = key;
    this._musicStep = 0;
    this._startMusicLoop();
    return !this._muted;
  }

  playAmbient(key) {
    if (!this._tracks.has(key)) return false;
    this._activeAmbientKey = key;
    if (key === "water" || key === "rain" || key === "industrial") {
      this.setEnvironmentLayers({
        ...this._layers,
        [key]: Math.max(0.45, this._layers[key] ?? 0),
      });
    }
    return !this._muted;
  }

  setEnvironmentLayers({ water = 0, rain = 0, industrial = 0 } = {}) {
    this._layers = {
      water: clamp(Number(water) || 0, 0, 1),
      rain: clamp(Number(rain) || 0, 0, 1),
      industrial: clamp(Number(industrial) || 0, 0, 1),
    };
    this._activeAmbientKey = this._resolvePrimaryAmbientKey();
    this._applyAmbientLayerGains();
    return { ...this._layers };
  }

  applyLevelAudio(levelId) {
    const profile = LEVEL_AUDIO_PROFILES[levelId] ?? LEVEL_AUDIO_PROFILES["level-1"];
    this.playMusic(profile.music);
    this.setEnvironmentLayers(profile.layers);
  }

  applyMenuAudio() {
    this.playMusic("menu-theme");
    this.setEnvironmentLayers({ water: 0.2, rain: 0, industrial: 0 });
  }

  getActiveMusicKey() {
    return this._activeMusicKey;
  }

  getActiveAmbientKey() {
    return this._activeAmbientKey;
  }

  getEnvironmentLayers() {
    return { ...this._layers };
  }

  getStateSnapshot() {
    return {
      muted: this._muted,
      volumes: this.getVolumes(),
      activeMusicKey: this._activeMusicKey,
      activeAmbientKey: this._activeAmbientKey,
      layers: this.getEnvironmentLayers(),
      sfxPlayCount: this._sfxPlayCount,
      lastSfxKey: this._lastSfxKey,
      audioContextState: this._ctx?.state ?? "uninitialized",
    };
  }

  dispose() {
    if (this._musicTimerId) {
      clearInterval(this._musicTimerId);
      this._musicTimerId = null;
    }
    if (this._ambientNodes) {
      for (const node of this._ambientNodes.stoppables) {
        try {
          node.stop();
        } catch {
          // Ignore already-stopped audio nodes.
        }
      }
      this._ambientNodes = null;
    }
    if (this._ctx && typeof this._ctx.close === "function") {
      this._ctx.close().catch(() => {});
      this._ctx = null;
    }
  }

  _resolvePrimaryAmbientKey() {
    const entries = Object.entries(this._layers).sort((a, b) => b[1] - a[1]);
    return entries[0] && entries[0][1] > 0 ? entries[0][0] : "water";
  }

  _ensureContext() {
    if (this._ctx) return this._ctx;
    const AudioCtx =
      this._audioContextFactory ??
      (typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null);
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      this._ctx = ctx;
      this._masterGain = ctx.createGain();
      this._musicGain = ctx.createGain();
      this._ambientGain = ctx.createGain();
      this._sfxGain = ctx.createGain();

      this._musicGain.connect(this._masterGain);
      this._ambientGain.connect(this._masterGain);
      this._sfxGain.connect(this._masterGain);
      this._masterGain.connect(ctx.destination);

      this._initAmbientGraph(ctx);
      this._applyGains();
      return ctx;
    } catch {
      return null;
    }
  }

  _initAmbientGraph(ctx) {
    if (this._ambientNodes || !this._ambientGain) return;
    const noiseBuffer = createNoiseBuffer(ctx, 2.0);

    // 1. Water bed: flowing river / coastal surf bandpass noise
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = noiseBuffer;
    waterSrc.loop = true;
    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "bandpass";
    waterFilter.frequency.value = 460;
    waterFilter.Q.value = 0.85;
    const waterGain = ctx.createGain();
    waterGain.gain.value = 0;
    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this._ambientGain);
    waterSrc.start();

    // 2. Rain bed: higher-frequency rainfall patter
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 1350;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this._ambientGain);
    rainSrc.start();

    // 3. Industrial bed: low machinery turbine hum
    const indOsc = ctx.createOscillator();
    indOsc.type = "sawtooth";
    indOsc.frequency.value = 58;
    const indFilter = ctx.createBiquadFilter();
    indFilter.type = "lowpass";
    indFilter.frequency.value = 155;
    const indGain = ctx.createGain();
    indGain.gain.value = 0;
    indOsc.connect(indFilter);
    indFilter.connect(indGain);
    indGain.connect(this._ambientGain);
    indOsc.start();

    this._ambientNodes = {
      waterGain,
      rainGain,
      indGain,
      stoppables: [waterSrc, rainSrc, indOsc],
    };
    this._applyAmbientLayerGains();
  }

  _applyGains() {
    const ctx = this._ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const masterLevel = this._muted ? 0 : this._volumes.master;
    this._masterGain?.gain.setTargetAtTime(masterLevel, now, 0.03);
    this._musicGain?.gain.setTargetAtTime(this._volumes.music * 0.25, now, 0.04);
    this._ambientGain?.gain.setTargetAtTime(this._volumes.ambient * 0.35, now, 0.05);
    this._sfxGain?.gain.setTargetAtTime(this._volumes.sfx, now, 0.02);
  }

  _applyAmbientLayerGains() {
    if (!this._ambientNodes || !this._ctx) return;
    const now = this._ctx.currentTime;
    this._ambientNodes.waterGain.gain.setTargetAtTime(this._layers.water * 0.28, now, 0.12);
    this._ambientNodes.rainGain.gain.setTargetAtTime(this._layers.rain * 0.22, now, 0.12);
    this._ambientNodes.indGain.gain.setTargetAtTime(this._layers.industrial * 0.16, now, 0.12);
  }

  _startMusicLoop() {
    if (this._musicTimerId) {
      clearInterval(this._musicTimerId);
      this._musicTimerId = null;
    }
    const motif = MUSIC_MOTIFS[this._activeMusicKey];
    if (!motif || typeof setInterval !== "function") return;

    const tick = () => {
      const ctx = this._ctx;
      if (!ctx || this._muted || this._volumes.master <= 0 || this._volumes.music <= 0) return;
      if (ctx.state === "suspended" || !this._musicGain) return;

      const freq = motif.notes[this._musicStep % motif.notes.length];
      this._musicStep += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = motif.wave;
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.14, now + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, now + motif.tempoMs / 1000);
      osc.connect(env);
      env.connect(this._musicGain);
      osc.start(now);
      osc.stop(now + motif.tempoMs / 1000 + 0.03);
    };

    this._musicTimerId = setInterval(tick, motif.tempoMs);
  }
}
