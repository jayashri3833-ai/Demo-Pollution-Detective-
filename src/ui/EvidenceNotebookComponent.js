/**
 * Pure presentation component for the Evidence Inventory & Specimen Inspector.
 * Displays Water Samples, Soil Samples, and Pollution Evidence, supports filtering,
 * and allows players to inspect collected evidence for detailed forensic findings.
 */
export class EvidenceNotebookComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._cluesList = rootElement?.querySelector("[data-notebook='clues']") ?? null;
    this._inspectorEl = rootElement?.querySelector("[data-evidence='inspector']") ?? null;
    this._summaryEl = rootElement?.querySelector("[data-evidence='summary']") ?? null;
    this._messagesList = rootElement?.querySelector("[data-notebook='messages']") ?? null;
    this._closeBtn = rootElement?.querySelector("[data-notebook-action='close']") ?? null;
    this._filterButtons = rootElement
      ? Array.from(rootElement.querySelectorAll("[data-evidence-filter]"))
      : [];

    this._isOpen = false;
    this._activeFilter = "all";
    this._selectedItemId = null;
    this._latestData = { evidence: null, investigation: null };
    this._onClose = null;
    this._onInspect = null;

    this._closeBtn?.addEventListener("click", () => {
      this._onClose?.();
    });

    for (const btn of this._filterButtons) {
      btn.addEventListener("click", () => {
        this._activeFilter = btn.dataset.evidenceFilter ?? "all";
        for (const other of this._filterButtons) {
          const active = other === btn;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        }
        this.render(this._latestData);
      });
    }
  }

  bindClose(onClose) {
    this._onClose = onClose;
  }

  bindInspect(onInspect) {
    this._onInspect = onInspect;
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
    this._latestData = { evidence, investigation };

    if (this._summaryEl && evidence?.categoryCounts) {
      const counts = evidence.categoryCounts;
      const water = counts.water_sample ?? { collected: 0, total: 0 };
      const soil = counts.soil_sample ?? { collected: 0, total: 0 };
      const pol = counts.pollution_evidence ?? { collected: 0, total: 0 };
      this._summaryEl.textContent =
        `Water: ${water.collected}/${water.total} • Soil: ${soil.collected}/${soil.total} • Evidence: ${pol.collected}/${pol.total}`;
    }

    if (this._cluesList && evidence) {
      const doc = this._cluesList.ownerDocument;
      this._cluesList.innerHTML = "";

      const items = (evidence.items ?? []).filter(
        (item) => this._activeFilter === "all" || item.evidenceType === this._activeFilter
      );

      for (const item of items) {
        const card = doc.createElement("button");
        card.type = "button";
        card.className = "pd-clue-entry";
        if (item.collected) card.classList.add("is-collected");
        if (item.analyzed) card.classList.add("is-inspected");
        if (this._selectedItemId === item.id) card.classList.add("is-selected");
        card.dataset.evidenceId = item.id;
        card.dataset.evidenceType = item.evidenceType;

        const top = doc.createElement("div");
        top.className = "pd-map-item__top";
        const name = doc.createElement("strong");
        name.textContent = item.collected ? item.title : `Uncollected (${item.sector})`;
        const badge = doc.createElement("span");
        badge.className = "pd-map-item__badge";
        badge.textContent = item.analyzed
          ? `${item.evidenceBadge} • INSPECTED`
          : item.collected
            ? `${item.evidenceBadge} • COLLECTED`
            : `${item.evidenceBadge} • UNCOLLECTED`;
        top.append(name, badge);

        const desc = doc.createElement("p");
        desc.className = "pd-guide-copy";
        desc.textContent = item.collected
          ? `${item.evidenceTypeLabel} — Click to inspect forensic findings.`
          : `Locate this ${item.evidenceTypeLabel.toLowerCase()} in ${item.sector} and press [E].`;

        card.append(top, desc);
        card.addEventListener("click", () => {
          this._selectedItemId = item.id;
          if (item.collected) {
            this._onInspect?.(item.id);
          }
          this.render(this._latestData);
        });
        this._cluesList.appendChild(card);
      }

      this._renderInspector(evidence.items ?? []);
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

  _renderInspector(allItems) {
    if (!this._inspectorEl) return;
    const doc = this._inspectorEl.ownerDocument;
    this._inspectorEl.innerHTML = "";

    const selected =
      allItems.find((item) => item.id === this._selectedItemId) ??
      allItems.find((item) => item.collected) ??
      allItems[0] ??
      null;

    if (!selected) {
      this._inspectorEl.textContent = "Collect evidence in the field to inspect specimen data.";
      return;
    }

    const badgeRow = doc.createElement("div");
    badgeRow.className = "pd-map-item__top";
    const typeTag = doc.createElement("span");
    typeTag.className = "pd-badge";
    typeTag.textContent = selected.evidenceTypeLabel.toUpperCase();
    const statusTag = doc.createElement("span");
    statusTag.className = "pd-map-item__badge";
    statusTag.textContent = selected.analyzed
      ? "FORENSICS COMPLETE"
      : selected.collected
        ? "READY TO INSPECT"
        : "NOT COLLECTED";
    badgeRow.append(typeTag, statusTag);

    const heading = doc.createElement("strong");
    heading.className = "pd-guide-heading";
    heading.textContent = selected.collected
      ? selected.title
      : `Uncollected ${selected.evidenceTypeLabel} (${selected.sector})`;

    const body = doc.createElement("p");
    body.className = "pd-guide-copy";

    if (!selected.collected) {
      body.textContent = `Search the ${selected.sector} sector and press [E] to collect this ${selected.evidenceTypeLabel.toLowerCase()}.`;
      this._inspectorEl.append(badgeRow, heading, body);
      return;
    }

    const contaminant = doc.createElement("div");
    contaminant.className = "pd-map-detail__meta";
    contaminant.textContent = `Signature: ${selected.contaminant} • Sector: ${selected.sector}`;

    body.textContent = selected.description;

    const labBox = doc.createElement("p");
    labBox.className = "pd-inspector-findings";
    labBox.textContent = selected.analyzed
      ? `Lab Analysis: ${selected.labFindings}`
      : "Click 'Inspect Specimen' to run portable lab analysis on this sample.";

    this._inspectorEl.append(badgeRow, heading, contaminant, body, labBox);

    if (!selected.analyzed) {
      const inspectBtn = doc.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "pd-btn pd-btn--primary";
      inspectBtn.dataset.evidenceAction = "inspect-selected";
      inspectBtn.textContent = "Inspect Specimen";
      inspectBtn.addEventListener("click", () => {
        this._selectedItemId = selected.id;
        this._onInspect?.(selected.id);
      });
      this._inspectorEl.appendChild(inspectBtn);
    }
  }
}
