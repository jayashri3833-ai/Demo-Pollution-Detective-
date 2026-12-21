/**
 * Pure Canvas 2D biome renderer for Level 2 (Smokestack Row Industrial Environment):
 * industrial asphalt yards, hazard lanes, skyline chimneys, drainage outfalls,
 * polluted effluent rivers/canals, and steel grating catwalk bridge.
 */
export class IndustrialRenderer {
  renderGroundAndWater(
    ctx,
    levelDefinition,
    worldHorizonY,
    worldWidth,
    worldHeight,
    animTime,
    dynamicHazards = []
  ) {
    const zone = levelDefinition.industrialZone;
    if (!zone) return;

    this._renderIndustrialApron(ctx, worldHorizonY, worldWidth, worldHeight, zone);
    this._renderAsphaltLanes(ctx, zone.roads ?? []);
    this._renderPollutedCanalAndDrains(ctx, zone, worldHorizonY, worldWidth, worldHeight, animTime);
    this._renderSteelCatwalkDeck(ctx, zone.bridge);
    this._renderSteamVents(ctx, dynamicHazards, animTime);
  }

  renderDynamicHazards(ctx, dynamicHazards = [], animTime = 0) {
    this._renderSteamVents(ctx, dynamicHazards, animTime);
  }

  _renderIndustrialApron(ctx, worldHorizonY, worldWidth, worldHeight, zone) {
    const groundGrad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
    groundGrad.addColorStop(0, "#1f2b2b");
    groundGrad.addColorStop(0.5, "#192223");
    groundGrad.addColorStop(1, "#101718");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

    ctx.save();
    // Subtle concrete expansion seams across factory yard
    ctx.strokeStyle = "rgba(180, 198, 196, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 128; x < worldWidth; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, worldHorizonY);
      ctx.lineTo(x, worldHeight);
      ctx.stroke();
    }

    // Industrial work pads beneath factories & crate yards
    for (const pad of zone.yards ?? []) {
      ctx.fillStyle = "rgba(56, 70, 72, 0.36)";
      ctx.strokeStyle = "rgba(217, 155, 56, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderAsphaltLanes(ctx, roads) {
    if (!roads.length) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const pts of roads) {
      if (pts.length < 2) continue;
      ctx.strokeStyle = "rgba(42, 52, 54, 0.9)";
      ctx.lineWidth = 54;
      this._tracePolyline(ctx, pts);
      ctx.stroke();

      ctx.strokeStyle = "rgba(217, 155, 56, 0.38)";
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 14]);
      this._tracePolyline(ctx, pts);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _renderPollutedCanalAndDrains(ctx, zone, worldHorizonY, worldWidth, worldHeight, animTime) {
    const canalTop = worldHorizonY + 4;
    const canalH = 48;

    ctx.save();
    // 1. Northern Concrete Embankment & Polluted River Channel
    ctx.fillStyle = "#363f3f";
    ctx.fillRect(0, canalTop - 5, worldWidth, canalH + 10);

    const pollutedGrad = ctx.createLinearGradient(0, canalTop, worldWidth, canalTop);
    pollutedGrad.addColorStop(0, "#2b5247");
    pollutedGrad.addColorStop(0.45, "#3a573b");
    pollutedGrad.addColorStop(0.78, "#525232");
    pollutedGrad.addColorStop(1, "#453a2a");
    ctx.fillStyle = pollutedGrad;
    ctx.fillRect(0, canalTop, worldWidth, canalH);

    // Murky chemical slick waves along northern polluted river
    ctx.strokeStyle = "rgba(176, 198, 96, 0.36)";
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 2; row += 1) {
      const ry = canalTop + 14 + row * 19;
      ctx.beginPath();
      for (let x = 0; x <= worldWidth; x += 54) {
        const wave = Math.sin(x * 0.02 + animTime * (1.8 + row * 0.35) + row) * 2;
        if (x === 0) ctx.moveTo(x, ry + wave);
        else ctx.lineTo(x, ry + wave);
      }
      ctx.stroke();
    }

    // 2. Central Winding Effluent Canal slicing across Smokestack Row
    const canalPoints = zone.riverPoints ?? [];
    if (canalPoints.length >= 2) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const layers = [
        { width: 120, color: "#2d3535" },
        { width: 102, color: "#3d4644" },
        { width: 88, color: "#2e4d41" },
        { width: 62, color: "#4c5c39" },
      ];
      for (const layer of layers) {
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.width;
        this._tracePolyline(ctx, canalPoints);
        ctx.stroke();
      }

      // Oil sheen swirls drifting down the polluted canal
      ctx.strokeStyle = "rgba(196, 186, 86, 0.38)";
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 22]);
      ctx.lineDashOffset = -animTime * 34;
      this._tracePolyline(ctx, canalPoints);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Concrete wall drainage pipes spilling toxic effluent into northern polluted river
    for (const drain of zone.drainOutfalls ?? []) {
      const dx = drain.x;
      const dy = drain.y;
      ctx.fillStyle = "#485455";
      ctx.strokeStyle = "#1d2526";
      ctx.lineWidth = 1.4;
      ctx.fillRect(dx - 16, dy - 16, 32, 24);
      ctx.strokeRect(dx - 16, dy - 16, 32, 24);

      ctx.fillStyle = "#151d1d";
      ctx.beginPath();
      ctx.arc(dx, dy - 2, 8, 0, Math.PI * 2);
      ctx.fill();

      // Animated chemical discharge plume & ripple ring
      ctx.fillStyle = drain.flowColor ?? "#8fa844";
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(dx - 5, dy);
      ctx.lineTo(dx + 5, dy);
      ctx.lineTo(dx + 11, dy + 24);
      ctx.lineTo(dx - 11, dy + 24);
      ctx.closePath();
      ctx.fill();

      const pulse = 14 + Math.sin(animTime * 3 + dx * 0.02) * 3;
      ctx.strokeStyle = drain.flowColor ?? "#9bb84c";
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(dx, dy + 24, pulse, pulse * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _renderSteelCatwalkDeck(ctx, bridge) {
    if (!bridge) return;
    const { x, y, width, height } = bridge;

    ctx.save();
    ctx.fillStyle = "rgba(4, 10, 10, 0.45)";
    ctx.fillRect(x + 8, y + 10, width - 16, height);

    // Concrete bridge piers
    ctx.fillStyle = "#485454";
    ctx.fillRect(x - 10, y + 4, 20, height - 8);
    ctx.fillRect(x + width - 10, y + 4, 20, height - 8);

    // Steel grating deck
    ctx.fillStyle = "#334245";
    ctx.strokeStyle = "#182022";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 6, width - 8, height - 12, 4);
    ctx.fill();
    ctx.stroke();

    // Steel tread seams & yellow safety curb strips
    ctx.fillStyle = "rgba(217, 155, 56, 0.65)";
    ctx.fillRect(x + 8, y + 9, width - 16, 4);
    ctx.fillRect(x + 8, y + height - 13, width - 16, 4);

    ctx.strokeStyle = "rgba(180, 204, 208, 0.18)";
    ctx.lineWidth = 1;
    for (let px = x + 16; px < x + width - 12; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px, y + 14);
      ctx.lineTo(px, y + height - 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderSteamVents(ctx, dynamicHazards, animTime) {
    if (!dynamicHazards.length) return;
    ctx.save();
    for (const vent of dynamicHazards) {
      const period = vent.cycleSeconds ?? 5.5;
      const activeDuration = vent.activeSeconds ?? 2.5;
      const phase = ((animTime + (vent.phaseOffset ?? 0)) % period + period) % period;
      const isActive = phase >= period - activeDuration;
      const warning = !isActive && phase >= period - activeDuration - 1.0;

      // Industrial steel vent grate collar
      ctx.fillStyle = "#2b3638";
      ctx.strokeStyle = isActive ? "#e85d4a" : warning ? "#f2c15a" : "#6b7c80";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(vent.x, vent.y, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (warning) {
        const pulse = 22 + Math.sin(animTime * 14) * 4;
        ctx.strokeStyle = "rgba(242, 193, 90, 0.72)";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(vent.x, vent.y, pulse, pulse * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (isActive) {
        const r = vent.radius ?? 82;
        const grad = ctx.createRadialGradient(vent.x, vent.y - 6, 8, vent.x, vent.y, r);
        grad.addColorStop(0, "rgba(232, 93, 74, 0.45)");
        grad.addColorStop(0.55, "rgba(217, 155, 56, 0.28)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(vent.x, vent.y, r, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(232, 93, 74, 0.75)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(vent.x, vent.y, r * 0.78, r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _tracePolyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const mx = (points[i].x + points[i + 1].x) / 2;
      const my = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
}
