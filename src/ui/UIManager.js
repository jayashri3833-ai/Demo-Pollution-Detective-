import { EVENTS, GAME_CONFIG, SCREENS } from "../core/config.js";
import { CasePanelComponent } from "./CasePanelComponent.js";
import { EnvironmentalMapComponent } from "./EnvironmentalMapComponent.js";
import { HUDComponent } from "./HUDComponent.js";
import { LevelSelectComponent } from "./LevelSelectComponent.js";
import { MenuOverlayComponent } from "./MenuOverlayComponent.js";

/**
 * Coordinates DOM UI components strictly via EventBus events and intent callbacks.
 */
export class UIManager {
  constructor({
    doc,
    eventBus,
    onSelectLevel,
    onLaunchLevel,
    onToggleMute,
    onScanTrace,
    onToggleMap,
    onSetWaypoint,
    onClearWaypoint,
    onToggleReducedMotion,
    onResetProgress,
    onNavigateScreen,
    onExitGame,
  }) {
    this._doc = doc;
    this._eventBus = eventBus;
    this._unsubscribers = [];
    this._shell = doc.getElementById("app-shell");

    this.hud = new HUDComponent(doc.getElementById("game-hud"));
    this.levelSelect = new LevelSelectComponent(doc.getElementById("level-selector"));
    this.casePanel = new CasePanelComponent(doc.getElementById("case-panel"));
    this.menuOverlay = new MenuOverlayComponent(doc.getElementById("menu-overlay"));
    this.envMap = new EnvironmentalMapComponent(doc.getElementById("env-map-modal"));

    this.hud.bindMuteAction(onToggleMute);
    this.hud.bindScanAction(() => onScanTrace?.());
    this.hud.bindMapAction(() => onToggleMap?.());
    this.hud.bindLevelSelectAction(() => onNavigateScreen?.(SCREENS.LEVEL_SELECT));
    this.hud.bindMenuAction(() => onNavigateScreen?.(SCREENS.MAIN_MENU));
    this.levelSelect.bindSelectAction(onSelectLevel);

    this.envMap.bindActions({
      onClose: () => onToggleMap?.(false),
      onSetWaypoint,
      onClearWaypoint,
    });

    this.menuOverlay.bindActions({
      onPlayGame: () => onNavigateScreen?.(SCREENS.LEVEL_SELECT),
      onOpenLevelSelect: () => onNavigateScreen?.(SCREENS.LEVEL_SELECT),
      onOpenHowToPlay: () => onNavigateScreen?.(SCREENS.HOW_TO_PLAY),
      onOpenSettings: () => onNavigateScreen?.(SCREENS.SETTINGS),
      onOpenCredits: () => onNavigateScreen?.(SCREENS.CREDITS),
      onReturnToMenu: () => onNavigateScreen?.(SCREENS.MAIN_MENU),
      onExitGame: () => onExitGame?.(),
      onLaunchLevel: (levelId) => onLaunchLevel?.(levelId),
      onToggleMute,
      onToggleReducedMotion,
      onResetProgress,
    });
  }

  mount() {
    this._unsubscribers.push(
      this._eventBus.on(EVENTS.LEVEL_LOADED, (snapshot) => {
        this.hud.renderLevel(snapshot.currentLevel);
        this.hud.renderPollution(snapshot.pollution);
        this.hud.renderEvidence(snapshot.evidence);
        if (snapshot.trace) {
          this.hud.renderTrace(snapshot.trace);
        }
        if (snapshot.map) {
          this.hud.renderDiscovery(snapshot.map);
          this.envMap.render(snapshot.map);
        }
        this.levelSelect.render(snapshot.levels);
        this.menuOverlay.renderLevels(snapshot.levels);
        this.casePanel.render({
          level: snapshot.currentLevel,
          phase: GAME_CONFIG.phase,
          version: GAME_CONFIG.version,
        });
      }),
      this._eventBus.on(EVENTS.MAP_UPDATED, (mapSnapshot) => {
        this.hud.renderDiscovery(mapSnapshot);
        this.envMap.render(mapSnapshot);
      }),
      this._eventBus.on(EVENTS.WAYPOINT_UPDATED, (mapSnapshot) => {
        this.envMap.render(mapSnapshot);
      }),
      this._eventBus.on(EVENTS.MAP_TOGGLED, ({ open, map }) => {
        this.envMap.setOpen(open);
        this.hud.renderMapOpen(open);
        if (map) {
          this.envMap.render(map);
        }
      }),
      this._eventBus.on(EVENTS.LEVEL_LOCKED_ATTEMPT, (payload) => {
        this.menuOverlay.showLockedFeedback(payload);
      }),
      this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ currentScreen, levels }) => {
        if (this._shell) {
          this._shell.dataset.screen = currentScreen;
        }
        this.menuOverlay.showScreen(currentScreen);
        if (levels) {
          this.menuOverlay.renderLevels(levels);
          this.levelSelect.render(levels);
        }
      }),
      this._eventBus.on(EVENTS.POLLUTION_UPDATED, (pollution) => {
        this.hud.renderPollution(pollution);
      }),
      this._eventBus.on(EVENTS.POLLUTION_TRACE_UPDATED, (trace) => {
        this.hud.renderTrace(trace);
      }),
      this._eventBus.on(EVENTS.EVIDENCE_COLLECTED, (evidence) => {
        this.hud.renderEvidence(evidence);
      }),
      this._eventBus.on(EVENTS.AUDIO_MUTED_CHANGED, ({ muted }) => {
        this.hud.renderMuted(muted);
      }),
      this._eventBus.on(EVENTS.SETTINGS_UPDATED, (settings) => {
        this.hud.renderMuted(settings.muted);
        this.menuOverlay.renderSettings(settings);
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
