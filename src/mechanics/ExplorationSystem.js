import { EVENTS } from "../core/config.js";
import { clamp, distance } from "../utils/math.js";

/**
 * Tracks discovered map sectors, investigation point discovery,
 * pollution indicator telemetry, and player waypoints for a level.
 */
export class ExplorationSystem {
  constructor(eventBus = null) {
    this._eventBus = eventBus;
    this.worldWidth = 2560;
    this.worldHeight = 960;
    this.cellSize = 160;
    this.cols = 16;
    this.rows = 6;
    this.discoveryRadius = 260;

    this._discoveredCells = [];
    this._discoveredCount = 0;
    this._investigationPoints = [];
    this._pollutionZones = [];
    this._obstacles = [];
    this._waypoint = null;
    this._lastPlayerPos = { x: 0, y: 0, width: 44, height: 64, facing: "right" };
    this._lastCamera = null;
    this._levelMeta = null;
  }

  configureForLevel({
    worldWidth = 2560,
    worldHeight = 960,
    investigationPoints = [],
    pollutionZones = [],
    obstacles = [],
    spawn = { x: 140, y: 470 },
    level = null,
    camera = null,
  }) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.cols = Math.max(1, Math.ceil(worldWidth / this.cellSize));
    this.rows = Math.max(1, Math.ceil(worldHeight / this.cellSize));

    this._discoveredCells = new Array(this.cols * this.rows).fill(false);
    this._discoveredCount = 0;
    this._investigationPoints = investigationPoints.map((pt) => ({
      ...pt,
      discovered: false,
      inspected: false,
    }));
    this._pollutionZones = pollutionZones.map((zone) => ({
      ...zone,
      discovered: false,
    }));
    this._obstacles = obstacles;
    this._waypoint = null;
    this._levelMeta = level;
    this._lastCamera = camera;

    this.revealAround(spawn.x + 22, spawn.y + 32, {
      forceEmit: true,
      player: { x: spawn.x, y: spawn.y, width: 44, height: 64, facing: "right" },
      camera,
    });
  }

  revealAround(worldX, worldY, { forceEmit = false, player = null, camera = null } = {}) {
    if (player) this._lastPlayerPos = { ...player };
    if (camera) this._lastCamera = { ...camera };
    let changed = false;

    for (let row = 0; row < this.rows; row += 1) {
      for (let col = 0; col < this.cols; col += 1) {
        const idx = row * this.cols + col;
        if (this._discoveredCells[idx]) continue;

        const cellCenterX = col * this.cellSize + this.cellSize / 2;
        const cellCenterY = row * this.cellSize + this.cellSize / 2;
        if (distance(worldX, worldY, cellCenterX, cellCenterY) <= this.discoveryRadius + 60) {
          this._discoveredCells[idx] = true;
          this._discoveredCount += 1;
          changed = true;
        }
      }
    }

    for (const point of this._investigationPoints) {
      if (!point.discovered && distance(worldX, worldY, point.x, point.y) <= this.discoveryRadius) {
        point.discovered = true;
        changed = true;
      }
    }

    for (const zone of this._pollutionZones) {
      if (
        !zone.discovered &&
        distance(worldX, worldY, zone.x, zone.y) <= this.discoveryRadius + (zone.radius ?? 80) * 0.5
      ) {
        zone.discovered = true;
        changed = true;
      }
    }

    if (changed || forceEmit) {
      this._emitUpdate();
    }
    return changed;
  }

  markPointInspected(pointId) {
    const point = this._investigationPoints.find((pt) => pt.id === pointId);
    if (!point || point.inspected) return false;
    point.discovered = true;
    point.inspected = true;
    this._emitUpdate();
    return true;
  }

  isPointInDiscoveredArea(x, y) {
    const col = clamp(Math.floor(x / this.cellSize), 0, this.cols - 1);
    const row = clamp(Math.floor(y / this.cellSize), 0, this.rows - 1);
    return Boolean(this._discoveredCells[row * this.cols + col]);
  }

  setWaypoint(x, y, label = "Custom Field Waypoint") {
    this._waypoint = {
      x: clamp(x, 24, this.worldWidth - 24),
      y: clamp(y, 416, this.worldHeight - 16),
      label,
    };
    this._eventBus?.emit(EVENTS.WAYPOINT_UPDATED, this.getSnapshot());
    return this._waypoint;
  }

  clearWaypoint() {
    this._waypoint = null;
    this._eventBus?.emit(EVENTS.WAYPOINT_UPDATED, this.getSnapshot());
  }

  getWaypoint() {
    return this._waypoint ? { ...this._waypoint } : null;
  }

  getDiscoveryPercent() {
    const total = Math.max(1, this._discoveredCells.length);
    return Math.round((this._discoveredCount / total) * 100);
  }

  getSnapshot({
    player = null,
    camera = null,
    level = null,
    trails = null,
    sources = null,
    drainageNetwork = null,
    weather = null,
    tide = null,
  } = {}) {
    const totalCells = this._discoveredCells.length;
    if (trails) this._lastTrails = trails;
    if (sources) this._lastSources = sources;
    if (drainageNetwork !== null) this._lastDrainage = drainageNetwork;
    if (weather !== null) this._lastWeather = weather;
    if (tide !== null) this._lastTide = tide;
    return {
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      cellSize: this.cellSize,
      cols: this.cols,
      rows: this.rows,
      discoveredCells: [...this._discoveredCells],
      discoveredCount: this._discoveredCount,
      totalCells,
      discoveryPercent: this.getDiscoveryPercent(),
      investigationPoints: this._investigationPoints.map((pt) => ({ ...pt })),
      pollutionZones: this._pollutionZones.map((zone) => ({ ...zone })),
      trails: (trails ?? this._lastTrails ?? []).map((t) => ({
        ...t,
        nodes: t.nodes.map((n) => ({ ...n })),
      })),
      sources: (sources ?? this._lastSources ?? []).map((s) => ({ ...s })),
      obstacles: this._obstacles.map((obs) => ({
        id: obs.id,
        type: obs.type,
        label: obs.label,
        x: obs.x,
        y: obs.y,
        width: obs.width,
        height: obs.height,
        discovered: this.isPointInDiscoveredArea(obs.x + obs.width / 2, obs.y + obs.height / 2),
      })),
      waypoint: this.getWaypoint(),
      player: player
        ? { x: player.x, y: player.y, width: player.width, height: player.height, facing: player.facing }
        : { ...this._lastPlayerPos },
      camera: camera ? { ...camera } : this._lastCamera ? { ...this._lastCamera } : null,
      levelTitle: (level ?? this._levelMeta)?.title ?? "",
      levelNumber: (level ?? this._levelMeta)?.number ?? 1,
      accentColor: (level ?? this._levelMeta)?.palette?.accent ?? "#61a5c2",
      naturePark: (level ?? this._levelMeta)?.naturePark ?? null,
      industrialZone: (level ?? this._levelMeta)?.industrialZone ?? null,
      urbanZone: (level ?? this._levelMeta)?.urbanZone ?? null,
      agriculturalZone: (level ?? this._levelMeta)?.agriculturalZone ?? null,
      coastalZone: (level ?? this._levelMeta)?.coastalZone ?? null,
      ecosystemZone: (level ?? this._levelMeta)?.ecosystemZone ?? null,
      drainageNetwork: drainageNetwork ?? this._lastDrainage ?? null,
      weather: weather ?? this._lastWeather ?? null,
      tide: tide ?? this._lastTide ?? null,
    };
  }

  _emitUpdate() {
    this._eventBus?.emit(EVENTS.MAP_UPDATED, this.getSnapshot());
  }
}
