import { SCREENS } from "../core/config.js";

/**
 * Pure presentation controller for the Main Menu and sub-screen overlays
 * (Level Selection, How to Play, Settings, Credits, and Exit/Return screen).
 */
export class MenuOverlayComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._screens = new Map();
    if (rootElement) {
      for (const el of rootElement.querySelectorAll("[data-screen-panel]")) {
        this._screens.set(el.dataset.screenPanel, el);
      }
    }

    this._levelGrid = rootElement?.querySelector("[data-menu='level-grid']") ?? null;
    this._muteToggleBtn = rootElement?.querySelector("[data-settings-action='toggle-mute']") ?? null;
    this._motionToggleBtn = rootElement?.querySelector("[data-settings-action='toggle-motion']") ?? null;
    this._resetStatusEl = rootElement?.querySelector("[data-settings='reset-status']") ?? null;

    this._handlers = {};
  }

  bindActions(handlers) {
    this._handlers = handlers ?? {};
    if (!this._root) return;

    this._bindButton("[data-menu-action='play']", () => {
      this._handlers.onPlayGame?.();
    });
    this._bindButton("[data-menu-action='level-select']", () => {
      this._handlers.onOpenLevelSelect?.();
    });
    this._bindButton("[data-menu-action='how-to-play']", () => {
      this._handlers.onOpenHowToPlay?.();
    });
    this._bindButton("[data-menu-action='settings']", () => {
      this._handlers.onOpenSettings?.();
    });
    this._bindButton("[data-menu-action='credits']", () => {
      this._handlers.onOpenCredits?.();
    });
    this._bindButton("[data-menu-action='exit']", () => {
      this._handlers.onExitGame?.();
    });

    for (const backBtn of this._root.querySelectorAll("[data-nav-action='back-to-menu']")) {
      backBtn.addEventListener("click", () => {
        this._handlers.onReturnToMenu?.();
      });
    }

    this._bindButton("[data-settings-action='toggle-mute']", () => {
      this._handlers.onToggleMute?.();
    });
    this._bindButton("[data-settings-action='toggle-motion']", () => {
      this._handlers.onToggleReducedMotion?.();
    });
    this._bindButton("[data-settings-action='reset-progress']", () => {
      this._handlers.onResetProgress?.();
      if (this._resetStatusEl) {
        this._resetStatusEl.textContent = "Investigation progress reset to Case 01.";
      }
    });
  }

  showScreen(screenName) {
    if (!this._root) return;

    const isInvestigation = screenName === SCREENS.INVESTIGATION;
    this._root.classList.toggle("is-hidden", isInvestigation);
    this._root.setAttribute("aria-hidden", String(isInvestigation));

    if (!isInvestigation && this._resetStatusEl && screenName !== SCREENS.SETTINGS) {
      this._resetStatusEl.textContent = "";
    }

    for (const [name, panel] of this._screens.entries()) {
      const active = name === screenName;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    }
  }

  renderLevels(levels = []) {
    if (!this._levelGrid) return;
    const doc = this._levelGrid.ownerDocument;
    this._levelGrid.innerHTML = "";

    for (const level of levels) {
      const card = doc.createElement("button");
      card.type = "button";
      card.className = "pd-level-tile";
      if (level.active) card.classList.add("is-active");
      if (level.completed) card.classList.add("is-completed");
      card.dataset.levelId = level.id;
      card.setAttribute("aria-label", `Launch Case ${level.number}: ${level.title}`);

      const header = doc.createElement("div");
      header.className = "pd-level-tile__header";

      const caseTag = doc.createElement("span");
      caseTag.className = "pd-level-tile__num";
      caseTag.textContent = `CASE ${String(level.number).padStart(2, "0")}`;

      const statusTag = doc.createElement("span");
      statusTag.className = "pd-level-tile__status";
      statusTag.textContent = level.completed
        ? "SOLVED"
        : level.unlocked
          ? "AVAILABLE"
          : "PREVIEW";

      header.append(caseTag, statusTag);

      const title = doc.createElement("strong");
      title.className = "pd-level-tile__title";
      title.textContent = level.title;

      const biome = doc.createElement("span");
      biome.className = "pd-level-tile__biome";
      biome.textContent = `${level.biome} • ${level.targetEvidenceCount} Clues`;

      const summary = doc.createElement("p");
      summary.className = "pd-level-tile__summary";
      summary.textContent = level.summary;

      card.append(header, title, biome, summary);
      card.addEventListener("click", () => {
        this._handlers.onLaunchLevel?.(level.id);
      });

      this._levelGrid.appendChild(card);
    }
  }

  renderSettings({ muted = false, reducedMotion = false }) {
    if (this._muteToggleBtn) {
      this._muteToggleBtn.textContent = muted ? "Sound & Ambience: Muted" : "Sound & Ambience: Enabled";
      this._muteToggleBtn.setAttribute("aria-pressed", String(Boolean(muted)));
    }
    if (this._motionToggleBtn) {
      this._motionToggleBtn.textContent = reducedMotion
        ? "Menu Motion: Reduced"
        : "Menu Motion: Full Animation";
      this._motionToggleBtn.setAttribute("aria-pressed", String(Boolean(reducedMotion)));
    }
  }

  _bindButton(selector, callback) {
    const btn = this._root.querySelector(selector);
    if (btn) {
      btn.addEventListener("click", callback);
    }
  }
}
