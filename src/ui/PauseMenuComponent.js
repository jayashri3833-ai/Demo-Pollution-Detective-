/**
 * Pure presentation component for the Investigation Pause overlay
 * providing Resume, Restart Case, Level Selection, and Return to Main Menu actions.
 */
export class PauseMenuComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._caseLabelEl = rootElement?.querySelector("[data-pause='case-label']") ?? null;
    this._resumeBtn = rootElement?.querySelector("[data-pause-action='resume']") ?? null;
    this._restartBtn = rootElement?.querySelector("[data-pause-action='restart']") ?? null;
    this._selectBtn = rootElement?.querySelector("[data-pause-action='level-select']") ?? null;
    this._menuBtn = rootElement?.querySelector("[data-pause-action='main-menu']") ?? null;
    this._isOpen = false;
    this._handlers = {};

    this._resumeBtn?.addEventListener("click", () => this._handlers.onResume?.());
    this._restartBtn?.addEventListener("click", () => this._handlers.onRestart?.());
    this._selectBtn?.addEventListener("click", () => this._handlers.onLevelSelect?.());
    this._menuBtn?.addEventListener("click", () => this._handlers.onMainMenu?.());
  }

  bindActions(handlers) {
    this._handlers = handlers ?? {};
  }

  isOpen() {
    return this._isOpen;
  }

  setOpen(open, { caseLabel = "", elapsed = "" } = {}) {
    this._isOpen = Boolean(open);
    if (!this._root) return;
    this._root.hidden = !this._isOpen;
    this._root.classList.toggle("is-open", this._isOpen);
    this._root.setAttribute("aria-hidden", String(!this._isOpen));
    if (this._isOpen && this._caseLabelEl) {
      const parts = [caseLabel, elapsed ? `Elapsed ${elapsed}` : ""].filter(Boolean);
      this._caseLabelEl.textContent = parts.join(" • ") || "Investigation paused.";
    }
  }
}
