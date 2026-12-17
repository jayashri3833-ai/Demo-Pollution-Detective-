/**
 * Pure presentation component rendering the six-level selector bar.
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
      button.className = "level-chip";
      if (level.active) {
        button.classList.add("is-active");
      }
      button.dataset.levelId = level.id;
      button.textContent = `${level.number}. ${level.title}`;
      button.title = `${level.biome} — ${level.summary}`;
      button.addEventListener("click", () => {
        if (this._onSelectLevel) {
          this._onSelectLevel(level.id);
        }
      });
      this._container.appendChild(button);
    }
  }
}
