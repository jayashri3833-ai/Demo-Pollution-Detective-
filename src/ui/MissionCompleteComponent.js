/**
 * Pure presentation component rendering both Mission Victory and Mission Failure screens.
 */
export class MissionCompleteComponent {
  constructor(rootElement, doc = typeof document !== "undefined" ? document : null) {
    this._root = rootElement;
    this._doc = doc ?? rootElement?.ownerDocument ?? null;
    this._cardEl = rootElement?.querySelector(".pd-mission-card") ?? rootElement;
    this._titleEl = rootElement?.querySelector("[data-mission='title']") ?? null;
    this._rankEl = rootElement?.querySelector("[data-mission='rank']") ?? null;
    this._statsEl = rootElement?.querySelector("[data-mission='stats']") ?? null;
    this._checklistEl = rootElement?.querySelector("[data-mission='checklist']") ?? null;
    this._reportEl = rootElement?.querySelector("[data-mission='report']") ?? null;
    this._unlockEl = rootElement?.querySelector("[data-mission='unlock-note']") ?? null;
    this._nextBtn = rootElement?.querySelector("[data-mission-action='next-level']") ?? null;
    this._retryBtn = rootElement?.querySelector("[data-mission-action='retry-level']") ?? null;
    this._selectBtn = rootElement?.querySelector("[data-mission-action='level-select']") ?? null;
    this._menuBtn = rootElement?.querySelector("[data-mission-action='main-menu']") ?? null;
    this._closeBtn = rootElement?.querySelector("[data-mission-action='close']") ?? null;

    this._currentLevelId = null;
    this._nextLevelId = null;
    this._handlers = {};

    this._nextBtn?.addEventListener("click", () => {
      if (this._nextLevelId) {
        this._handlers.onNextLevel?.(this._nextLevelId);
      }
    });
    this._retryBtn?.addEventListener("click", () => {
      if (this._currentLevelId) {
        this._handlers.onRetryLevel?.(this._currentLevelId);
      }
    });
    this._selectBtn?.addEventListener("click", () => {
      this._handlers.onLevelSelect?.();
    });
    this._menuBtn?.addEventListener("click", () => {
      this._handlers.onMainMenu?.();
    });
    this._closeBtn?.addEventListener("click", () => {
      this.setOpen(false);
      this._handlers.onClose?.();
    });
  }

  bindActions(handlers) {
    this._handlers = handlers ?? {};
  }

  setOpen(open) {
    if (!this._root) return;
    this._root.hidden = !open;
    this._root.classList.toggle("is-open", Boolean(open));
    this._root.setAttribute("aria-hidden", String(!open));
  }

  renderCompletion(summary) {
    if (!summary) return;
    this._currentLevelId = summary.levelId ?? null;
    this._nextLevelId = summary.nextLevelId ?? null;

    this._root?.classList.remove("is-failure");
    this._root?.classList.add("is-victory");
    this._cardEl?.classList.remove("is-failure");
    this._cardEl?.classList.add("is-victory");
    const showReport = Boolean(summary.investigationReport && summary.isFinalMission);
    this._cardEl?.classList.toggle("has-report", showReport);

    if (this._titleEl) {
      this._titleEl.textContent = `Case ${String(summary.levelNumber).padStart(2, "0")} Solved: ${summary.title}`;
    }
    if (this._rankEl) {
      this._rankEl.textContent = summary.isFinalMission
        ? `FINAL MISSION VICTORY • RANK ${summary.rank}`
        : `VICTORY • RANK ${summary.rank}`;
    }
    if (this._statsEl) {
      const drainagePart = summary.drainageBonus ? ` + Drainage ${summary.drainageBonus}` : "";
      const runoffPart = summary.runoffBonus ? ` + Runoff ${summary.runoffBonus}` : "";
      const tidalPart = summary.tidalBonus ? ` + Tidal ${summary.tidalBonus}` : "";
      const multiPart = summary.multiSourceBonus ? ` + Multi-Source ${summary.multiSourceBonus}` : "";
      this._statsEl.textContent =
        `Time: ${summary.formattedTime} • Score: ${summary.finalScore} (Base ${summary.baseScore} + Time ${summary.timeBonus} + Safety ${summary.safetyBonus}${drainagePart}${runoffPart}${tidalPart}${multiPart})`;
    }

    const checklist = [
      {
        done: Boolean(summary.sourceConfirmed),
        label: `Pollution Source: ${summary.sourceLabel ?? "Confirmed"}`,
      },
      {
        done: (summary.evidenceCollected ?? 0) >= (summary.targetEvidenceCount ?? 1),
        label: summary.categorySummary
          ? `Evidence Collected & Analyzed (${summary.evidenceCollected ?? 0}/${summary.targetEvidenceCount ?? 0}): ${summary.categorySummary}`
          : `Evidence Collected & Analyzed: ${summary.evidenceCollected ?? 0} / ${summary.targetEvidenceCount ?? 0}`,
      },
    ];
    if (summary.drainageSummary) {
      checklist.push({
        done: Boolean(summary.drainageSatisfied),
        label: `Drainage Network Tracked: ${summary.drainageSummary} (+${summary.drainageBonus ?? 0} bonus)`,
      });
    }
    if (summary.runoffSummary) {
      checklist.push({
        done: Boolean(summary.runoffSatisfied),
        label: `Rainfall Runoff Tracked: ${summary.runoffSummary} (+${summary.runoffBonus ?? 0} bonus)`,
      });
    }
    if (summary.tidalSummary) {
      checklist.push({
        done: Boolean(summary.marineSatisfied),
        label: `Marine & Tidal Tracking: ${summary.tidalSummary} (+${summary.tidalBonus ?? 0} bonus)`,
      });
    }
    checklist.push({
      done: (summary.finalScore ?? 0) >= (summary.passingScore ?? 0),
      label: `Final Score ${summary.finalScore ?? 0} (Target ${summary.passingScore ?? 0}+)`,
    });
    this._renderChecklist(checklist);
    this._renderInvestigationReport(showReport ? summary.investigationReport : null);

    if (this._unlockEl) {
      if (summary.unlockedMessage) {
        this._unlockEl.hidden = false;
        this._unlockEl.textContent = summary.unlockedMessage;
      } else {
        this._unlockEl.hidden = true;
      }
    }

    if (this._nextBtn) {
      if (summary.nextLevelId) {
        this._nextBtn.hidden = false;
        this._nextBtn.textContent = `Next Case: ${summary.nextLevelTitle} ->`;
      } else {
        this._nextBtn.hidden = true;
      }
    }
    if (this._retryBtn) {
      this._retryBtn.hidden = false;
      this._retryBtn.className = "pd-btn";
      this._retryBtn.textContent = "Replay Case";
    }
    if (this._closeBtn) {
      this._closeBtn.hidden = false;
    }

    this.setOpen(true);
  }

  renderFailure(summary) {
    if (!summary) return;
    this._currentLevelId = summary.levelId ?? null;
    this._nextLevelId = null;

    this._root?.classList.remove("is-victory");
    this._root?.classList.add("is-failure");
    this._cardEl?.classList.remove("is-victory");
    this._cardEl?.classList.remove("has-report");
    this._cardEl?.classList.add("is-failure");
    this._renderInvestigationReport(null);

    if (this._titleEl) {
      this._titleEl.textContent = `Case ${String(summary.levelNumber).padStart(2, "0")} Failed: ${summary.failureHeading}`;
    }
    if (this._rankEl) {
      this._rankEl.textContent = "MISSION FAILED";
    }
    if (this._statsEl) {
      this._statsEl.textContent = summary.failureDetail;
    }

    const failureChecklist = [
      {
        done: Boolean(summary.sourceConfirmed),
        label: `Pollution Source Identified: ${summary.sourceConfirmed ? "Yes" : "Incomplete"}`,
      },
      {
        done:
          (summary.evidenceCollected ?? 0) >= (summary.targetEvidenceCount ?? 1) &&
          (summary.evidenceInspected ?? 0) >= (summary.targetEvidenceCount ?? 1),
        label: `Evidence Collected / Analyzed: ${summary.evidenceCollected ?? 0} / ${summary.evidenceInspected ?? 0} of ${summary.targetEvidenceCount ?? 0}`,
      },
    ];
    if (summary.drainageSummary) {
      failureChecklist.push({
        done: (summary.drainageTraced ?? 0) >= (summary.minDrainage ?? 0),
        label: `Drainage Tracking: ${summary.drainageTraced ?? 0} / ${summary.minDrainage ?? 0} required junctions`,
      });
    }
    if (summary.runoffSummary) {
      failureChecklist.push({
        done: (summary.trailsTraced ?? 0) >= (summary.minRunoffTrails ?? 0),
        label: `Rainfall Runoff Tracking: ${summary.trailsTraced ?? 0} / ${summary.minRunoffTrails ?? 0} required trail nodes`,
      });
    }
    if (summary.tidalSummary) {
      failureChecklist.push({
        done: (summary.trailsTraced ?? 0) >= (summary.minMarineTrails ?? 0),
        label: `Marine Spill Tracking: ${summary.trailsTraced ?? 0} / ${summary.minMarineTrails ?? 0} required trail nodes`,
      });
    }
    failureChecklist.push({
      done: false,
      label: `Elapsed Time: ${summary.formattedTime}${summary.formattedTimeLimit ? ` / ${summary.formattedTimeLimit}` : ""} • Score: ${summary.finalScore ?? 0}`,
    });
    this._renderChecklist(failureChecklist);

    if (this._unlockEl) {
      this._unlockEl.hidden = false;
      const nextCaseNum = String((summary.levelNumber ?? 1) + 1).padStart(2, "0");
      this._unlockEl.textContent =
        summary.levelNumber < 6
          ? `Retry the investigation to confirm the true source and unlock Case ${nextCaseNum}.`
          : "Retry the final investigation to close Case 06.";
    }

    if (this._nextBtn) {
      this._nextBtn.hidden = true;
    }
    if (this._retryBtn) {
      this._retryBtn.hidden = false;
      this._retryBtn.className = "pd-btn pd-btn--primary";
      this._retryBtn.textContent = "Retry Case";
    }
    if (this._closeBtn) {
      this._closeBtn.hidden = true;
    }

    this.setOpen(true);
  }

  _renderInvestigationReport(report) {
    if (!this._reportEl || !this._doc) return;
    if (!report) {
      this._reportEl.hidden = true;
      this._reportEl.innerHTML = "";
      return;
    }

    const doc = this._doc;
    this._reportEl.innerHTML = "";
    this._reportEl.hidden = false;

    const head = doc.createElement("div");
    head.className = "pd-report-head";
    const title = doc.createElement("h3");
    title.textContent = "Final Environmental Investigation Report";
    const badge = doc.createElement("span");
    badge.className = "pd-badge";
    badge.textContent = report.campaignSummary?.agencyGrade ?? "FINAL DOSSIER";
    head.append(title, badge);

    const exec = doc.createElement("p");
    exec.className = "pd-report-summary";
    exec.textContent = `${report.watershedScope}: ${report.executiveSummary}`;

    const campaignBar = doc.createElement("div");
    campaignBar.className = "pd-report-campaign";
    campaignBar.dataset.report = "campaign";
    const camp = report.campaignSummary ?? {};
    campaignBar.textContent =
      `Cases Solved: ${camp.completedCases ?? 0}/${camp.totalCases ?? 6} • Campaign Total Score: ${camp.totalCampaignScore ?? 0} • Total Evidence Secured: ${camp.totalEvidenceSecured ?? 0} • False Leads Cleared: ${report.falseLeadsCleared ?? 0}`;

    const grid = doc.createElement("div");
    grid.className = "pd-report-grid";

    const sourcesBox = this._createReportListBox(
      "Confirmed Interconnected Sources",
      (report.confirmedSources ?? []).map((s) => `${s.title} (${s.sector})`)
    );
    const findingsBox = this._createReportListBox(
      `Lab Evidence Synthesis (${report.evidenceSummary ?? ""})`,
      (report.keyFindings ?? []).map((f) => `[${f.evidenceBadge}] ${f.title}: ${f.labFindings}`)
    );
    const remediationBox = this._createReportListBox(
      "Watershed Remediation Actions",
      report.remediationActions ?? []
    );
    remediationBox.style.gridColumn = "1 / -1";

    grid.append(sourcesBox, findingsBox, remediationBox);
    this._reportEl.append(head, exec, campaignBar, grid);
  }

  _createReportListBox(heading, lines) {
    const doc = this._doc;
    const box = doc.createElement("div");
    box.className = "pd-report-box";
    const h4 = doc.createElement("h4");
    h4.textContent = heading;
    const ul = doc.createElement("ul");
    ul.className = "pd-report-list";
    for (const line of lines) {
      const li = doc.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    }
    box.append(h4, ul);
    return box;
  }

  _renderChecklist(items) {
    if (!this._checklistEl || !this._doc) return;
    this._checklistEl.innerHTML = "";
    for (const item of items) {
      const li = this._doc.createElement("li");
      li.className = item.done ? "pd-mission-check is-done" : "pd-mission-check is-missed";
      li.textContent = `${item.done ? "✓" : "✕"} ${item.label}`;
      this._checklistEl.appendChild(li);
    }
  }
}
