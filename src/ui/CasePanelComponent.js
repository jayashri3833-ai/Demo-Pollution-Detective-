/**
 * Pure presentation component displaying architecture readiness & case summary info.
 */
export class CasePanelComponent {
  constructor(panelElement) {
    this._panel = panelElement;
    this._summaryEl = panelElement?.querySelector("[data-case='summary']") ?? null;
    this._statusEl = panelElement?.querySelector("[data-case='status']") ?? null;
  }

  render({ level, phase, version }) {
    if (this._summaryEl && level) {
      this._summaryEl.textContent = level.summary;
    }
    if (this._statusEl) {
      this._statusEl.textContent = `${phase} • v${version}`;
    }
  }
}
