/**
 * Manages named scenes and smooth transitions between game screens/states.
 */
export class SceneManager {
  constructor({ onTransition = null } = {}) {
    this._scenes = new Map();
    this._activeScene = null;
    this._activeName = null;
    this._onTransition = onTransition;
  }

  setTransitionHandler(handler) {
    this._onTransition = handler;
  }

  register(name, scene) {
    this._scenes.set(name, scene);
  }

  transitionTo(name, payload) {
    const nextScene = this._scenes.get(name);
    if (!nextScene) {
      throw new Error(`Scene "${name}" is not registered.`);
    }
    const previousName = this._activeName;
    if (this._activeScene && typeof this._activeScene.exit === "function") {
      this._activeScene.exit();
    }
    this._activeName = name;
    this._activeScene = nextScene;
    if (typeof this._activeScene.enter === "function") {
      this._activeScene.enter(payload);
    }
    if (previousName !== null && previousName !== name) {
      this._onTransition?.({ from: previousName, to: name });
    }
  }

  getActiveScene() {
    return this._activeScene;
  }

  getActiveSceneName() {
    return this._activeName;
  }

  update(dt) {
    if (this._activeScene && typeof this._activeScene.update === "function") {
      this._activeScene.update(dt);
    }
  }

  render(ctx) {
    if (this._activeScene && typeof this._activeScene.render === "function") {
      this._activeScene.render(ctx);
    }
  }
}
