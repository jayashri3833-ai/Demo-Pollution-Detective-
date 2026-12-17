import { EVENTS, GAME_CONFIG } from "../core/config.js";
import { CasePanelComponent } from "./CasePanelComponent.js";
import { HUDComponent } from "./HUDComponent.js";
import { LevelSelectComponent } from "./LevelSelectComponent.js";

/**
 * Coordinates DOM UI components strictly via EventBus events and intent callbacks.
 */
export class UIManager {
  constructor({ doc, eventBus, onSelectLevel, onToggleMute }) {
    this._doc = doc;
    this._eventBus = eventBus;
    this._unsubscribers = [];

    this.hud = new HUDComponent(doc.getElementById("game-hud"));
    this.levelSelect = new LevelSelectComponent(doc.getElementById("level-selector"));
    this.casePanel = new CasePanelComponent(doc.getElementById("case-panel"));

    this.hud.bindMuteAction(onToggleMute);
    this.levelSelect.bindSelectAction(onSelectLevel);
  }

  mount() {
    this._unsubscribers.push(
      this._eventBus.on(EVENTS.LEVEL_LOADED, (snapshot) => {
        this.hud.renderLevel(snapshot.currentLevel);
        this.hud.renderPollution(snapshot.pollution);
        this.hud.renderEvidence(snapshot.evidence);
        this.levelSelect.render(snapshot.levels);
        this.casePanel.render({
          level: snapshot.currentLevel,
          phase: GAME_CONFIG.phase,
          version: GAME_CONFIG.version,
        });
      }),
      this._eventBus.on(EVENTS.POLLUTION_UPDATED, (pollution) => {
        this.hud.renderPollution(pollution);
      }),
      this._eventBus.on(EVENTS.EVIDENCE_COLLECTED, (evidence) => {
        this.hud.renderEvidence(evidence);
      }),
      this._eventBus.on(EVENTS.AUDIO_MUTED_CHANGED, ({ muted }) => {
        this.hud.renderMuted(muted);
      })
    );
  }

  unmount() {
    for (const unsubscribe of this._unsubscribers) {
      unsubscribe();
    }
    this._unsubscribers = [];
  }
}
