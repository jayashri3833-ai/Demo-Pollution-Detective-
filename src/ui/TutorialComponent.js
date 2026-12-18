/**
 * Pure presentation component rendering the interactive Level 1 Tutorial card.
 */
export class TutorialComponent {
  constructor(rootElement, doc = typeof document !== "undefined" ? document : null) {
    this._root = rootElement;
    this._doc = doc ?? rootElement?.ownerDocument ?? null;
    this._progressEl = rootElement?.querySelector("[data-tutorial='progress']") ?? null;
    this._stepsEl = rootElement?.querySelector("[data-tutorial='steps']") ?? null;
    this._titleEl = rootElement?.querySelector("[data-tutorial='title']") ?? null;
    this._promptEl = rootElement?.querySelector("[data-tutorial='prompt']") ?? null;
    this._hintEl = rootElement?.querySelector("[data-tutorial='hint']") ?? null;
    this._dismissBtn = rootElement?.querySelector("[data-tutorial-action='dismiss']") ?? null;

    this._onDismiss = null;
    this._dismissBtn?.addEventListener("click", () => {
      this._onDismiss?.();
    });
  }

  bindDismiss(handler) {
    this._onDismiss = handler;
  }

  render(snapshot) {
    if (!this._root) return;
    if (!snapshot || !snapshot.visible) {
      this._root.hidden = true;
      this._root.setAttribute("aria-hidden", "true");
      return;
    }

    this._root.hidden = false;
    this._root.setAttribute("aria-hidden", "false");
    this._root.classList.toggle("is-complete", Boolean(snapshot.completed));

    if (this._progressEl) {
      this._progressEl.textContent = `${snapshot.completedCount} / ${snapshot.totalSteps}`;
    }

    if (this._stepsEl && this._doc) {
      this._stepsEl.innerHTML = "";
      for (const step of snapshot.steps) {
        const chip = this._doc.createElement("span");
        chip.className = "pd-tutorial-step";
        if (step.done) chip.classList.add("is-done");
        else if (step.current) chip.classList.add("is-current");
        chip.dataset.tutorialStep = step.id;
        chip.textContent = `${step.done ? "✓" : step.number} ${step.shortLabel}`;
        this._stepsEl.appendChild(chip);
      }
    }

    if (snapshot.completed) {
      if (this._titleEl) {
        this._titleEl.textContent = "Field Training Complete!";
      }
      if (this._promptEl) {
        this._promptEl.textContent =
          "You mastered movement, tactical mapping, trail scanning, object inspection, and sample analysis. Cross the bridge to solve Case 01!";
      }
      if (this._hintEl) {
        this._hintEl.textContent = "TRAINING READY • ALL 5 SKILLS";
      }
      if (this._dismissBtn) {
        this._dismissBtn.textContent = "Done";
      }
      return;
    }

    const active = snapshot.activeStep;
    if (active) {
      if (this._titleEl) {
        this._titleEl.textContent = `Step ${active.number}: ${active.title}`;
      }
      if (this._promptEl) {
        this._promptEl.textContent = active.prompt;
      }
      if (this._hintEl) {
        this._hintEl.textContent = active.hint;
      }
    }
    if (this._dismissBtn) {
      this._dismissBtn.textContent = "Skip";
    }
  }
}
