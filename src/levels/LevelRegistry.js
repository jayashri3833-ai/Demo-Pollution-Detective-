import { LEVELS_DATA } from "../data/levelsData.js";
import { validateLevelDefinition } from "../utils/validation.js";

/**
 * Validated lookup registry for all six levels.
 */
export class LevelRegistry {
  constructor(definitions = LEVELS_DATA) {
    this._levels = definitions.map((def) => Object.freeze(validateLevelDefinition({ ...def })));
    this._byId = new Map(this._levels.map((level) => [level.id, level]));
  }

  getAll() {
    return this._levels;
  }

  getCount() {
    return this._levels.length;
  }

  getById(id) {
    return this._byId.get(id) ?? null;
  }

  getByNumber(number) {
    return this._levels.find((level) => level.number === number) ?? null;
  }

  getNextLevelId(currentId) {
    const current = this.getById(currentId);
    if (!current) return null;
    const next = this.getByNumber(current.number + 1);
    return next ? next.id : null;
  }
}
