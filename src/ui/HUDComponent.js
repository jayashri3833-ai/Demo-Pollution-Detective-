/**
 * Pure presentation component rendering active case telemetry in the DOM HUD.
 */
export class HUDComponent {
  constructor(rootElement, doc = typeof document !== "undefined" ? document : null) {
    this._root = rootElement;
    this._doc = doc;
    this._titleEl = rootElement?.querySelector("[data-hud='case-title']") ?? null;
    this._biomeEl = rootElement?.querySelector("[data-hud='case-biome']") ?? null;
    this._timerEl = rootElement?.querySelector("[data-hud='timer']") ?? null;
    this._scoreEl = rootElement?.querySelector("[data-hud='score']") ?? null;
    this._healthValueEl = rootElement?.querySelector("[data-hud='health-value']") ?? null;
    this._healthBarEl = rootElement?.querySelector("[data-hud='health-bar']") ?? null;
    this._safetyValueEl = rootElement?.querySelector("[data-hud='safety-value']") ?? null;
    this._safetyBarEl = rootElement?.querySelector("[data-hud='safety-bar']") ?? null;
    this._pollutionEl = rootElement?.querySelector("[data-hud='pollution-reading']") ?? null;
    this._weatherEl = rootElement?.querySelector("[data-hud='weather-status']") ?? null;
    this._tideEl = rootElement?.querySelector("[data-hud='tide-status']") ?? null;
    this._evidenceEl = rootElement?.querySelector("[data-hud='evidence-count']") ?? null;
    this._traceEl = rootElement?.querySelector("[data-hud='trace-progress']") ?? null;
    this._discoveryEl = rootElement?.querySelector("[data-hud='map-discovery']") ?? null;
    this._toastEl = rootElement?.querySelector("[data-hud='scanner-toast']") ?? null;
    this._scanBtn = rootElement?.querySelector("[data-action='scan-trace']") ?? null;
    this._notebookBtn = rootElement?.querySelector("[data-action='toggle-notebook']") ?? null;
    this._mapBtn = rootElement?.querySelector("[data-action='toggle-map']") ?? null;
    this._pauseBtn = rootElement?.querySelector("[data-action='toggle-pause']") ?? null;
    this._muteBtn = rootElement?.querySelector("[data-action='toggle-mute']") ?? null;
    this._tutorialBtn = rootElement?.querySelector("[data-action='open-tutorial']") ?? null;
    this._levelSelectBtn = rootElement?.querySelector("[data-action='open-level-select']") ?? null;
    this._menuBtn = rootElement?.querySelector("[data-action='open-menu']") ?? null;

    this._objectivesListEl = doc?.querySelector("[data-hud='objectives-list']") ?? null;
    this._objectivesSummaryEl = doc?.querySelector("[data-hud='objectives-summary']") ?? null;
  }

  bindMuteAction(onToggleMute) {
    if (!this._muteBtn) return;
    this._muteBtn.onclick = () => onToggleMute();
  }

  bindTutorialAction(onOpenTutorial) {
    if (!this._tutorialBtn) return;
    this._tutorialBtn.onclick = () => onOpenTutorial?.();
  }

  bindScanAction(onScanTrace) {
    if (!this._scanBtn) return;
    this._scanBtn.onclick = () => onScanTrace();
  }

  bindNotebookAction(onToggleNotebook) {
    if (!this._notebookBtn) return;
    this._notebookBtn.onclick = () => onToggleNotebook();
  }

  bindMapAction(onToggleMap) {
    if (!this._mapBtn) return;
    this._mapBtn.onclick = () => onToggleMap();
  }

  bindPauseAction(onTogglePause) {
    if (!this._pauseBtn) return;
    this._pauseBtn.onclick = () => onTogglePause?.();
  }

  bindLevelSelectAction(onOpenLevelSelect) {
    if (!this._levelSelectBtn) return;
    this._levelSelectBtn.onclick = () => onOpenLevelSelect();
  }

  bindMenuAction(onOpenMenu) {
    if (!this._menuBtn) return;
    this._menuBtn.onclick = () => onOpenMenu();
  }

  renderLevel(level) {
    if (!level) return;
    if (this._titleEl) {
      this._titleEl.textContent = `Case ${String(level.number).padStart(2, "0")}: ${level.title}`;
    }
    if (this._biomeEl) {
      this._biomeEl.textContent = `${level.biome} • ${level.difficulty}`;
    }
  }

  renderGameplayStats(stats) {
    if (!stats) return;
    if (this._timerEl) {
      this._timerEl.textContent = stats.formattedTime;
    }
    if (this._scoreEl) {
      this._scoreEl.textContent = `Score: ${stats.score}`;
    }
    if (this._healthValueEl) {
      this._healthValueEl.textContent = `${stats.health}%`;
    }
    if (this._healthBarEl) {
      this._healthBarEl.style.width = `${stats.health}%`;
      this._healthBarEl.dataset.level = stats.health < 45 ? "low" : "ok";
    }
    if (this._safetyValueEl) {
      this._safetyValueEl.textContent = `${stats.safety}%`;
    }
    if (this._safetyBarEl) {
      this._safetyBarEl.style.width = `${stats.safety}%`;
      this._safetyBarEl.dataset.status = stats.safetyStatus;
    }

    this._renderObjectives(stats.objectives ?? []);
  }

  _renderObjectives(objectives) {
    if (!this._objectivesListEl) return;
    const doc = this._objectivesListEl.ownerDocument;
    this._objectivesListEl.innerHTML = "";

    let doneCount = 0;
    for (const obj of objectives) {
      if (obj.completed) doneCount += 1;
      const li = doc.createElement("li");
      li.className = obj.completed ? "pd-objective-item is-completed" : "pd-objective-item";
      li.dataset.objectiveId = obj.id;

      const label = doc.createElement("span");
      label.textContent = `${obj.completed ? "✓" : "○"} ${obj.label}`;

      const progress = doc.createElement("span");
      progress.className = "pd-objective-item__progress";
      progress.textContent = `${obj.current}/${obj.target}`;

      li.append(label, progress);
      this._objectivesListEl.appendChild(li);
    }

    if (this._objectivesSummaryEl) {
      this._objectivesSummaryEl.textContent = `${doneCount} / ${objectives.length}`;
    }
  }

  renderPollution(snapshot) {
    if (!this._pollutionEl || !snapshot) return;
    this._pollutionEl.textContent = `${snapshot.pollutantLabel}: ${snapshot.reading} ${snapshot.unit}`;
  }

  renderWeather(weatherSnapshot) {
    if (!this._weatherEl) return;
    if (!weatherSnapshot?.enabled) {
      this._weatherEl.hidden = true;
      return;
    }
    this._weatherEl.hidden = false;
    this._weatherEl.textContent = `${weatherSnapshot.label} • Flow ${weatherSnapshot.flowMultiplier.toFixed(1)}x`;
  }

  renderTide(tideSnapshot) {
    if (!this._tideEl) return;
    if (!tideSnapshot?.enabled) {
      this._tideEl.hidden = true;
      return;
    }
    this._tideEl.hidden = false;
    this._tideEl.textContent = `${tideSnapshot.label} • Spill ${Math.round((tideSnapshot.spillSpread ?? 0) * 100)}%`;
  }

  renderEvidence(snapshot) {
    if (!this._evidenceEl || !snapshot) return;
    this._evidenceEl.textContent = `Evidence: ${snapshot.collectedCount} / ${snapshot.targetCount}`;
  }

  renderTrace(traceSnapshot) {
    if (!traceSnapshot) return;
    if (this._traceEl) {
      const totalSources = traceSnapshot.totalTrueSources ?? 1;
      if (totalSources > 1) {
        this._traceEl.textContent = traceSnapshot.sourceConfirmed
          ? `All ${totalSources} Sources Confirmed`
          : `Sources: ${traceSnapshot.confirmedSourcesCount ?? 0}/${totalSources} • Trails: ${traceSnapshot.tracedCount}/${traceSnapshot.totalNodes}`;
      } else {
        this._traceEl.textContent = traceSnapshot.sourceConfirmed
          ? "Source: Confirmed"
          : `Trails: ${traceSnapshot.tracedCount}/${traceSnapshot.totalNodes}`;
      }
    }
  }

  renderInvestigation(investigationSnapshot) {
    if (!investigationSnapshot) return;
    if (this._scanBtn) {
      const prompt = investigationSnapshot.nearbyPrompt;
      this._scanBtn.textContent = prompt ? prompt.promptText : "Inspect [E]";
      this._scanBtn.classList.toggle("is-ready", Boolean(prompt));
    }
    if (this._toastEl && investigationSnapshot.latestMessage) {
      this._toastEl.hidden = false;
      this._toastEl.dataset.tone = investigationSnapshot.latestMessage.tone ?? "info";
      this._toastEl.textContent = investigationSnapshot.latestMessage.text;
    }
  }

  renderNotebookOpen(isOpen) {
    if (!this._notebookBtn) return;
    this._notebookBtn.setAttribute("aria-pressed", String(Boolean(isOpen)));
    this._notebookBtn.textContent = isOpen ? "Close Notes [N]" : "Clues [N]";
  }

  renderDiscovery(mapSnapshot) {
    if (!this._discoveryEl || !mapSnapshot) return;
    this._discoveryEl.textContent = `Explored: ${mapSnapshot.discoveryPercent}%`;
  }

  renderMapOpen(isOpen) {
    if (!this._mapBtn) return;
    this._mapBtn.setAttribute("aria-pressed", String(Boolean(isOpen)));
    this._mapBtn.textContent = isOpen ? "Close Map [M]" : "Map [M]";
  }

  renderPaused(isPaused) {
    if (!this._pauseBtn) return;
    this._pauseBtn.setAttribute("aria-pressed", String(Boolean(isPaused)));
    this._pauseBtn.textContent = isPaused ? "Resume [P]" : "Pause [P]";
  }

  renderMuted(muted) {
    if (!this._muteBtn) return;
    this._muteBtn.textContent = muted ? "Audio: Muted" : "Audio: On";
    this._muteBtn.setAttribute("aria-pressed", String(Boolean(muted)));
  }

  renderTutorialButton(tutorialSnapshot) {
    if (!this._tutorialBtn) return;
    const shouldShow = Boolean(tutorialSnapshot?.enabled && !tutorialSnapshot?.visible);
    this._tutorialBtn.hidden = !shouldShow;
  }
}
