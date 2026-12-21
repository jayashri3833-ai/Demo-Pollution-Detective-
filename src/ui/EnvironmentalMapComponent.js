import { BRAND_THEME } from "../core/theme.js";

/**
 * Pure presentation & interaction component for the Environmental Map overlay.
 * Displays player position, investigation points, discovered sectors,
 * pollution indicators, and supports clicking markers/terrain to set waypoints.
 */
export class EnvironmentalMapComponent {
  constructor(rootElement) {
    this._root = rootElement;
    this._canvas = rootElement?.querySelector("#env-map-canvas") ?? null;
    this._ctx = this._canvas ? this._canvas.getContext("2d") : null;
    this._titleEl = rootElement?.querySelector("[data-map='title']") ?? null;
    this._discoveryEl = rootElement?.querySelector("[data-map='discovery']") ?? null;
    this._listEl = rootElement?.querySelector("[data-map='points-list']") ?? null;
    this._detailEl = rootElement?.querySelector("[data-map='detail']") ?? null;
    this._closeBtn = rootElement?.querySelector("[data-map-action='close']") ?? null;
    this._clearWpBtn = rootElement?.querySelector("[data-map-action='clear-waypoint']") ?? null;

    this._filterButtons = rootElement
      ? Array.from(rootElement.querySelectorAll("[data-map-filter]"))
      : [];

    this._filters = {
      points: true,
      pollution: true,
      fog: true,
    };

    this._isOpen = false;
    this._snapshot = null;
    this._selectedId = null;
    this._handlers = {};

    this._bindEvents();
  }

  bindActions(handlers) {
    this._handlers = handlers ?? {};
  }

  isOpen() {
    return this._isOpen;
  }

  setOpen(open) {
    this._isOpen = Boolean(open);
    if (!this._root) return;
    this._root.hidden = !this._isOpen;
    this._root.classList.toggle("is-open", this._isOpen);
    this._root.setAttribute("aria-hidden", String(!this._isOpen));
    if (this._isOpen && this._snapshot) {
      this.render(this._snapshot);
    }
  }

  render(snapshot) {
    if (!snapshot) return;
    this._snapshot = snapshot;

    if (this._titleEl) {
      this._titleEl.textContent = `Case ${String(snapshot.levelNumber).padStart(2, "0")}: ${snapshot.levelTitle} — Tactical Map`;
    }
    if (this._discoveryEl) {
      this._discoveryEl.textContent = `Explored: ${snapshot.discoveryPercent}% (${snapshot.discoveredCount}/${snapshot.totalCells} sectors)`;
    }
    if (this._clearWpBtn) {
      this._clearWpBtn.disabled = !snapshot.waypoint;
    }

    if (!this._isOpen) return;

    this._renderMapCanvas(snapshot);
    this._renderSideList(snapshot);
    this._renderSelectedDetail(snapshot);
  }

  _bindEvents() {
    this._closeBtn?.addEventListener("click", () => {
      this._handlers.onClose?.();
    });

    this._clearWpBtn?.addEventListener("click", () => {
      this._handlers.onClearWaypoint?.();
    });

    for (const btn of this._filterButtons) {
      btn.addEventListener("click", () => {
        const key = btn.dataset.mapFilter;
        if (!(key in this._filters)) return;
        this._filters[key] = !this._filters[key];
        btn.setAttribute("aria-pressed", String(this._filters[key]));
        btn.classList.toggle("is-active", this._filters[key]);
        if (this._snapshot) {
          this.render(this._snapshot);
        }
      });
    }

    this._canvas?.addEventListener("click", (event) => {
      if (!this._snapshot || !this._canvas) return;
      const rect = this._canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const scaleX = this._snapshot.worldWidth / rect.width;
      const scaleY = this._snapshot.worldHeight / rect.height;
      const worldX = (event.clientX - rect.left) * scaleX;
      const worldY = (event.clientY - rect.top) * scaleY;

      const hit = this._findNearestInteractiveFeature(worldX, worldY, this._snapshot);
      if (hit) {
        this._selectedId = hit.id;
        this.render(this._snapshot);
      } else {
        this._handlers.onSetWaypoint?.(worldX, worldY, "Custom Map Waypoint");
      }
    });
  }

  _findNearestInteractiveFeature(worldX, worldY, snapshot) {
    const threshold = 95;
    let best = null;
    let bestDist = threshold;

    const candidates = [
      ...(this._filters.points ? snapshot.investigationPoints : []),
      ...(this._filters.pollution ? snapshot.pollutionZones : []),
    ];

    for (const item of candidates) {
      const dist = Math.hypot(item.x - worldX, item.y - worldY);
      if (dist <= bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  _renderMapCanvas(snapshot) {
    if (!this._ctx || !this._canvas) return;
    const ctx = this._ctx;
    const width = this._canvas.width;
    const height = this._canvas.height;
    const sx = width / snapshot.worldWidth;
    const sy = height / snapshot.worldHeight;
    const horizonY = Math.round(720 * 0.6 * sy);

    ctx.clearRect(0, 0, width, height);

    // Base map terrain
    ctx.fillStyle = "#0a1d17";
    ctx.fillRect(0, 0, width, horizonY);
    ctx.fillStyle = "#122e24";
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // River / survey channel strip
    ctx.fillStyle = "rgba(44, 125, 160, 0.35)";
    ctx.fillRect(0, horizonY + 18 * sy, width, 44 * sy);

    if (snapshot.agriculturalZone) {
      ctx.save();
      for (const plot of snapshot.agriculturalZone.cropPlots ?? []) {
        ctx.fillStyle = plot.crop === "wheat" ? "rgba(180, 152, 68, 0.34)" : "rgba(62, 134, 74, 0.36)";
        ctx.strokeStyle = "rgba(116, 198, 157, 0.32)";
        ctx.lineWidth = 1;
        ctx.fillRect(plot.x * sx, plot.y * sy, plot.w * sx, plot.h * sy);
        ctx.strokeRect(plot.x * sx, plot.y * sy, plot.w * sx, plot.h * sy);
      }
      for (const ch of snapshot.agriculturalZone.irrigationChannels ?? []) {
        if (!ch.points?.length) continue;
        const surge = snapshot.weather?.enabled ? (snapshot.weather.rainIntensity ?? 0) * 1.4 : 0;
        ctx.strokeStyle = ch.contaminated !== false ? "rgba(128, 208, 96, 0.78)" : "rgba(86, 194, 214, 0.68)";
        ctx.lineWidth = 2.2 + surge;
        ctx.beginPath();
        ch.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x * sx, pt.y * sy);
          else ctx.lineTo(pt.x * sx, pt.y * sy);
        });
        ctx.stroke();
      }
      for (const rz of snapshot.weather?.activeRunoffZones ?? []) {
        ctx.fillStyle =
          rz.runoffKind === "pesticide"
            ? "rgba(232, 148, 64, 0.28)"
            : "rgba(142, 224, 92, 0.26)";
        ctx.beginPath();
        ctx.arc(rz.x * sx, rz.y * sy, Math.max(5, rz.radius * sx), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (snapshot.coastalZone) {
      ctx.save();
      const cz = snapshot.coastalZone;
      const tideShiftY = snapshot.tide?.enabled ? snapshot.tide.shorelineShiftY ?? 0 : 0;
      const oceanY = ((cz.oceanY ?? 815) + tideShiftY) * sy;
      const beachTopY = (cz.beachTopY ?? 675) * sy;
      ctx.fillStyle = "rgba(162, 134, 88, 0.42)";
      ctx.fillRect(0, beachTopY, width, Math.max(4, oceanY - beachTopY));
      ctx.fillStyle = "rgba(24, 108, 128, 0.65)";
      ctx.fillRect(0, oceanY, width, Math.max(6, height - oceanY));
      for (const marsh of cz.wetlands ?? []) {
        ctx.fillStyle = "rgba(42, 128, 108, 0.45)";
        ctx.strokeStyle = "rgba(114, 214, 207, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(marsh.x * sx, marsh.y * sy, Math.max(6, marsh.rx * sx), Math.max(4, marsh.ry * sy), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (snapshot.tide?.activeSpills?.length) {
      ctx.save();
      for (const spill of snapshot.tide.activeSpills) {
        ctx.fillStyle = "rgba(182, 96, 198, 0.32)";
        ctx.strokeStyle = "rgba(232, 148, 92, 0.65)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(spill.x * sx, spill.y * sy, Math.max(5, spill.radius * sx), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (snapshot.ecosystemZone) {
      ctx.save();
      const ez = snapshot.ecosystemZone;
      for (const band of ez.biomeBands ?? []) {
        ctx.fillStyle = band.mapTint ?? "rgba(42, 118, 92, 0.34)";
        ctx.fillRect(band.x * sx, horizonY, band.w * sx, height - horizonY);
      }
      for (const plot of ez.cropPlots ?? []) {
        ctx.fillStyle = "rgba(154, 148, 62, 0.4)";
        ctx.fillRect(plot.x * sx, plot.y * sy, plot.w * sx, plot.h * sy);
      }
      const cd = ez.coastalDelta;
      if (cd) {
        ctx.fillStyle = "rgba(24, 108, 128, 0.62)";
        ctx.fillRect(
          (cd.startX ?? 2900) * sx,
          (cd.oceanY ?? 895) * sy,
          (snapshot.worldWidth - (cd.startX ?? 2900)) * sx,
          height - (cd.oceanY ?? 895) * sy
        );
      }
      for (const ww of ez.waterways ?? []) {
        if (!ww.points?.length) continue;
        ctx.strokeStyle = ww.polluted ? "rgba(46, 152, 148, 0.72)" : "rgba(56, 166, 201, 0.7)";
        ctx.lineWidth = Math.max(5, (ww.width ?? 80) * sx * 0.75);
        ctx.lineCap = "round";
        ctx.beginPath();
        ww.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x * sx, pt.y * sy);
          else ctx.lineTo(pt.x * sx, pt.y * sy);
        });
        ctx.stroke();
      }
      for (const b of ez.bridges ?? []) {
        ctx.fillStyle = b.variant === "steel" ? "#5b6a6e" : "#b07d4f";
        ctx.strokeStyle = b.variant === "steel" ? "#d99b38" : "#f2c15a";
        ctx.lineWidth = 1.2;
        ctx.fillRect(b.x * sx, b.y * sy, Math.max(8, b.width * sx), Math.max(5, b.height * sy));
        ctx.strokeRect(b.x * sx, b.y * sy, Math.max(8, b.width * sx), Math.max(5, b.height * sy));
      }
      ctx.restore();
    }

    const channelData =
      snapshot.naturePark ??
      snapshot.industrialZone ??
      snapshot.urbanZone ??
      snapshot.agriculturalZone ??
      snapshot.coastalZone;
    const isIndustrialMap = Boolean(snapshot.industrialZone);
    const isUrbanMap = Boolean(snapshot.urbanZone);
    const isFarmMap = Boolean(snapshot.agriculturalZone);
    const isCoastalMap = Boolean(snapshot.coastalZone);
    if (channelData?.riverPoints?.length) {
      ctx.save();
      ctx.strokeStyle = isIndustrialMap
        ? "rgba(124, 148, 72, 0.65)"
        : isUrbanMap
          ? "rgba(43, 140, 145, 0.65)"
          : isFarmMap
            ? "rgba(56, 158, 132, 0.68)"
            : isCoastalMap
              ? "rgba(38, 138, 152, 0.72)"
              : "rgba(56, 166, 201, 0.65)";
      ctx.lineWidth = Math.max(8, 86 * sx);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      channelData.riverPoints.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * sx, pt.y * sy);
        else ctx.lineTo(pt.x * sx, pt.y * sy);
      });
      ctx.stroke();

      const b = channelData.bridge;
      if (b) {
        ctx.fillStyle = isIndustrialMap ? "#5b6a6e" : isUrbanMap ? "#3f535e" : "#b07d4f";
        ctx.strokeStyle = isIndustrialMap ? "#d99b38" : isUrbanMap ? "#52b788" : "#f2c15a";
        ctx.lineWidth = 1.2;
        ctx.fillRect(b.x * sx, b.y * sy, Math.max(10, b.width * sx), Math.max(6, b.height * sy));
        ctx.strokeRect(b.x * sx, b.y * sy, Math.max(10, b.width * sx), Math.max(6, b.height * sy));
      }
      ctx.restore();
    }

    if (snapshot.drainageNetwork?.enabled) {
      ctx.save();
      const byId = new Map(snapshot.drainageNetwork.junctions.map((j) => [j.id, j]));
      for (const seg of snapshot.drainageNetwork.segments) {
        const from = byId.get(seg.from);
        const to = byId.get(seg.to);
        if (!from || !to) continue;
        ctx.strokeStyle =
          seg.contamination === "high"
            ? "#e85d4a"
            : seg.contamination === "elevated"
              ? "#d99b38"
              : seg.contamination === "moderate"
                ? "#c9c24f"
                : "#52b788";
        ctx.globalAlpha = seg.traced ? 0.95 : 0.65;
        ctx.lineWidth = seg.traced ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.moveTo(from.x * sx, from.y * sy);
        ctx.lineTo(to.x * sx, to.y * sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const j of snapshot.drainageNetwork.junctions) {
        ctx.fillStyle = j.traced ? "#edf4ee" : "#223b3b";
        ctx.strokeStyle = j.contamination === "clean" ? "#52b788" : "#d99b38";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(j.x * sx, j.y * sy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Discovered vs undiscovered sector grid
    const cellW = snapshot.cellSize * sx;
    const cellH = snapshot.cellSize * sy;
    for (let row = 0; row < snapshot.rows; row += 1) {
      for (let col = 0; col < snapshot.cols; col += 1) {
        const discovered = snapshot.discoveredCells[row * snapshot.cols + col];
        const cx = col * cellW;
        const cy = row * cellH;
        if (discovered) {
          ctx.fillStyle = "rgba(82, 183, 136, 0.12)";
          ctx.fillRect(cx, cy, cellW, cellH);
        } else if (this._filters.fog) {
          ctx.fillStyle = "rgba(5, 13, 10, 0.72)";
          ctx.fillRect(cx, cy, cellW, cellH);
        }
        ctx.strokeStyle = "rgba(149, 213, 178, 0.1)";
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, cy, cellW, cellH);
      }
    }

    // Discovered obstacles (trees, buildings, walls, rocks, props)
    for (const obs of snapshot.obstacles) {
      if (obs.type === "water-barrier" || obs.type === "bridge-rail") continue;
      if (this._filters.fog && !obs.discovered) continue;
      ctx.fillStyle =
        obs.type === "building"
          ? "#3b6e61"
          : obs.type === "chimney"
            ? "#8c5442"
            : obs.type === "drain-pipe"
              ? "#6f8f54"
              : obs.type === "manhole"
                ? "#52b788"
                : obs.type === "wall"
                ? "#4b6978"
                : obs.type === "tree"
                  ? "#2d7354"
                  : "#8c6d3b";
      ctx.fillRect(obs.x * sx, obs.y * sy, Math.max(4, obs.width * sx), Math.max(4, obs.height * sy));
    }

    // Camera viewport frame
    if (snapshot.camera) {
      ctx.save();
      ctx.strokeStyle = "rgba(137, 194, 217, 0.45)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(
        snapshot.camera.x * sx,
        snapshot.camera.y * sy,
        snapshot.camera.viewportWidth * sx,
        snapshot.camera.viewportHeight * sy
      );
      ctx.restore();
    }

    // Pollution Indicators, Trails & Source Candidates
    if (this._filters.pollution) {
      for (const trail of snapshot.trails ?? []) {
        const nodes = trail.nodes ?? [];
        if (nodes.length === 0) continue;
        const anyTraced = nodes.some((n) => n.traced);
        ctx.save();
        ctx.strokeStyle = !anyTraced
          ? "rgba(137, 194, 217, 0.35)"
          : trail.isTrueSource
            ? "rgba(217, 155, 56, 0.8)"
            : "rgba(118, 147, 132, 0.4)";
        ctx.lineWidth = anyTraced && trail.isTrueSource ? 2.4 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        nodes.forEach((n, idx) => {
          if (idx === 0) ctx.moveTo(n.x * sx, n.y * sy);
          else ctx.lineTo(n.x * sx, n.y * sy);
        });
        ctx.stroke();
        ctx.restore();
      }

      for (const zone of snapshot.pollutionZones) {
        const zx = zone.x * sx;
        const zy = zone.y * sy;
        const zr = Math.max(10, (zone.radius ?? 96) * sx);
        const color =
          zone.severity === "high"
            ? BRAND_THEME.palette.rustAlert
            : zone.severity === "elevated"
              ? BRAND_THEME.palette.brassAmber
              : BRAND_THEME.palette.skyBlue;

        ctx.save();
        ctx.fillStyle = `${color}36`;
        ctx.strokeStyle = color;
        ctx.lineWidth = this._selectedId === zone.id ? 2.5 : 1.4;
        ctx.beginPath();
        ctx.arc(zx, zy, zr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(zx, zy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const src of snapshot.sources ?? []) {
        const sxPos = src.x * sx;
        const syPos = src.y * sy;
        const color =
          src.status === "confirmed"
            ? BRAND_THEME.palette.rustAlert
            : src.status === "false_lead"
              ? BRAND_THEME.palette.sageMuted
              : BRAND_THEME.palette.brassAmber;
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = "#091812";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(sxPos - 5, syPos - 5, 10, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Investigation Points
    if (this._filters.points) {
      snapshot.investigationPoints.forEach((pt, idx) => {
        const px = pt.x * sx;
        const py = pt.y * sy;
        const isSelected = this._selectedId === pt.id;

        ctx.save();
        ctx.fillStyle = pt.discovered ? BRAND_THEME.palette.brassAmber : "#19384a";
        ctx.strokeStyle = isSelected ? "#ffffff" : BRAND_THEME.palette.mistBlue;
        ctx.lineWidth = isSelected ? 2.5 : 1.6;
        ctx.beginPath();
        ctx.arc(px, py, isSelected ? 9 : 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pt.discovered ? "#091812" : BRAND_THEME.palette.creamText;
        ctx.font = `700 9px ${BRAND_THEME.typography.mono}`;
        ctx.textAlign = "center";
        ctx.fillText(String(idx + 1), px, py + 3);
        ctx.restore();
      });
    }

    // Waypoint & guidance line
    if (snapshot.waypoint) {
      const wx = snapshot.waypoint.x * sx;
      const wy = snapshot.waypoint.y * sy;
      const playerCenterX = (snapshot.player.x + snapshot.player.width / 2) * sx;
      const playerCenterY = (snapshot.player.y + snapshot.player.height / 2) * sy;

      ctx.save();
      ctx.strokeStyle = BRAND_THEME.palette.mossBright;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(playerCenterX, playerCenterY);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = BRAND_THEME.palette.sprout;
      ctx.beginPath();
      ctx.arc(wx, wy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player Position Marker
    const pcx = (snapshot.player.x + snapshot.player.width / 2) * sx;
    const pcy = (snapshot.player.y + snapshot.player.height / 2) * sy;
    ctx.save();
    ctx.fillStyle = "rgba(137, 194, 217, 0.25)";
    ctx.beginPath();
    ctx.arc(pcx, pcy, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#edf4ee";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pcx, pcy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _renderSideList(snapshot) {
    if (!this._listEl) return;
    const doc = this._listEl.ownerDocument;
    this._listEl.innerHTML = "";

    const items = [
      ...snapshot.investigationPoints.map((pt, idx) => ({
        ...pt,
        kind: "investigation",
        badge: `#${idx + 1} CLUE`,
        subtitle: `${pt.sector} • ${pt.discovered ? "Discovered" : "Signal"}`,
      })),
      ...snapshot.pollutionZones.map((zone) => ({
        ...zone,
        title: zone.label,
        kind: "pollution",
        badge: zone.severity.toUpperCase(),
        subtitle: `Reading ${zone.reading} • ${zone.discovered ? "Surveyed" : "Unvisited"}`,
      })),
    ];

    for (const item of items) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "pd-map-item";
      if (this._selectedId === item.id) btn.classList.add("is-selected");
      btn.dataset.mapItemId = item.id;

      const top = doc.createElement("div");
      top.className = "pd-map-item__top";
      const name = doc.createElement("strong");
      name.textContent = item.title;
      const badge = doc.createElement("span");
      badge.className = "pd-map-item__badge";
      badge.textContent = item.badge;
      top.append(name, badge);

      const sub = doc.createElement("span");
      sub.className = "pd-map-item__sub";
      sub.textContent = item.subtitle;

      btn.append(top, sub);
      btn.addEventListener("click", () => {
        this._selectedId = item.id;
        this.render(this._snapshot);
      });
      this._listEl.appendChild(btn);
    }
  }

  _renderSelectedDetail(snapshot) {
    if (!this._detailEl) return;
    const doc = this._detailEl.ownerDocument;
    const allItems = [
      ...snapshot.investigationPoints.map((pt) => ({ ...pt, kind: "Investigation Point" })),
      ...snapshot.pollutionZones.map((z) => ({
        ...z,
        title: z.label,
        kind: "Pollution Indicator",
        description: `Sensor severity: ${z.severity.toUpperCase()} (${z.reading}).`,
      })),
    ];

    const selected = allItems.find((item) => item.id === this._selectedId) ?? allItems[0] ?? null;
    if (!selected) {
      this._detailEl.textContent = "Click any map marker or terrain sector to inspect or set a waypoint.";
      return;
    }

    const playerCx = snapshot.player.x + snapshot.player.width / 2;
    const playerCy = snapshot.player.y + snapshot.player.height / 2;
    const distMeters = Math.round(Math.hypot(selected.x - playerCx, selected.y - playerCy) / 10);

    this._detailEl.innerHTML = "";
    const heading = doc.createElement("strong");
    heading.textContent = `${selected.title} (${selected.kind})`;

    const meta = doc.createElement("div");
    meta.className = "pd-map-detail__meta";
    meta.textContent = `Coords: (${Math.round(selected.x)}, ${Math.round(selected.y)}) • Distance: ${distMeters}m`;

    const desc = doc.createElement("p");
    desc.className = "pd-map-detail__desc";
    desc.textContent = selected.description ?? "";

    const wpBtn = doc.createElement("button");
    wpBtn.type = "button";
    wpBtn.className = "pd-btn pd-btn--primary";
    wpBtn.dataset.mapAction = "set-selected-waypoint";
    wpBtn.textContent = "Set Waypoint Here";
    wpBtn.addEventListener("click", () => {
      this._handlers.onSetWaypoint?.(selected.x, selected.y, selected.title);
    });

    this._detailEl.append(heading, meta, desc, wpBtn);
  }
}
