/**
 * Reusable timer utility for tracking investigation duration per level.
 */
export class InvestigationTimer {
  constructor() {
    this._elapsedSeconds = 0;
    this._running = false;
  }

  start() {
    this._running = true;
  }

  pause() {
    this._running = false;
  }

  reset() {
    this._elapsedSeconds = 0;
    this._running = false;
  }

  update(dt) {
    if (!this._running) return;
    this._elapsedSeconds += Math.max(0, dt);
  }

  getElapsedSeconds() {
    return this._elapsedSeconds;
  }
}
