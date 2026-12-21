/**
 * Procedural Web Audio synthesis presets and catalog metadata for
 * G0500: Pollution Detective (music themes, water/rain/industrial soundscapes, and UI/gameplay SFX).
 */

export const AUDIO_TRACKS = Object.freeze([
  // Background music
  { key: "menu-theme", src: "procedural:music/menu-theme", category: "music" },
  { key: "nature-theme", src: "procedural:music/nature-theme", category: "music" },
  { key: "industrial-theme", src: "procedural:music/industrial-theme", category: "music" },
  { key: "urban-theme", src: "procedural:music/urban-theme", category: "music" },
  { key: "agricultural-theme", src: "procedural:music/agricultural-theme", category: "music" },
  { key: "coastal-theme", src: "procedural:music/coastal-theme", category: "music" },
  { key: "ecosystem-theme", src: "procedural:music/ecosystem-theme", category: "music" },
  // Environmental ambient soundscapes
  { key: "water", src: "procedural:ambient/water", category: "ambient" },
  { key: "rain", src: "procedural:ambient/rain", category: "ambient" },
  { key: "industrial", src: "procedural:ambient/industrial", category: "ambient" },
  // UI & Gameplay SFX
  { key: "ui-hover", src: "procedural:sfx/ui-hover", category: "sfx" },
  { key: "ui-click", src: "procedural:sfx/ui-click", category: "sfx" },
  { key: "ui-locked", src: "procedural:sfx/ui-locked", category: "sfx" },
  { key: "panel-toggle", src: "procedural:sfx/panel-toggle", category: "sfx" },
  { key: "scan-trace", src: "procedural:sfx/scan-trace", category: "sfx" },
  { key: "evidence-collect", src: "procedural:sfx/evidence-collect", category: "sfx" },
  { key: "evidence-inspect", src: "procedural:sfx/evidence-inspect", category: "sfx" },
  { key: "source-confirmed", src: "procedural:sfx/source-confirmed", category: "sfx" },
  { key: "mission-victory", src: "procedural:sfx/mission-victory", category: "sfx" },
  { key: "mission-failed", src: "procedural:sfx/mission-failed", category: "sfx" },
]);

export const LEVEL_AUDIO_PROFILES = Object.freeze({
  "level-1": Object.freeze({
    music: "nature-theme",
    layers: Object.freeze({ water: 0.55, rain: 0.0, industrial: 0.0 }),
  }),
  "level-2": Object.freeze({
    music: "industrial-theme",
    layers: Object.freeze({ water: 0.2, rain: 0.0, industrial: 0.65 }),
  }),
  "level-3": Object.freeze({
    music: "urban-theme",
    layers: Object.freeze({ water: 0.32, rain: 0.08, industrial: 0.28 }),
  }),
  "level-4": Object.freeze({
    music: "agricultural-theme",
    layers: Object.freeze({ water: 0.35, rain: 0.25, industrial: 0.08 }),
  }),
  "level-5": Object.freeze({
    music: "coastal-theme",
    layers: Object.freeze({ water: 0.72, rain: 0.1, industrial: 0.1 }),
  }),
  "level-6": Object.freeze({
    music: "ecosystem-theme",
    layers: Object.freeze({ water: 0.52, rain: 0.25, industrial: 0.42 }),
  }),
});

export const MUSIC_MOTIFS = Object.freeze({
  "menu-theme": { tempoMs: 650, wave: "sine", notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0] },
  "nature-theme": { tempoMs: 620, wave: "triangle", notes: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63] },
  "industrial-theme": { tempoMs: 520, wave: "sawtooth", notes: [110.0, 130.81, 146.83, 123.47] },
  "urban-theme": { tempoMs: 540, wave: "triangle", notes: [196.0, 233.08, 293.66, 261.63, 220.0] },
  "agricultural-theme": { tempoMs: 600, wave: "sine", notes: [220.0, 277.18, 329.63, 440.0, 329.63] },
  "coastal-theme": { tempoMs: 680, wave: "sine", notes: [196.0, 246.94, 293.66, 392.0, 329.63] },
  "ecosystem-theme": { tempoMs: 560, wave: "triangle", notes: [174.61, 220.0, 261.63, 349.23, 329.63, 261.63] },
});

export const SFX_RECIPES = Object.freeze({
  "ui-hover": { wave: "sine", gain: 0.08, notes: [{ freq: 540, dur: 0.035, delay: 0 }] },
  "ui-click": {
    wave: "triangle",
    gain: 0.16,
    notes: [
      { freq: 520, dur: 0.05, delay: 0 },
      { freq: 760, dur: 0.07, delay: 0.045 },
    ],
  },
  "ui-locked": {
    wave: "sawtooth",
    gain: 0.14,
    notes: [
      { freq: 185, dur: 0.08, delay: 0 },
      { freq: 145, dur: 0.11, delay: 0.08 },
    ],
  },
  "panel-toggle": {
    wave: "sine",
    gain: 0.12,
    notes: [
      { freq: 390, dur: 0.045, delay: 0 },
      { freq: 510, dur: 0.055, delay: 0.03 },
    ],
  },
  "scan-trace": {
    wave: "sine",
    gain: 0.16,
    notes: [
      { freq: 620, dur: 0.06, delay: 0 },
      { freq: 880, dur: 0.09, delay: 0.055 },
    ],
  },
  "evidence-collect": {
    wave: "triangle",
    gain: 0.2,
    notes: [
      { freq: 440, dur: 0.07, delay: 0 },
      { freq: 554.37, dur: 0.07, delay: 0.06 },
      { freq: 659.25, dur: 0.12, delay: 0.12 },
    ],
  },
  "evidence-inspect": {
    wave: "sine",
    gain: 0.16,
    notes: [
      { freq: 587.33, dur: 0.06, delay: 0 },
      { freq: 880, dur: 0.09, delay: 0.06 },
      { freq: 1046.5, dur: 0.1, delay: 0.12 },
    ],
  },
  "source-confirmed": {
    wave: "triangle",
    gain: 0.22,
    notes: [
      { freq: 392, dur: 0.09, delay: 0 },
      { freq: 493.88, dur: 0.09, delay: 0.08 },
      { freq: 587.33, dur: 0.09, delay: 0.16 },
      { freq: 783.99, dur: 0.22, delay: 0.24 },
    ],
  },
  "mission-victory": {
    wave: "triangle",
    gain: 0.24,
    notes: [
      { freq: 523.25, dur: 0.09, delay: 0 },
      { freq: 659.25, dur: 0.09, delay: 0.09 },
      { freq: 783.99, dur: 0.09, delay: 0.18 },
      { freq: 1046.5, dur: 0.28, delay: 0.27 },
    ],
  },
  "mission-failed": {
    wave: "sawtooth",
    gain: 0.16,
    notes: [
      { freq: 293.66, dur: 0.14, delay: 0 },
      { freq: 246.94, dur: 0.16, delay: 0.14 },
      { freq: 196.0, dur: 0.26, delay: 0.28 },
    ],
  },
});

export function createNoiseBuffer(ctx, durationSeconds = 2.0) {
  const sampleRate = ctx.sampleRate || 44100;
  const frameCount = Math.floor(sampleRate * durationSeconds);
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < frameCount; i += 1) {
    const white = Math.random() * 2 - 1;
    // Gentle pink-tinted smoothing for natural water & rain soundscapes
    lastOut = (lastOut + 0.08 * white) / 1.08;
    data[i] = lastOut * 2.4;
  }
  return buffer;
}
