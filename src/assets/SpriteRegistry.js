/**
 * Central manifest of sprite, tileset, and UI image keys.
 * Actual image files will be added under assets/ during visual implementation phases.
 */
export const SPRITE_MANIFEST = Object.freeze({
  detective: { path: "assets/sprites/detective.png", width: 48, height: 64 },
  clueMarker: { path: "assets/ui/clue_marker.png", width: 32, height: 32 },
  pollutionPlume: { path: "assets/sprites/pollution_plume.png", width: 64, height: 64 },
});

export function getSpriteDescriptor(key) {
  return SPRITE_MANIFEST[key] ?? null;
}
