/**
 * Pure Canvas 2D biome renderer for Level 5 (Tidewater Bay — Coastal Environment):
 * coastal dunes & sandy beaches, rolling ocean surf with foam crests, brackish wetlands & tidal pools,
 * tidal estuary creek, weathered timber boardwalks & coastal bridge, and offshore marine slicks.
 */
export class CoastalRenderer {
  renderGroundAndWater(ctx, levelDefinition, worldHorizonY, worldWidth, worldHeight, animTime) {
    const coastal = levelDefinition.coastalZone;
    if (!coastal) return;

    this._renderCoastalGroundAndWetlands(ctx, worldHorizonY, worldWidth, worldHeight, coastal, animTime);
    this._renderSandyBeaches(ctx, coastal, worldWidth, worldHeight, animTime);
    this._renderOceanAndSurf(ctx, coastal, worldWidth, worldHeight, animTime);
    this._renderTidalEstuaryCreek(ctx, coastal, worldHorizonY, worldHeight, animTime);
    this._renderBoardwalkPaths(ctx, coastal.boardwalks ?? []);
    this._renderCoastalBridgeDeck(ctx, coastal.bridge);
  }

  _renderCoastalGroundAndWetlands(ctx, worldHorizonY, worldWidth, worldHeight, coastal, animTime) {
    const baseGrad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
    baseGrad.addColorStop(0, "#173c35");
    baseGrad.addColorStop(0.5, "#122f2d");
    baseGrad.addColorStop(1, "#0b1f24");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

    ctx.save();
    for (const marsh of coastal.wetlands ?? []) {
      // Muddy brackish peat marsh perimeter
      ctx.fillStyle = "rgba(42, 54, 42, 0.72)";
      ctx.beginPath();
      ctx.ellipse(marsh.x, marsh.y, marsh.rx, marsh.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shallow tidal wetland water pool
      const poolGrad = ctx.createRadialGradient(
        marsh.x,
        marsh.y,
        10,
        marsh.x,
        marsh.y,
        marsh.rx * 0.85
      );
      poolGrad.addColorStop(0, "rgba(38, 114, 122, 0.72)");
      poolGrad.addColorStop(0.7, "rgba(26, 84, 88, 0.52)");
      poolGrad.addColorStop(1, "rgba(18, 52, 48, 0)");
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.ellipse(marsh.x, marsh.y, marsh.rx * 0.88, marsh.ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swaying wetland cordgrass & marsh reed tufts
      ctx.strokeStyle = "#48986b";
      ctx.lineWidth = 1.6;
      const reedCount = Math.max(8, Math.round(marsh.rx / 18));
      for (let i = 0; i < reedCount; i += 1) {
        const angle = (i / reedCount) * Math.PI * 2;
        const rx = marsh.x + Math.cos(angle) * marsh.rx * (0.68 + (i % 3) * 0.08);
        const ry = marsh.y + Math.sin(angle) * marsh.ry * (0.68 + (i % 2) * 0.09);
        const sway = Math.sin(animTime * 2.2 + i) * 2.5;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2 + sway, ry - 11);
        ctx.moveTo(rx + 4, ry + 1);
        ctx.lineTo(rx + 6 + sway, ry - 9);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderSandyBeaches(ctx, coastal, worldWidth, worldHeight, animTime) {
    const oceanY = coastal.oceanY ?? 820;
    const beachTopY = coastal.beachTopY ?? 685;

    ctx.save();
    // Sun-bleached upper coastal dune sand
    const sandGrad = ctx.createLinearGradient(0, beachTopY - 20, 0, oceanY + 20);
    sandGrad.addColorStop(0, "rgba(162, 134, 88, 0)");
    sandGrad.addColorStop(0.24, "rgba(168, 138, 92, 0.86)");
    sandGrad.addColorStop(0.65, "rgba(154, 124, 79, 0.94)");
    sandGrad.addColorStop(1, "rgba(116, 94, 62, 0.98)");
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, beachTopY + 18);
    for (let x = 0; x <= worldWidth; x += 140) {
      const waveY = beachTopY + Math.sin(x * 0.0045) * 22;
      ctx.lineTo(x, waveY);
    }
    ctx.lineTo(worldWidth, worldHeight);
    ctx.lineTo(0, worldHeight);
    ctx.closePath();
    ctx.fill();

    // Scattered beach pebbles, shells & dune grass tufts
    for (let i = 0; i < 65; i += 1) {
      const bx = 48 + ((i * 193) % (worldWidth - 96));
      const by = beachTopY + 34 + ((i * 53) % Math.max(40, oceanY - beachTopY - 46));
      if (i % 4 === 0) {
        const sway = Math.sin(animTime * 2 + bx * 0.02) * 2;
        ctx.strokeStyle = "#629c68";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - 3 + sway, by - 9);
        ctx.moveTo(bx + 3, by);
        ctx.lineTo(bx + 5 + sway, by - 8);
        ctx.stroke();
      } else {
        ctx.fillStyle = i % 2 === 0 ? "rgba(235, 224, 200, 0.45)" : "rgba(122, 98, 66, 0.55)";
        ctx.beginPath();
        ctx.ellipse(bx, by, 3, 1.8, (i % 5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _renderOceanAndSurf(ctx, coastal, worldWidth, worldHeight, animTime) {
    const oceanY = coastal.oceanY ?? 820;

    ctx.save();
    // Wet tidal shoreline band
    ctx.fillStyle = "rgba(38, 120, 134, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, oceanY - 14);
    for (let x = 0; x <= worldWidth; x += 80) {
      const crest = Math.sin(animTime * 1.8 + x * 0.012) * 7;
      ctx.lineTo(x, oceanY - 10 + crest);
    }
    ctx.lineTo(worldWidth, worldHeight);
    ctx.lineTo(0, worldHeight);
    ctx.closePath();
    ctx.fill();

    // Deep coastal ocean body
    const oceanGrad = ctx.createLinearGradient(0, oceanY, 0, worldHeight);
    oceanGrad.addColorStop(0, "#1d6f82");
    oceanGrad.addColorStop(0.38, "#134e63");
    oceanGrad.addColorStop(1, "#0a2d3d");
    ctx.fillStyle = oceanGrad;
    ctx.beginPath();
    ctx.moveTo(0, oceanY);
    for (let x = 0; x <= worldWidth; x += 80) {
      const swell = Math.sin(animTime * 2.1 + x * 0.014) * 6;
      ctx.lineTo(x, oceanY + swell);
    }
    ctx.lineTo(worldWidth, worldHeight);
    ctx.lineTo(0, worldHeight);
    ctx.closePath();
    ctx.fill();

    // Rolling white seafoam surf crest
    ctx.strokeStyle = "rgba(220, 246, 248, 0.72)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= worldWidth; x += 60) {
      const swell = Math.sin(animTime * 2.1 + x * 0.014) * 6;
      if (x === 0) ctx.moveTo(x, oceanY + swell);
      else ctx.lineTo(x, oceanY + swell);
    }
    ctx.stroke();

    // Secondary offshore wave ripples
    ctx.strokeStyle = "rgba(148, 224, 232, 0.34)";
    ctx.lineWidth = 2;
    ctx.setLineDash([28, 32]);
    ctx.lineDashOffset = -animTime * 34;
    ctx.beginPath();
    ctx.moveTo(0, oceanY + 38);
    ctx.lineTo(worldWidth, oceanY + 38);
    ctx.moveTo(0, oceanY + 76);
    ctx.lineTo(worldWidth, oceanY + 76);
    ctx.stroke();
    ctx.setLineDash([]);

    // Iridescent marine oil & brine sheen slicks near eastern outfall cove
    for (const slick of coastal.marineSlicks ?? []) {
      const pulse = 1 + Math.sin(animTime * 1.9 + slick.x * 0.01) * 0.07;
      const grad = ctx.createRadialGradient(
        slick.x,
        slick.y,
        6,
        slick.x,
        slick.y,
        slick.radius * pulse
      );
      grad.addColorStop(0, "rgba(188, 128, 206, 0.36)");
      grad.addColorStop(0.55, "rgba(74, 186, 168, 0.25)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(slick.x, slick.y, slick.radius * pulse, slick.radius * 0.48 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderTidalEstuaryCreek(ctx, coastal, worldHorizonY, worldHeight, animTime) {
    const pts = coastal.riverPoints ?? [];
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Muddy mangrove estuary silt banks
    ctx.strokeStyle = "#3b4232";
    ctx.lineWidth = 116;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    // Brackish tidal channel water
    ctx.strokeStyle = "#1a5661";
    ctx.lineWidth = 90;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    ctx.strokeStyle = "#24727d";
    ctx.lineWidth = 60;
    this._tracePolyline(ctx, pts);
    ctx.stroke();

    // Outgoing tidal sheen ribbons
    ctx.strokeStyle = "rgba(148, 224, 212, 0.42)";
    ctx.lineWidth = 6;
    ctx.setLineDash([24, 34]);
    ctx.lineDashOffset = -animTime * 42;
    this._tracePolyline(ctx, pts);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _renderBoardwalkPaths(ctx, boardwalks) {
    if (!boardwalks.length) return;
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    for (const path of boardwalks) {
      if (path.points.length < 2) continue;
      ctx.strokeStyle = "#4d3826";
      ctx.lineWidth = (path.width ?? 44) + 6;
      this._tracePolyline(ctx, path.points);
      ctx.stroke();

      ctx.strokeStyle = "#7d5c3e";
      ctx.lineWidth = path.width ?? 44;
      this._tracePolyline(ctx, path.points);
      ctx.stroke();

      ctx.strokeStyle = "rgba(42, 26, 14, 0.36)";
      ctx.lineWidth = path.width ?? 44;
      ctx.setLineDash([4, 10]);
      this._tracePolyline(ctx, path.points);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _renderCoastalBridgeDeck(ctx, bridge) {
    if (!bridge) return;
    const { x, y, width, height } = bridge;

    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 16, 0.44)";
    ctx.fillRect(x + 6, y + 6, width - 12, height + 6);

    ctx.fillStyle = "#5c4530";
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    const plankW = 13;
    for (let px = x + 6; px < x + width - 10; px += plankW + 4) {
      ctx.fillStyle = px % 2 === 0 ? "#856547" : "#73553b";
      ctx.fillRect(px, y + 6, plankW, height - 12);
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
