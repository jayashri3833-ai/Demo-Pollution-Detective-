/**
 * Cross-browser compatibility helpers for older Canvas 2D and ES runtime environments.
 */

/**
 * Installs a CanvasRenderingContext2D.prototype.roundRect fallback when missing
 * (for example, Safari < 15.4 or Firefox < 112).
 */
export function installBrowserPolyfills(targetGlobal = typeof globalThis !== "undefined" ? globalThis : null) {
  const Ctx2D = targetGlobal?.CanvasRenderingContext2D;
  if (Ctx2D && typeof Ctx2D.prototype.roundRect !== "function") {
    Ctx2D.prototype.roundRect = function roundRect(x, y, width, height, radii = 0) {
      const rVal = Array.isArray(radii) ? radii[0] ?? 0 : radii;
      const maxR = Math.min(Math.abs(width), Math.abs(height)) / 2;
      const r = Math.max(0, Math.min(Number(rVal) || 0, maxR));
      const x2 = x + width;
      const y2 = y + height;
      this.moveTo(x + r, y);
      this.lineTo(x2 - r, y);
      this.quadraticCurveTo(x2, y, x2, y + r);
      this.lineTo(x2, y2 - r);
      this.quadraticCurveTo(x2, y2, x2 - r, y2);
      this.lineTo(x + r, y2);
      this.quadraticCurveTo(x, y2, x, y2 - r);
      this.lineTo(x, y + r);
      this.quadraticCurveTo(x, y, x + r, y);
      this.closePath();
      return this;
    };
  }
}

/**
 * Deep-clones JSON-safe state using structuredClone when supported,
 * with a clean JSON clone fallback for older browsers.
 */
export function safeClone(value) {
  if (typeof globalThis !== "undefined" && typeof globalThis.structuredClone === "function") {
    return globalThis.structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}
