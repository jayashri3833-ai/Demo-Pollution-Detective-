/**
 * Pure Canvas 2D biome renderer for Level 3 (Urban Waterfront / Harbor District):
 * city sidewalks, paved asphalt avenues with lane stripes & crosswalks, underground storm drainage
 * mains, polluted urban river canal, oil-slick rings, and road overpass bridge.
 */
export class UrbanRenderer {
  renderGroundAndWater(
    ctx,
    levelDefinition,
    worldHorizonY,
    worldWidth,
    worldHeight,
    animTime,
    drainageNetwork = null
  ) {
    const urban = levelDefinition.urbanZone;
    if (!urban) return;

    this._renderCityPavementAndBlocks(ctx, worldHorizonY, worldWidth, worldHeight, urban);
    this._renderAvenuesAndCrosswalks(ctx, urban.roads ?? [], urban.crosswalks ?? []);
    this._renderSubsurfaceDrainage(ctx, urban.drainLines ?? [], urban.stormDrains ?? [], drainageNetwork, animTime);
    this._renderPollutedUrbanRiver(ctx, urban, worldHorizonY, worldWidth, worldHeight, animTime);
    this._renderCityBridgeDeck(ctx, urban.bridge);
  }

  renderDrainageOverlay(ctx, drainageNetwork, stormDrains = [], animTime = 0) {
    this._renderSubsurfaceDrainage(ctx, [], stormDrains, drainageNetwork, animTime);
  }

  _renderCityPavementAndBlocks(ctx, worldHorizonY, worldWidth, worldHeight, urban) {
    const baseGrad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
    baseGrad.addColorStop(0, "#1d2c30");
    baseGrad.addColorStop(0.5, "#172328");
    baseGrad.addColorStop(1, "#0f181c");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

    ctx.save();
    // Raised concrete city sidewalk blocks
    for (const block of urban.sidewalks ?? []) {
      ctx.fillStyle = "#2b3b42";
      ctx.strokeStyle = "rgba(137, 194, 217, 0.25)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(block.x, block.y, block.w, block.h, 6);
      ctx.fill();
      ctx.stroke();

      // Sidewalk paving tile joints
      ctx.strokeStyle = "rgba(237, 244, 238, 0.06)";
      ctx.lineWidth = 1;
      for (let tx = block.x + 36; tx < block.x + block.w; tx += 36) {
        ctx.beginPath();
        ctx.moveTo(tx, block.y + 4);
        ctx.lineTo(tx, block.y + block.h - 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderAvenuesAndCrosswalks(ctx, roads, crosswalks) {
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";

    for (const road of roads) {
      if (road.points.length < 2) continue;
      // Concrete curb shoulder
      ctx.strokeStyle = "#3c4d54";
      ctx.lineWidth = (road.width ?? 76) + 12;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();

      // Dark asphalt roadway
      ctx.strokeStyle = "#141d21";
      ctx.lineWidth = road.width ?? 76;
      this._tracePolyline(ctx, road.points);
      ctx.stroke();

      // Dashed yellow street divider line
      ctx.strokeStyle = "rgba(242, 193, 90, 0.65)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([18, 16]);
      this._tracePolyline(ctx, road.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Painted white zebra crosswalks
    ctx.fillStyle = "rgba(232, 241, 242, 0.58)";
    for (const cw of crosswalks) {
      const count = cw.count ?? 5;
      for (let i = 0; i < count; i += 1) {
        if (cw.vertical) {
          ctx.fillRect(cw.x, cw.y + i * 14, 28, 7);
        } else {
          ctx.fillRect(cw.x + i * 14, cw.y, 7, 30);
        }
      }
    }
    ctx.restore();
  }

  _renderSubsurfaceDrainage(ctx, drainLines, stormDrains, drainageNetwork, animTime) {
    ctx.save();
    // Underground storm sewer pipe mains connecting street grates to river outfalls
    for (const line of drainLines) {
      if (line.length < 2) continue;
      ctx.strokeStyle = "rgba(82, 183, 136, 0.24)";
      ctx.lineWidth = 7;
      this._tracePolyline(ctx, line);
      ctx.stroke();

      ctx.strokeStyle = "rgba(116, 224, 186, 0.52)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -animTime * 28;
      this._tracePolyline(ctx, line);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Interconnected drainage network segments & junctions
    if (drainageNetwork?.enabled) {
      const byId = new Map((drainageNetwork.junctions ?? []).map((j) => [j.id, j]));
      for (const seg of drainageNetwork.segments ?? []) {
        const from = byId.get(seg.from);
        const to = byId.get(seg.to);
        if (!from || !to) continue;

        const baseColor =
          seg.contamination === "high"
            ? "rgba(232, 93, 74, 0.34)"
            : seg.contamination === "elevated"
              ? "rgba(217, 155, 56, 0.3)"
              : seg.contamination === "moderate"
                ? "rgba(186, 178, 72, 0.26)"
                : "rgba(82, 183, 136, 0.26)";
        const flowColor =
          seg.contamination === "high"
            ? "#e85d4a"
            : seg.contamination === "elevated"
              ? "#d99b38"
              : seg.contamination === "moderate"
                ? "#c9c24f"
                : "#52b788";

        ctx.strokeStyle = baseColor;
        ctx.lineWidth = seg.traced ? 10 : 7;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();

        ctx.strokeStyle = flowColor;
        ctx.globalAlpha = seg.traced ? 0.92 : 0.65;
        ctx.lineWidth = seg.traced ? 3 : 2;
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -animTime * (seg.contamination === "high" ? 38 : 24);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      for (const j of drainageNetwork.junctions ?? []) {
        const rimColor =
          j.contamination === "high"
            ? "#e85d4a"
            : j.contamination === "elevated"
              ? "#d99b38"
              : j.contamination === "moderate"
                ? "#c9c24f"
                : "#52b788";
        ctx.fillStyle = j.traced ? "rgba(20, 44, 38, 0.94)" : "rgba(18, 28, 34, 0.88)";
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = j.traced ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.arc(j.x, j.y, j.traced ? 13 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = rimColor;
        ctx.beginPath();
        ctx.arc(j.x, j.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Slotted street curb storm drain catch-basins
    for (const drain of stormDrains) {
      ctx.fillStyle = "#2b3b40";
      ctx.strokeStyle = "#52b788";
      ctx.lineWidth = 1.2;
      ctx.fillRect(drain.x - 16, drain.y - 9, 32, 18);
      ctx.strokeRect(drain.x - 16, drain.y - 9, 32, 18);

      ctx.strokeStyle = "#0e171a";
      ctx.lineWidth = 2;
      for (let sx = -10; sx <= 10; sx += 5) {
        ctx.beginPath();
        ctx.moveTo(drain.x + sx, drain.y - 6);
        ctx.lineTo(drain.x + sx, drain.y + 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderPollutedUrbanRiver(ctx, urban, worldHorizonY, worldWidth, worldHeight, animTime) {
    const riverTop = worldHorizonY + 4;
    const riverH = 48;

    ctx.save();
    // Concrete seawall quay along northern harbor channel
    ctx.fillStyle = "#36474f";
    ctx.fillRect(0, riverTop - 5, worldWidth, riverH + 10);

    const waterGrad = ctx.createLinearGradient(0, riverTop, worldWidth, riverTop);
    waterGrad.addColorStop(0, "#1c5a69");
    waterGrad.addColorStop(0.5, "#225754");
    waterGrad.addColorStop(0.8, "#334f44");
    waterGrad.addColorStop(1, "#2a413b");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, riverTop, worldWidth, riverH);

    // Shimmer + oil sheen ripples
    ctx.strokeStyle = "rgba(137, 214, 210, 0.36)";
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 2; row += 1) {
      const ry = riverTop + 14 + row * 19;
      ctx.beginPath();
      for (let x = 0; x <= worldWidth; x += 52) {
        const wave = Math.sin(x * 0.02 + animTime * (1.8 + row * 0.4) + row) * 2.1;
        if (x === 0) ctx.moveTo(x, ry + wave);
        else ctx.lineTo(x, ry + wave);
      }
      ctx.stroke();
    }

    // Winding central polluted urban river canal
    const pts = urban.riverPoints ?? [];
    if (pts.length >= 2) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const pass of [
        { width: 122, color: "#324249" },
        { width: 106, color: "#445861" },
        { width: 90, color: "#215a63" },
        { width: 64, color: "#2b6e66" },
      ]) {
        ctx.strokeStyle = pass.color;
        ctx.lineWidth = pass.width;
        this._tracePolyline(ctx, pts);
        ctx.stroke();
      }

      // Iridescent hydrocarbon sheen streaks flowing downstream
      ctx.strokeStyle = "rgba(166, 224, 162, 0.36)";
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 22]);
      ctx.lineDashOffset = -animTime * 36;
      this._tracePolyline(ctx, pts);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Harbor seawall storm outfall pipes pouring runoff into river
    for (const pipeX of urban.outfallPipes ?? []) {
      ctx.fillStyle = "#485b63";
      ctx.fillRect(pipeX - 14, riverTop - 12, 28, 16);
      ctx.fillStyle = "#162124";
      ctx.beginPath();
      ctx.arc(pipeX, riverTop - 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(130, 189, 102, 0.55)";
      ctx.beginPath();
      ctx.ellipse(pipeX, riverTop + 14, 18 + Math.sin(animTime * 3 + pipeX) * 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderCityBridgeDeck(ctx, bridge) {
    if (!bridge) return;
    const { x, y, width, height } = bridge;

    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 16, 0.45)";
    ctx.fillRect(x + 8, y + 10, width - 16, height);

    ctx.fillStyle = "#445760";
    ctx.fillRect(x - 10, y + 4, 20, height - 8);
    ctx.fillRect(x + width - 10, y + 4, 20, height - 8);

    // Paved asphalt road overpass deck + raised sidewalks
    ctx.fillStyle = "#2b3b42";
    ctx.strokeStyle = "#141d21";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, width - 8, height - 8, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#141d21";
    ctx.fillRect(x + 4, y + 16, width - 8, height - 32);

    ctx.strokeStyle = "rgba(242, 193, 90, 0.65)";
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(x + 12, y + height / 2);
    ctx.lineTo(x + width - 12, y + height / 2);
    ctx.stroke();
    ctx.setLineDash([]);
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
