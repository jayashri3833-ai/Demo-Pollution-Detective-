/**
 * Pure Canvas 2D biome renderer for Level 4 (Greenfield Basin — Agricultural Valley):
 * sunlit pasture grass, farm dirt lanes, tilled crop beds with swaying corn/wheat/greens,
 * interconnected irrigation channels & culverts, algae-tinted valley river, and rural timber bridge.
 */
export class AgriculturalRenderer {
  renderGroundAndWater(
    ctx,
    levelDefinition,
    worldHorizonY,
    worldWidth,
    worldHeight,
    animTime,
    weather = null
  ) {
    const farm = levelDefinition.agriculturalZone;
    if (!farm) return;

    const flowPhase = weather?.enabled ? weather.flowPhase : animTime;
    const flowMultiplier = weather?.enabled ? weather.flowMultiplier ?? 1 : 1;

    this._renderPastureAndRoads(ctx, worldHorizonY, worldWidth, worldHeight, farm);
    this._renderCropFields(ctx, farm.cropPlots ?? [], animTime);
    this._renderIrrigationChannels(ctx, farm.irrigationChannels ?? [], flowPhase, flowMultiplier, weather);
    this._renderRunoffStreams(ctx, weather);
    this._renderValleyRiver(ctx, farm, worldHorizonY, worldWidth, worldHeight, flowPhase, flowMultiplier);
    this._renderFarmBridgeDeck(ctx, farm.bridge);
  }

  _renderPastureAndRoads(ctx, worldHorizonY, worldWidth, worldHeight, farm) {
    const groundGrad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
    groundGrad.addColorStop(0, "#1d4a30");
    groundGrad.addColorStop(0.5, "#163924");
    groundGrad.addColorStop(1, "#0f2618");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

    ctx.save();
    for (const clearing of farm.pastures ?? []) {
      const grad = ctx.createRadialGradient(
        clearing.x,
        clearing.y,
        14,
        clearing.x,
        clearing.y,
        clearing.radius
      );
      grad.addColorStop(0, "rgba(130, 198, 108, 0.2)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(clearing.x, clearing.y, clearing.radius, clearing.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const road of farm.farmPaths ?? []) {
      if (road.points.length < 2) continue;
      ctx.strokeStyle = "rgba(62, 47, 32, 0.85)";
      ctx.lineWidth = road.width ?? 52;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();

      ctx.strokeStyle = "rgba(128, 102, 72, 0.42)";
      ctx.lineWidth = (road.width ?? 52) * 0.58;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderCropFields(ctx, cropPlots, animTime) {
    ctx.save();
    for (const plot of cropPlots) {
      // Tilled soil plot rectangle
      ctx.fillStyle = "#312316";
      ctx.strokeStyle = "rgba(166, 134, 86, 0.35)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(plot.x, plot.y, plot.w, plot.h, 6);
      ctx.fill();
      ctx.stroke();

      // Plowed earthen furrows & planted crop rows
      const rowStep = 20;
      const colStep = 22;
      for (let ry = plot.y + 16; ry < plot.y + plot.h - 10; ry += rowStep) {
        ctx.fillStyle = "rgba(24, 16, 10, 0.55)";
        ctx.fillRect(plot.x + 10, ry - 3, plot.w - 20, 6);

        for (let cx = plot.x + 20; cx < plot.x + plot.w - 14; cx += colStep) {
          const sway = Math.sin(animTime * 2.1 + cx * 0.04 + ry * 0.03) * 2.4;
          if (plot.crop === "wheat") {
            ctx.strokeStyle = "#9ab84b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, ry);
            ctx.lineTo(cx + sway, ry - 11);
            ctx.stroke();

            ctx.fillStyle = "#e3b74d";
            ctx.beginPath();
            ctx.ellipse(cx + sway, ry - 13, 3, 4.5, sway * 0.05, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.crop === "corn") {
            ctx.strokeStyle = "#3f8c4e";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx, ry);
            ctx.lineTo(cx + sway, ry - 15);
            ctx.stroke();

            ctx.fillStyle = "#62b568";
            ctx.beginPath();
            ctx.ellipse(cx - 4 + sway * 0.6, ry - 8, 4.5, 2, -0.45, 0, Math.PI * 2);
            ctx.ellipse(cx + 4 + sway * 0.6, ry - 9, 4.5, 2, 0.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#f2c15a";
            ctx.beginPath();
            ctx.arc(cx + sway, ry - 16, 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Leafy valley greens / soy row
            ctx.fillStyle = "#2d784d";
            ctx.beginPath();
            ctx.ellipse(cx + sway * 0.4, ry - 3, 7, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#52b788";
            ctx.beginPath();
            ctx.ellipse(cx - 1 + sway * 0.5, ry - 5, 4, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Low corner wooden fence posts
      ctx.fillStyle = "#6f4e32";
      for (const [fx, fy] of [
        [plot.x + 2, plot.y + 2],
        [plot.x + plot.w - 8, plot.y + 2],
        [plot.x + 2, plot.y + plot.h - 8],
        [plot.x + plot.w - 8, plot.y + plot.h - 8],
      ]) {
        ctx.fillRect(fx, fy, 6, 6);
      }
    }
    ctx.restore();
  }

  _renderIrrigationChannels(ctx, channels, flowPhase, flowMultiplier = 1, weather = null) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const surgeSwell = weather?.enabled ? (weather.rainIntensity ?? 0) * 5 : 0;

    for (const ch of channels) {
      if (!ch.points || ch.points.length < 2) continue;
      const polluted = ch.contaminated !== false;

      // Concrete irrigation ditch rim
      ctx.strokeStyle = "#3f4c46";
      ctx.lineWidth = (ch.width ?? 22) + 8;
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();

      // Irrigation water channel bed (swells during heavy rain)
      ctx.strokeStyle = polluted ? "#2b6e52" : "#226878";
      ctx.lineWidth = (ch.width ?? 22) + surgeSwell;
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();

      // Animated current / nitrate algal stream dashes scaled by weather flow speed
      ctx.strokeStyle = polluted ? "rgba(148, 224, 96, 0.82)" : "rgba(116, 212, 232, 0.68)";
      ctx.lineWidth = 2.6 + Math.min(2, (flowMultiplier - 1) * 1.1);
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -flowPhase * 42;
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();
      ctx.setLineDash([]);

      // Culvert concrete collars at endpoints
      for (const pt of [ch.points[0], ch.points[ch.points.length - 1]]) {
        ctx.fillStyle = "#56635e";
        ctx.strokeStyle = "#222b28";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderRunoffStreams(ctx, weather) {
    if (!weather?.enabled || !weather.runoffStreams?.length) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const stream of weather.runoffStreams) {
      if (!stream.points || stream.points.length < 2) continue;
      const rate =
        stream.kind === "pesticide"
          ? weather.pesticideRunoffRate ?? 0
          : weather.fertilizerRunoffRate ?? 0;
      if (rate < 0.15) continue;

      const isPesticide = stream.kind === "pesticide";
      const glowColor = isPesticide
        ? `rgba(222, 142, 62, ${0.22 + rate * 0.35})`
        : `rgba(132, 224, 88, ${0.22 + rate * 0.35})`;
      const coreColor = isPesticide
        ? `rgba(240, 174, 84, ${0.42 + rate * 0.45})`
        : `rgba(166, 245, 112, ${0.42 + rate * 0.45})`;

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 10 + rate * 10;
      this._tracePolyline(ctx, stream.points);
      ctx.stroke();

      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 2.6 + rate * 2;
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -(weather.flowPhase ?? 0) * 52;
      this._tracePolyline(ctx, stream.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _renderValleyRiver(ctx, farm, worldHorizonY, worldWidth, worldHeight, flowPhase, flowMultiplier = 1) {
    const pts = farm.riverPoints ?? [];
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Muddy grassy embankment
    ctx.strokeStyle = "#483b28";
    ctx.lineWidth = 122;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    // River channel water (greenish eutrophication tint)
    ctx.strokeStyle = "#1c544d";
    ctx.lineWidth = 96;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    ctx.strokeStyle = "#2a7568";
    ctx.lineWidth = 66 + (flowMultiplier - 1) * 8;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    // Flowing algal/nitrate bloom ribbons
    ctx.strokeStyle = "rgba(126, 204, 114, 0.48)";
    ctx.lineWidth = 8;
    ctx.setLineDash([28, 36]);
    ctx.lineDashOffset = -flowPhase * 46;
    this._tracePolyline(ctx, pts);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 6; i += 1) {
      const yBase = worldHorizonY + 48 + ((i * 86 + flowPhase * 22) % (worldHeight - worldHorizonY - 76));
      const rx = (farm.bridge?.x ?? 1380) + 96 + Math.sin(i * 1.4) * 16;
      ctx.fillStyle = "rgba(138, 214, 96, 0.28)";
      ctx.beginPath();
      ctx.ellipse(rx, yBase, 22, 8, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderFarmBridgeDeck(ctx, bridge) {
    if (!bridge) return;
    const { x, y, width, height } = bridge;

    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 9, 0.42)";
    ctx.fillRect(x + 8, y + 6, width - 16, height + 6);

    ctx.fillStyle = "#5c4028";
    ctx.strokeStyle = "#362313";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // Heavy timber planks
    const plankW = 14;
    for (let px = x + 6; px < x + width - 10; px += plankW + 4) {
      ctx.fillStyle = px % 2 === 0 ? "#7a5638" : "#6d4b30";
      ctx.fillRect(px, y + 6, plankW, height - 12);
    }

    // Center wheel tracks
    ctx.fillStyle = "rgba(42, 28, 16, 0.35)";
    ctx.fillRect(x + 6, y + 24, width - 12, 12);
    ctx.fillRect(x + 6, y + height - 36, width - 12, 12);
    ctx.restore();
  }

  _tracePolyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
  }
}
