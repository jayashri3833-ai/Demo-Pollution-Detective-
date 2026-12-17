/**
 * Pure presentation component rendering the six-level case card selector.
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
    this._container.innerHTML = "";

    for (const level of levels) {
      const button = this._container.ownerDocument.createElement("button");
      button.type = "button";
      button.className = "pd-case-card";
      if (level.active) {
        button.classList.add("is-active");
      }
      button.dataset.levelId = level.id;
      button.title = `${level.biome} — ${level.summary}`;

      const meta = this._container.ownerDocument.createElement("span");
      meta.className = "pd-case-card__meta";
      meta.textContent = `CASE ${String(level.number).padStart(2, "0")} • ${level.biome}`;

      const title = this._container.ownerDocument.createElement("span");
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
