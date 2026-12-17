/**
 * Pure presentation component rendering active case telemetry in the DOM HUD.
 */
export class HUDComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._titleEl = rootElement?.querySelector("[data-hud='case-title']") ?? null;
    this._biomeEl = rootElement?.querySelector("[data-hud='case-biome']") ?? null;
    this._pollutionEl = rootElement?.querySelector("[data-hud='pollution-reading']") ?? null;
    this._evidenceEl = rootElement?.querySelector("[data-hud='evidence-count']") ?? null;
    this._traceEl = rootElement?.querySelector("[data-hud='trace-progress']") ?? null;
    this._discoveryEl = rootElement?.querySelector("[data-hud='map-discovery']") ?? null;
    this._toastEl = rootElement?.querySelector("[data-hud='scanner-toast']") ?? null;
    this._scanBtn = rootElement?.querySelector("[data-action='scan-trace']") ?? null;
    this._notebookBtn = rootElement?.querySelector("[data-action='toggle-notebook']") ?? null;
    this._mapBtn = rootElement?.querySelector("[data-action='toggle-map']") ?? null;
    this._muteBtn = rootElement?.querySelector("[data-action='toggle-mute']") ?? null;
    this._levelSelectBtn = rootElement?.querySelector("[data-action='open-level-select']") ?? null;
    this._menuBtn = rootElement?.querySelector("[data-action='open-menu']") ?? null;
  }

  bindMuteAction(onToggleMute) {
    if (!this._muteBtn) return;
    this._muteBtn.onclick = () => onToggleMute();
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

  renderPollution(snapshot) {
    if (!this._pollutionEl || !snapshot) return;
    this._pollutionEl.textContent = `${snapshot.pollutantLabel}: ${snapshot.reading} ${snapshot.unit}`;
  }

  renderEvidence(snapshot) {
    if (!this._evidenceEl || !snapshot) return;
    this._evidenceEl.textContent = `Evidence: ${snapshot.collectedCount} / ${snapshot.targetCount}`;
  }

  renderTrace(traceSnapshot) {
    if (!traceSnapshot) return;
    if (this._traceEl) {
      this._traceEl.textContent = traceSnapshot.sourceConfirmed
        ? "Source: Confirmed"
        : `Trails: ${traceSnapshot.tracedCount}/${traceSnapshot.totalNodes}`;
    }
    if (this._scanBtn) {
      const target = traceSnapshot.nearbyTarget;
      this._scanBtn.textContent = target ? `Scan: ${target.label} [E]` : "Scan [E]";
      this._scanBtn.classList.toggle("is-ready", Boolean(target));
    }
    if (this._toastEl) {
      if (traceSnapshot.lastVerdict) {
        this._toastEl.hidden = false;
        this._toastEl.dataset.tone = traceSnapshot.lastVerdict.tone;
        this._toastEl.textContent = traceSnapshot.lastVerdict.message;
      } else {
        this._toastEl.hidden = true;
        this._toastEl.textContent = "";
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

  renderMuted(muted) {
    if (!this._muteBtn) return;
    this._muteBtn.textContent = muted ? "Audio: Muted" : "Audio: On";
    this._muteBtn.setAttribute("aria-pressed", String(Boolean(muted)));
  }
}
