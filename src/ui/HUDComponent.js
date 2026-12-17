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
    this._discoveryEl = rootElement?.querySelector("[data-hud='map-discovery']") ?? null;
    this._mapBtn = rootElement?.querySelector("[data-action='toggle-map']") ?? null;
    this._muteBtn = rootElement?.querySelector("[data-action='toggle-mute']") ?? null;
    this._levelSelectBtn = rootElement?.querySelector("[data-action='open-level-select']") ?? null;
    this._menuBtn = rootElement?.querySelector("[data-action='open-menu']") ?? null;
  }

  bindMuteAction(onToggleMute) {
    if (!this._muteBtn) return;
    this._muteBtn.onclick = () => onToggleMute();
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
