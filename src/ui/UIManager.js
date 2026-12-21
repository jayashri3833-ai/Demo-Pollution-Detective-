import { EVENTS, GAME_CONFIG, SCREENS } from "../core/config.js";
import { CasePanelComponent } from "./CasePanelComponent.js";
import { EnvironmentalMapComponent } from "./EnvironmentalMapComponent.js";
import { EvidenceNotebookComponent } from "./EvidenceNotebookComponent.js";
import { HUDComponent } from "./HUDComponent.js";
import { LevelSelectComponent } from "./LevelSelectComponent.js";
import { MenuOverlayComponent } from "./MenuOverlayComponent.js";
import { MissionCompleteComponent } from "./MissionCompleteComponent.js";
import { PauseMenuComponent } from "./PauseMenuComponent.js";
import { TutorialComponent } from "./TutorialComponent.js";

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
    onChangeVolume,
    onTestAudio,
    onPlayUiSfx,
    onScanTrace,
    onInspectEvidence,
    onToggleNotebook,
    onToggleMap,
    onTogglePause,
    onPauseResume,
    onPauseRestart,
    onSetWaypoint,
    onClearWaypoint,
    onRetryLevel,
    onCloseOutcome,
    onDismissTutorial,
    onReopenTutorial,
    onToggleReducedMotion,
    onResetProgress,
    onNavigateScreen,
    onExitGame,
  }) {
    this._doc = doc;
    this._eventBus = eventBus;
    this._unsubscribers = [];
    this._shell = doc.getElementById("app-shell");

    this.hud = new HUDComponent(doc.getElementById("game-hud"), doc);
    this.levelSelect = new LevelSelectComponent(doc.getElementById("level-selector"));
    this.casePanel = new CasePanelComponent(doc.getElementById("case-panel"));
    this.menuOverlay = new MenuOverlayComponent(doc.getElementById("menu-overlay"));
    this.envMap = new EnvironmentalMapComponent(doc.getElementById("env-map-modal"));
    this.notebook = new EvidenceNotebookComponent(doc.getElementById("evidence-notebook-modal"));
    this.missionComplete = new MissionCompleteComponent(doc.getElementById("mission-complete-modal"), doc);
    this.pauseModal = new PauseMenuComponent(doc.getElementById("pause-modal"));
    this.tutorial = new TutorialComponent(doc.getElementById("tutorial-guide"), doc);

    this.tutorial.bindDismiss(() => onDismissTutorial?.());
    this.hud.bindTutorialAction(() => onReopenTutorial?.());

    this.missionComplete.bindActions({
      onNextLevel: (levelId) => {
        this.missionComplete.setOpen(false);
        onLaunchLevel?.(levelId);
      },
      onRetryLevel: (levelId) => {
        this.missionComplete.setOpen(false);
        (onRetryLevel ?? onLaunchLevel)?.(levelId);
      },
      onLevelSelect: () => {
        this.missionComplete.setOpen(false);
        onNavigateScreen?.(SCREENS.LEVEL_SELECT);
      },
      onMainMenu: () => {
        this.missionComplete.setOpen(false);
        onNavigateScreen?.(SCREENS.MAIN_MENU);
      },
      onClose: () => {
        onCloseOutcome?.();
      },
    });

    this.pauseModal.bindActions({
      onResume: () => onPauseResume?.(),
      onRestart: () => onPauseRestart?.(),
      onLevelSelect: () => {
        this.pauseModal.setOpen(false);
        onNavigateScreen?.(SCREENS.LEVEL_SELECT);
      },
      onMainMenu: () => {
        this.pauseModal.setOpen(false);
        onNavigateScreen?.(SCREENS.MAIN_MENU);
      },
    });

    this.hud.bindMuteAction(onToggleMute);
    this.hud.bindScanAction(() => onScanTrace?.());
    this.hud.bindNotebookAction(() => onToggleNotebook?.());
    this.hud.bindMapAction(() => onToggleMap?.());
    this.hud.bindPauseAction(() => onTogglePause?.());
    this.hud.bindLevelSelectAction(() => onNavigateScreen?.(SCREENS.LEVEL_SELECT));
    this.hud.bindMenuAction(() => onNavigateScreen?.(SCREENS.MAIN_MENU));
    this.levelSelect.bindSelectAction(onSelectLevel);

    this.notebook.bindClose(() => onToggleNotebook?.(false));
    this.notebook.bindInspect((itemId) => onInspectEvidence?.(itemId));

    this.envMap.bindActions({
      onClose: () => onToggleMap?.(false),
      onSetWaypoint,
      onClearWaypoint,
    });

    this._onPlayUiSfx = onPlayUiSfx;
    this._shellListeners = [];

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
      onChangeVolume,
      onTestAudio,
      onToggleReducedMotion,
      onResetProgress,
    });
  }

  mount() {
    this._latestEvidence = null;
    this._latestInvestigation = null;

    if (this._shell && this._onPlayUiSfx) {
      const btnSelector = "button, .pd-btn, .pd-level-tile, .pd-case-card, .pd-clue-entry";
      const onClick = (event) => {
        if (event.target?.closest?.(btnSelector)) {
          this._onPlayUiSfx("ui-click");
        }
      };
      const onPointerOver = (event) => {
        const hit = event.target?.closest?.(btnSelector);
        if (hit && (!event.relatedTarget || !hit.contains(event.relatedTarget))) {
          this._onPlayUiSfx("ui-hover");
        }
      };
      this._shell.addEventListener("click", onClick);
      this._shell.addEventListener("pointerover", onPointerOver);
      this._shellListeners.push(
        () => this._shell.removeEventListener("click", onClick),
        () => this._shell.removeEventListener("pointerover", onPointerOver)
      );
    }

    this._unsubscribers.push(
      this._eventBus.on(EVENTS.LEVEL_LOADED, (snapshot) => {
        this.missionComplete.setOpen(false);
        this._latestEvidence = snapshot.evidence;
        this._latestInvestigation = snapshot.investigation;
        this.hud.renderLevel(snapshot.currentLevel);
        this.hud.renderPollution(snapshot.pollution);
        this.hud.renderWeather(snapshot.weather ?? null);
        this.hud.renderTide(snapshot.tide ?? null);
        this.hud.renderEvidence(snapshot.evidence);
        if (snapshot.trace) {
          this.hud.renderTrace(snapshot.trace);
        }
        if (snapshot.investigation) {
          this.hud.renderInvestigation(snapshot.investigation);
        }
        if (snapshot.hud) {
          this.hud.renderGameplayStats(snapshot.hud);
        }
        if (snapshot.tutorial) {
          this.tutorial.render(snapshot.tutorial);
          this.hud.renderTutorialButton(snapshot.tutorial);
        }
        this.notebook.render({
          evidence: this._latestEvidence,
          investigation: this._latestInvestigation,
        });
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
      this._eventBus.on(EVENTS.INVESTIGATION_MESSAGE, (investigation) => {
        this._latestInvestigation = investigation;
        this.hud.renderInvestigation(investigation);
        this.notebook.render({
          evidence: this._latestEvidence,
          investigation: this._latestInvestigation,
        });
      }),
      this._eventBus.on(EVENTS.HUD_UPDATED, (stats) => {
        this.hud.renderGameplayStats(stats);
      }),
      this._eventBus.on(EVENTS.TUTORIAL_UPDATED, (tutorialSnapshot) => {
        this.tutorial.render(tutorialSnapshot);
        this.hud.renderTutorialButton(tutorialSnapshot);
      }),
      this._eventBus.on(EVENTS.MISSION_COMPLETED, (summary) => {
        this.notebook.setOpen(false);
        this.envMap.setOpen(false);
        this.missionComplete.renderCompletion(summary);
      }),
      this._eventBus.on(EVENTS.MISSION_FAILED, (summary) => {
        this.notebook.setOpen(false);
        this.envMap.setOpen(false);
        this.missionComplete.renderFailure(summary);
      }),
      this._eventBus.on(EVENTS.NOTEBOOK_TOGGLED, ({ open }) => {
        this.notebook.setOpen(open);
        this.hud.renderNotebookOpen(open);
        this.notebook.render({
          evidence: this._latestEvidence,
          investigation: this._latestInvestigation,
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
      this._eventBus.on(EVENTS.PAUSE_TOGGLED, (payload) => {
        const open = Boolean(payload?.open);
        this.pauseModal.setOpen(open, payload ?? {});
        this.hud.renderPaused(open);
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
      this._eventBus.on(EVENTS.WEATHER_UPDATED, (weather) => {
        this.hud.renderWeather(weather);
      }),
      this._eventBus.on(EVENTS.TIDE_UPDATED, (tide) => {
        this.hud.renderTide(tide);
      }),
      this._eventBus.on(EVENTS.POLLUTION_TRACE_UPDATED, (trace) => {
        this.hud.renderTrace(trace);
      }),
      this._eventBus.on(EVENTS.EVIDENCE_COLLECTED, (evidence) => {
        this._latestEvidence = evidence;
        this.hud.renderEvidence(evidence);
        this.notebook.render({
          evidence: this._latestEvidence,
          investigation: this._latestInvestigation,
        });
      }),
      this._eventBus.on(EVENTS.EVIDENCE_INSPECTED, ({ inventory }) => {
        this._latestEvidence = inventory;
        this.hud.renderEvidence(inventory);
        this.notebook.render({
          evidence: this._latestEvidence,
          investigation: this._latestInvestigation,
        });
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
    for (const cleanup of this._shellListeners) {
      cleanup();
    }
    this._shellListeners = [];
    for (const unsubscribe of this._unsubscribers) {
      unsubscribe();
    }
    this._unsubscribers = [];
  }
}
