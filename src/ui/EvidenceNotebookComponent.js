/**
 * Pure presentation component displaying collected investigation clues
 * and recent contextual inspection messages.
 */
export class EvidenceNotebookComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._cluesList = rootElement?.querySelector("[data-notebook='clues']") ?? null;
    this._messagesList = rootElement?.querySelector("[data-notebook='messages']") ?? null;
    this._closeBtn = rootElement?.querySelector("[data-notebook-action='close']") ?? null;
    this._isOpen = false;
    this._onClose = null;

    this._closeBtn?.addEventListener("click", () => {
      this._onClose?.();
    });
  }

  bindClose(onClose) {
    this._onClose = onClose;
  }

  isOpen() {
    return this._isOpen;
  }

  setOpen(open) {
    this._isOpen = Boolean(open);
    if (!this._root) return;
    this._root.hidden = !this._isOpen;
    this._root.setAttribute("aria-hidden", String(!this._isOpen));
  }

  render({ evidence = null, investigation = null }) {
    if (this._cluesList && evidence) {
      const doc = this._cluesList.ownerDocument;
      this._cluesList.innerHTML = "";
      for (const item of evidence.items ?? []) {
        const card = doc.createElement("div");
        card.className = item.collected ? "pd-clue-entry is-collected" : "pd-clue-entry";

        const top = doc.createElement("div");
        top.className = "pd-map-item__top";
        const name = doc.createElement("strong");
        name.textContent = item.collected ? item.title : `Uncollected Signal (${item.sector})`;
        const badge = doc.createElement("span");
        badge.className = "pd-map-item__badge";
        badge.textContent = item.collected ? "COLLECTED" : item.category.toUpperCase();
        top.append(name, badge);

        const desc = doc.createElement("p");
        desc.className = "pd-guide-copy";
        desc.textContent = item.collected
          ? item.description
          : "Explore this sector and press [E] to collect evidence.";

        card.append(top, desc);
        this._cluesList.appendChild(card);
      }
    }

    if (this._messagesList && investigation) {
      const doc = this._messagesList.ownerDocument;
      this._messagesList.innerHTML = "";
      for (const msg of (investigation.messages ?? []).slice(0, 6)) {
        const row = doc.createElement("div");
        row.className = "pd-log-entry";
        const title = doc.createElement("strong");
        title.textContent = msg.title;
        const body = doc.createElement("span");
        body.textContent = msg.text;
        row.append(title, body);
        this._messagesList.appendChild(row);
      }
    }
  }
}
