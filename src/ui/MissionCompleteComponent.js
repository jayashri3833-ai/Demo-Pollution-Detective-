/**
 * Pure presentation component rendering the Mission Solved summary modal.
 */
export class MissionCompleteComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._titleEl = rootElement?.querySelector("[data-mission='title']") ?? null;
    this._rankEl = rootElement?.querySelector("[data-mission='rank']") ?? null;
    this._statsEl = rootElement?.querySelector("[data-mission='stats']") ?? null;
    this._nextBtn = rootElement?.querySelector("[data-mission-action='next-level']") ?? null;
    this._selectBtn = rootElement?.querySelector("[data-mission-action='level-select']") ?? null;
    this._closeBtn = rootElement?.querySelector("[data-mission-action='close']") ?? null;

    this._nextLevelId = null;
    this._handlers = {};

    this._nextBtn?.addEventListener("click", () => {
      if (this._nextLevelId) {
        this._handlers.onNextLevel?.(this._nextLevelId);
      }
    });
    this._selectBtn?.addEventListener("click", () => {
      this._handlers.onLevelSelect?.();
    });
    this._closeBtn?.addEventListener("click", () => {
      this.setOpen(false);
    });
  }

  bindActions(handlers) {
    this._handlers = handlers ?? {};
  }

  setOpen(open) {
    if (!this._root) return;
    this._root.hidden = !open;
    this._root.setAttribute("aria-hidden", String(!open));
  }

  renderCompletion(summary) {
    if (!summary) return;
    this._nextLevelId = summary.nextLevelId ?? null;

    if (this._titleEl) {
      this._titleEl.textContent = `Case ${String(summary.levelNumber).padStart(2, "0")} Solved: ${summary.title}`;
    }
    if (this._rankEl) {
      this._rankEl.textContent = `RANK ${summary.rank}`;
    }
    if (this._statsEl) {
      this._statsEl.textContent =
        `Time: ${summary.formattedTime} • Score: ${summary.finalScore} (Base ${summary.baseScore} + Time ${summary.timeBonus} + Safety ${summary.safetyBonus})`;
    }
    if (this._nextBtn) {
      if (summary.nextLevelId) {
        this._nextBtn.hidden = false;
        this._nextBtn.textContent = `Next Case: ${summary.nextLevelTitle} ->`;
      } else {
        this._nextBtn.hidden = true;
      }
    }

    this.setOpen(true);
  }
}
