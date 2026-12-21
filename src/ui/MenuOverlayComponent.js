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
    this._progressCountEl = rootElement?.querySelector("[data-level-select='progress-count']") ?? null;
    this._feedbackEl = rootElement?.querySelector("[data-level-select='feedback']") ?? null;
    this._muteToggleBtn = rootElement?.querySelector("[data-settings-action='toggle-mute']") ?? null;
    this._motionToggleBtn = rootElement?.querySelector("[data-settings-action='toggle-motion']") ?? null;
    this._resetStatusEl = rootElement?.querySelector("[data-settings='reset-status']") ?? null;
    this._volumeSliders = rootElement
      ? Array.from(rootElement.querySelectorAll("[data-volume-slider]"))
      : [];
    this._volumeLabels = new Map(
      rootElement
        ? Array.from(rootElement.querySelectorAll("[data-volume-value]")).map((el) => [
            el.dataset.volumeValue,
            el,
          ])
        : []
    );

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
    this._bindButton("[data-settings-action='test-audio']", () => {
      this._handlers.onTestAudio?.();
    });
    for (const slider of this._volumeSliders) {
      const channel = slider.dataset.volumeSlider;
      slider.addEventListener("input", () => {
        const val = Number(slider.value) / 100;
        const labelEl = this._volumeLabels.get(channel);
        if (labelEl) {
          labelEl.textContent = `${Math.round(val * 100)}%`;
        }
        this._handlers.onChangeVolume?.(channel, val);
      });
    }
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
    if (screenName !== SCREENS.LEVEL_SELECT) {
      this.clearLockedFeedback();
    }

    for (const [name, panel] of this._screens.entries()) {
      const active = name === screenName;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    }
  }

  showLockedFeedback({ number, title, requiredLevelNumber }) {
    if (!this._feedbackEl) return;
    this._feedbackEl.hidden = false;
    this._feedbackEl.textContent =
      `Case ${String(number).padStart(2, "0")}: ${title} is currently locked. Complete Case ${String(requiredLevelNumber).padStart(2, "0")} to unlock this site.`;
  }

  clearLockedFeedback() {
    if (!this._feedbackEl) return;
    this._feedbackEl.hidden = true;
    this._feedbackEl.textContent = "";
  }

  renderLevels(levels = []) {
    if (!this._levelGrid) return;
    const doc = this._levelGrid.ownerDocument;
    this._levelGrid.innerHTML = "";

    const unlockedCount = levels.filter((lvl) => lvl.unlocked).length;
    const solvedCount = levels.filter((lvl) => lvl.completed).length;
    const totalScore = levels.reduce((sum, lvl) => sum + (lvl.bestScore ?? 0), 0);
    if (this._progressCountEl) {
      this._progressCountEl.textContent =
        `Unlocked: ${unlockedCount} / ${levels.length} • Solved: ${solvedCount}/${levels.length} • Total Score: ${totalScore}`;
    }

    for (const level of levels) {
      const card = doc.createElement("button");
      card.type = "button";
      card.className = "pd-level-tile";
      card.classList.add(level.unlocked ? "is-unlocked" : "is-locked");
      if (level.active && level.unlocked) card.classList.add("is-active");
      if (level.completed) card.classList.add("is-completed");

      card.dataset.levelId = level.id;
      card.dataset.unlocked = String(Boolean(level.unlocked));
      card.setAttribute("aria-disabled", String(!level.unlocked));
      card.setAttribute(
        "aria-label",
        level.unlocked
          ? `Launch Case ${level.number}: ${level.title} (${level.difficulty})`
          : `Case ${level.number}: ${level.title} is locked`
      );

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
          ? "UNLOCKED"
          : "LOCKED";

      header.append(caseTag, statusTag);

      const title = doc.createElement("strong");
      title.className = "pd-level-tile__title";
      title.textContent = level.title;

      const metaRow = doc.createElement("div");
      metaRow.className = "pd-level-tile__meta-row";

      const biome = doc.createElement("span");
      biome.className = "pd-level-tile__biome";
      biome.textContent = `${level.biome} • ${level.targetEvidenceCount} Clues`;

      const difficulty = doc.createElement("span");
      difficulty.className = "pd-difficulty";
      difficulty.textContent = level.difficulty;

      const bars = doc.createElement("span");
      bars.className = "pd-difficulty__bars";
      bars.setAttribute("aria-hidden", "true");
      const tier = level.difficultyTier ?? 1;
      for (let i = 1; i <= 5; i += 1) {
        const bar = doc.createElement("span");
        bar.className = i <= tier ? "pd-difficulty__bar is-filled" : "pd-difficulty__bar";
        bars.appendChild(bar);
      }
      difficulty.appendChild(bars);

      metaRow.append(biome, difficulty);

      const summary = doc.createElement("p");
      summary.className = "pd-level-tile__summary";
      summary.textContent = level.summary;

      const footer = doc.createElement("div");
      footer.className = "pd-level-tile__footer";
      const footerText = doc.createElement("span");
      if (level.completed) {
        footerText.textContent = `Best: ${level.bestScore ?? 0} pts • Replay Investigation ->`;
      } else {
        footerText.textContent = level.unlocked
          ? "Launch Investigation ->"
          : `Complete Case ${String(Math.max(1, level.number - 1)).padStart(2, "0")} to Unlock`;
      }
      footer.appendChild(footerText);

      card.append(header, title, metaRow, summary, footer);
      card.addEventListener("click", () => {
        if (level.unlocked) {
          this.clearLockedFeedback();
        }
        this._handlers.onLaunchLevel?.(level.id);
      });

      this._levelGrid.appendChild(card);
    }
  }

  renderSettings({ muted = false, reducedMotion = false, volumes = null }) {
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
    if (volumes) {
      for (const slider of this._volumeSliders) {
        const channel = slider.dataset.volumeSlider;
        if (!(channel in volumes)) continue;
        const pct = Math.round((volumes[channel] ?? 0) * 100);
        slider.value = String(pct);
        const labelEl = this._volumeLabels.get(channel);
        if (labelEl) {
          labelEl.textContent = `${pct}%`;
        }
      }
    }
  }

  _bindButton(selector, callback) {
    const btn = this._root.querySelector(selector);
    if (btn) {
      btn.addEventListener("click", callback);
    }
  }
}
