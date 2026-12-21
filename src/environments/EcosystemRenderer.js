/**
 * Pure Canvas 2D composite biome renderer for Level 6 (Summit Reservoir — Final Ecosystem):
 * combines Headwater River & Forest Gorge, Agricultural Farmland, Industrial Refinery Corridor,
 * Urban Waterfront Avenues, and Coastal Wetlands/Beach/Mangroves/Ocean along one continuous watershed.
 */
export class EcosystemRenderer {
  renderGroundAndWater(
    ctx,
    levelDefinition,
    worldHorizonY,
    worldWidth,
    worldHeight,
    animTime,
    explorationSnapshot = null
  ) {
    const eco = levelDefinition.ecosystemZone;
    if (!eco) return;

    this._renderBiomeGroundZones(ctx, worldHorizonY, worldWidth, worldHeight, eco);
    this._renderNatureAndFarmDetails(ctx, eco, animTime, explorationSnapshot?.weather ?? null);
    this._renderIndustrialAndUrbanDetails(ctx, eco);
    this._renderCoastalAndOceanDetails(
      ctx,
      eco,
      worldWidth,
      worldHeight,
      animTime,
      explorationSnapshot?.tide ?? null
    );
    this._renderWatershedRiversAndCanals(ctx, eco, animTime);
    this._renderBridges(ctx, eco.bridges ?? []);
  }

  _renderBiomeGroundZones(ctx, worldHorizonY, worldWidth, worldHeight, eco) {
    const h = worldHeight - worldHorizonY;
    for (const band of eco.biomeBands ?? []) {
      const grad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
      grad.addColorStop(0, band.topColor);
      grad.addColorStop(1, band.bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(band.x, worldHorizonY, band.w, h);
    }

    // Subtle zone transition borders & sector markers
    ctx.save();
    ctx.strokeStyle = "rgba(149, 213, 178, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    for (const band of (eco.biomeBands ?? []).slice(1)) {
      ctx.beginPath();
      ctx.moveTo(band.x, worldHorizonY);
      ctx.lineTo(band.x, worldHeight);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  _renderNatureAndFarmDetails(ctx, eco, animTime, weather = null) {
    ctx.save();
    // Forest footpath
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const path of eco.dirtPaths ?? []) {
      if (path.points.length < 2) continue;
      ctx.strokeStyle = "rgba(128, 102, 70, 0.52)";
      ctx.lineWidth = path.width ?? 36;
      this._tracePolyline(ctx, path.points);
      ctx.stroke();
    }

    // Agricultural tilled crop beds with swaying corn/wheat
    for (const plot of eco.cropPlots ?? []) {
      ctx.fillStyle = "#312316";
      ctx.strokeStyle = "rgba(166, 134, 86, 0.36)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(plot.x, plot.y, plot.w, plot.h, 6);
      ctx.fill();
      ctx.stroke();

      for (let ry = plot.y + 16; ry < plot.y + plot.h - 10; ry += 20) {
        ctx.fillStyle = "rgba(24, 16, 10, 0.52)";
        ctx.fillRect(plot.x + 10, ry - 3, plot.w - 20, 6);
        for (let cx = plot.x + 20; cx < plot.x + plot.w - 14; cx += 22) {
          const sway = Math.sin(animTime * 2.1 + cx * 0.04) * 2.2;
          ctx.strokeStyle = plot.crop === "wheat" ? "#9eb84c" : "#3f8c4e";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, ry);
          ctx.lineTo(cx + sway, ry - 12);
          ctx.stroke();
          ctx.fillStyle = plot.crop === "wheat" ? "#e3b74d" : "#62b568";
          ctx.beginPath();
          ctx.arc(cx + sway, ry - 13, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Agricultural irrigation channels
    for (const ch of eco.irrigationChannels ?? []) {
      if (ch.points.length < 2) continue;
      ctx.strokeStyle = "#3b4943";
      ctx.lineWidth = 24;
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();
      ctx.strokeStyle = "#2b6e52";
      ctx.lineWidth = 16;
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();
      ctx.strokeStyle = "rgba(148, 224, 96, 0.72)";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = -animTime * 42 * (weather?.enabled ? weather.flowMultiplier ?? 1 : 1);
      this._tracePolyline(ctx, ch.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _renderIndustrialAndUrbanDetails(ctx, eco) {
    ctx.save();
    // Industrial concrete plant pads with hazard striping
    for (const pad of eco.concretePads ?? []) {
      ctx.fillStyle = "#2a3438";
      ctx.strokeStyle = "rgba(217, 155, 56, 0.35)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(217, 155, 56, 0.45)";
      for (let hx = pad.x + 10; hx < pad.x + pad.w - 16; hx += 22) {
        ctx.fillRect(hx, pad.y + pad.h - 7, 12, 4);
      }
    }

    // Urban concrete sidewalks & paved asphalt avenue with lane divider + crosswalks
    for (const sw of eco.sidewalks ?? []) {
      ctx.fillStyle = "#2b3b42";
      ctx.strokeStyle = "rgba(137, 194, 217, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sw.x, sw.y, sw.w, sw.h, 6);
      ctx.fill();
      ctx.stroke();
    }

    ctx.lineCap = "butt";
    for (const road of eco.roads ?? []) {
      if (road.points.length < 2) continue;
      ctx.strokeStyle = "#3c4d54";
      ctx.lineWidth = (road.width ?? 74) + 12;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();
      ctx.strokeStyle = "#141d21";
      ctx.lineWidth = road.width ?? 74;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();
      ctx.strokeStyle = "rgba(242, 193, 90, 0.65)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([18, 16]);
      this._tracePolyline(ctx, road.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "rgba(232, 241, 242, 0.56)";
    for (const cw of eco.crosswalks ?? []) {
      for (let i = 0; i < (cw.count ?? 5); i += 1) {
        ctx.fillRect(cw.x, cw.y + i * 14, 26, 7);
      }
    }
    ctx.restore();
  }

  _renderCoastalAndOceanDetails(ctx, eco, worldWidth, worldHeight, animTime, tide = null) {
    const coastal = eco.coastalDelta;
    if (!coastal) return;

    ctx.save();
    // Brackish wetlands in coastal delta zone
    for (const marsh of coastal.wetlands ?? []) {
      ctx.fillStyle = "rgba(42, 54, 42, 0.72)";
      ctx.beginPath();
      ctx.ellipse(marsh.x, marsh.y, marsh.rx, marsh.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(32, 108, 114, 0.62)";
      ctx.beginPath();
      ctx.ellipse(marsh.x, marsh.y, marsh.rx * 0.84, marsh.ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden coastal beach dunes & shoreline
    const beachStartX = coastal.startX ?? 2900;
    const oceanShift = tide?.enabled ? (tide.shorelineShiftY ?? 0) * 0.55 : 0;
    const oceanY = (coastal.oceanY ?? 880) + oceanShift;
    const beachTopY = coastal.beachTopY ?? 725;
    const sandGrad = ctx.createLinearGradient(0, beachTopY - 12, 0, oceanY + 12);
    sandGrad.addColorStop(0, "rgba(162, 134, 88, 0)");
    sandGrad.addColorStop(0.28, "rgba(168, 138, 92, 0.86)");
    sandGrad.addColorStop(1, "rgba(116, 94, 62, 0.96)");
    ctx.fillStyle = sandGrad;
    ctx.fillRect(beachStartX, beachTopY, worldWidth - beachStartX, worldHeight - beachTopY);

    // Coastal ocean surf along southern & eastern bay
    const oceanGrad = ctx.createLinearGradient(0, oceanY, 0, worldHeight);
    oceanGrad.addColorStop(0, "#1d6f82");
    oceanGrad.addColorStop(0.45, "#134e63");
    oceanGrad.addColorStop(1, "#0a2d3d");
    ctx.fillStyle = oceanGrad;
    ctx.beginPath();
    ctx.moveTo(beachStartX - 60, oceanY);
    for (let x = beachStartX - 60; x <= worldWidth; x += 70) {
      const swell = Math.sin(animTime * 2.1 + x * 0.015) * 5;
      ctx.lineTo(x, oceanY + swell);
    }
    ctx.lineTo(worldWidth, worldHeight);
    ctx.lineTo(beachStartX - 60, worldHeight);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(220, 246, 248, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = beachStartX - 60; x <= worldWidth; x += 70) {
      const swell = Math.sin(animTime * 2.1 + x * 0.015) * 5;
      if (x === beachStartX - 60) ctx.moveTo(x, oceanY + swell);
      else ctx.lineTo(x, oceanY + swell);
    }
    ctx.stroke();

    // Iridescent marine plume in the delta ocean bay
    ctx.fillStyle = "rgba(176, 114, 198, 0.28)";
    ctx.beginPath();
    ctx.ellipse(3360, oceanY + 42, 120, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderWatershedRiversAndCanals(ctx, eco, animTime) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const waterway of eco.waterways ?? []) {
      if (!waterway.points || waterway.points.length < 2) continue;
      const w = waterway.width ?? 84;
      ctx.strokeStyle = "#33423b";
      ctx.lineWidth = w + 24;
      this._tracePolyline(ctx, waterway.points);
      ctx.stroke();

      ctx.strokeStyle = waterway.polluted ? "#245d5e" : "#226882";
      ctx.lineWidth = w;
      this._tracePolyline(ctx, waterway.points);
      ctx.stroke();

      ctx.strokeStyle = waterway.polluted ? "rgba(148, 224, 180, 0.44)" : "rgba(138, 222, 245, 0.48)";
      ctx.lineWidth = 6;
      ctx.setLineDash([26, 32]);
      ctx.lineDashOffset = -animTime * 46;
      this._tracePolyline(ctx, waterway.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Floating current sparkles along main watershed river
    ctx.fillStyle = "rgba(218, 250, 246, 0.55)";
    for (let i = 0; i < 18; i += 1) {
      const sx = (i * 220 + animTime * 58) % 3560;
      const sy = 945 + Math.sin(animTime * 2.4 + i) * 8;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 6, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderBridges(ctx, bridges) {
    ctx.save();
    for (const b of bridges) {
      ctx.fillStyle = "rgba(4, 12, 12, 0.44)";
      ctx.fillRect(b.x + 6, b.y + 6, b.width - 12, b.height + 6);
      ctx.fillStyle = b.variant === "steel" ? "#3b4d56" : "#5c422a";
      ctx.strokeStyle = b.variant === "steel" ? "#1c262b" : "#332213";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.width, b.height, 6);
      ctx.fill();
      ctx.stroke();

      if (b.variant !== "steel") {
        for (let px = b.x + 6; px < b.x + b.width - 10; px += 17) {
          ctx.fillStyle = "#7a593a";
          ctx.fillRect(px, b.y + 6, 13, b.height - 12);
        }
      } else {
        ctx.fillStyle = "rgba(217, 155, 56, 0.65)";
        ctx.fillRect(b.x + 8, b.y + 10, b.width - 16, 4);
        ctx.fillRect(b.x + 8, b.y + b.height - 14, b.width - 16, 4);
      }
    }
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
