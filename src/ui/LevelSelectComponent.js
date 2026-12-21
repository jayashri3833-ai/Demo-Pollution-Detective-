/**
 * Pure presentation component rendering the six-level case card selector dock.
 * Emits selected level IDs to an injected callback without touching gameplay state.
 */
export class LevelSelectComponent {
  constructor(containerElement) {
    this._container = containerElement;
    this._onSelectLevel = null;
  }

  bindSelectAction(onSelectLevel) {
    this._onSelectLevel = onSelectLevel;
  }

  render(levels = []) {
    if (!this._container) return;
    const doc = this._container.ownerDocument;
    this._container.innerHTML = "";

    for (const level of levels) {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = "pd-case-card";
      if (level.active && level.unlocked) {
        button.classList.add("is-active");
      }
      if (!level.unlocked) {
        button.classList.add("is-locked");
      }
      button.dataset.levelId = level.id;
      button.dataset.unlocked = String(Boolean(level.unlocked));
      button.setAttribute("aria-disabled", String(!level.unlocked));
      button.title = level.completed
        ? `${level.biome} (${level.difficulty}) — Best: ${level.bestScore ?? 0} pts (Click to replay)`
        : level.unlocked
          ? `${level.biome} (${level.difficulty}) — ${level.summary}`
          : `Locked — Complete Case ${Math.max(1, level.number - 1)} to unlock`;

      const meta = doc.createElement("span");
      meta.className = "pd-case-card__meta";
      meta.textContent = level.completed
        ? `CASE ${String(level.number).padStart(2, "0")} • SOLVED (${level.bestScore ?? 0})`
        : level.unlocked
          ? `CASE ${String(level.number).padStart(2, "0")} • ${level.difficulty}`
          : `CASE ${String(level.number).padStart(2, "0")} • LOCKED`;

      const title = doc.createElement("span");
      title.className = "pd-case-card__title";
      title.textContent = level.title;

      button.appendChild(meta);
      button.appendChild(title);

      button.addEventListener("click", () => {
        if (this._onSelectLevel) {
          this._onSelectLevel(level.id);
        }
      });
      this._container.appendChild(button);
    }
  }
}
