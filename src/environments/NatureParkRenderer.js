/**
 * Pure Canvas 2D biome renderer for Level 1 (Whispering Creek Nature Park):
 * sunlit meadow grass, park footpaths, wildflowers, flowing creek & winding river,
 * cascade waterfall, reeds, and walkable timber footbridge.
 */
export class NatureParkRenderer {
  renderGroundAndWater(
    ctx,
    levelDefinition,
    worldHorizonY,
    worldWidth,
    worldHeight,
    animTime,
    viewBounds = null
  ) {
    const park = levelDefinition.naturePark;
    if (!park) return;

    this._renderMeadowGrass(ctx, worldHorizonY, worldWidth, worldHeight, park, animTime);
    this._renderFootpaths(ctx, park.paths ?? []);
    this._renderGrassTuftsAndFlowers(ctx, worldHorizonY, worldWidth, worldHeight, park, animTime, viewBounds);
    this._renderWaterAndCascade(ctx, levelDefinition, park, worldHorizonY, worldWidth, worldHeight, animTime);
    this._renderBridgeDeck(ctx, park.bridge);
  }

  _renderMeadowGrass(ctx, worldHorizonY, worldWidth, worldHeight, park) {
    const grassGrad = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
    grassGrad.addColorStop(0, "#245c3d");
    grassGrad.addColorStop(0.45, "#1b4a31");
    grassGrad.addColorStop(1, "#123222");
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

    ctx.save();
    for (const clearing of park.meadows ?? []) {
      const grad = ctx.createRadialGradient(
        clearing.x,
        clearing.y,
        12,
        clearing.x,
        clearing.y,
        clearing.radius
      );
      grad.addColorStop(0, "rgba(116, 204, 128, 0.24)");
      grad.addColorStop(0.65, "rgba(74, 158, 96, 0.11)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(clearing.x, clearing.y, clearing.radius, clearing.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderFootpaths(ctx, paths) {
    if (!paths.length) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const points of paths) {
      if (points.length < 2) continue;
      // Soft mossy trail verge
      ctx.strokeStyle = "rgba(38, 68, 42, 0.55)";
      ctx.lineWidth = 48;
      this._traceSmoothPolyline(ctx, points);
      ctx.stroke();

      // Packed gravel-earth path
      ctx.strokeStyle = "rgba(136, 114, 82, 0.56)";
      ctx.lineWidth = 36;
      this._traceSmoothPolyline(ctx, points);
      ctx.stroke();

      // Sunlit center pebbles track
      ctx.strokeStyle = "rgba(179, 154, 114, 0.36)";
      ctx.lineWidth = 18;
      this._traceSmoothPolyline(ctx, points);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderGrassTuftsAndFlowers(
    ctx,
    worldHorizonY,
    worldWidth,
    worldHeight,
    park,
    animTime,
    viewBounds = null
  ) {
    ctx.save();
    const riverX = park.waterfallX ?? 1140;
    const minX = viewBounds?.minX ?? -Infinity;
    const maxX = viewBounds?.maxX ?? Infinity;
    for (let i = 0; i < 120; i += 1) {
      const x = 40 + ((i * 197 + (i % 5) * 31) % (worldWidth - 80));
      if (x < minX || x > maxX) continue;
      const y = worldHorizonY + 62 + ((i * 89 + (i % 7) * 23) % (worldHeight - worldHorizonY - 78));
      // Keep tufts off the river crossing band
      if (Math.abs(x - riverX) < 76) continue;

      const sway = Math.sin(animTime * 2.1 + x * 0.03) * 2.2;
      ctx.strokeStyle = i % 3 === 0 ? "#4fae74" : "#3a8f5b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 3, y);
      ctx.lineTo(x - 5 + sway, y - 8);
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway * 1.1, y - 10);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 5 + sway * 0.9, y - 7);
      ctx.stroke();

      if (i % 4 === 0) {
        const colors = ["#f4d35e", "#9ad1f5", "#f6f8ed"];
        ctx.fillStyle = colors[(i / 4) % colors.length | 0];
        ctx.beginPath();
        ctx.arc(x + sway * 0.6, y - 8, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _renderWaterAndCascade(ctx, levelDefinition, park, worldHorizonY, worldWidth, worldHeight, animTime) {
    const creekTop = worldHorizonY + 4;
    const creekH = 44;
    const dyeStartX = 1380;

    ctx.save();
    // 1. North Creek bed & water
    ctx.fillStyle = "#3f5b4a";
    ctx.fillRect(0, creekTop - 4, worldWidth, creekH + 8);

    const creekGrad = ctx.createLinearGradient(0, creekTop, worldWidth, creekTop);
    creekGrad.addColorStop(0, "#2f95b8");
    creekGrad.addColorStop(0.52, "#35a4c9");
    creekGrad.addColorStop(0.75, "#3379a6");
    creekGrad.addColorStop(1, "#295488");
    ctx.fillStyle = creekGrad;
    ctx.fillRect(0, creekTop, worldWidth, creekH);

    // Downstream chemical dye sheen east of dyeStartX
    const dyeGrad = ctx.createLinearGradient(dyeStartX, creekTop, worldWidth, creekTop);
    dyeGrad.addColorStop(0, "rgba(72, 169, 214, 0)");
    dyeGrad.addColorStop(1, "rgba(111, 86, 204, 0.34)");
    ctx.fillStyle = dyeGrad;
    ctx.fillRect(dyeStartX, creekTop, worldWidth - dyeStartX, creekH);

    // Creek ripples
    ctx.strokeStyle = "rgba(218, 245, 255, 0.42)";
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 2; row += 1) {
      const ry = creekTop + 13 + row * 18;
      ctx.beginPath();
      for (let x = 0; x <= worldWidth; x += 56) {
        const wave = Math.sin(x * 0.02 + animTime * (2.2 + row * 0.4) + row) * 2.2;
        if (x === 0) ctx.moveTo(x, ry + wave);
        else ctx.lineTo(x, ry + wave);
      }
      ctx.stroke();
    }

    // 2. Winding South-Branch River flowing through park center
    const riverPoints = park.riverPoints ?? [
      { x: 1138, y: creekTop + 26 },
      { x: 1112, y: 560 },
      { x: 1152, y: 690 },
      { x: 1196, y: 830 },
      { x: 1178, y: worldHeight + 12 },
    ];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const passes = [
      { width: 122, color: "rgba(67, 94, 68, 0.85)" },
      { width: 106, color: "#4e6d5b" },
      { width: 92, color: "#2b8eb3" },
      { width: 66, color: "#3caed1" },
    ];
    for (const pass of passes) {
      ctx.strokeStyle = pass.color;
      ctx.lineWidth = pass.width;
      this._traceSmoothPolyline(ctx, riverPoints);
      ctx.stroke();
    }

    // Animated downstream shimmer lines in the winding river
    ctx.strokeStyle = "rgba(224, 249, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -animTime * 42;
    this._traceSmoothPolyline(ctx, riverPoints);
    ctx.stroke();
    ctx.setLineDash([]);

    // Sunlit flowing water glint droplets along creek & river
    ctx.fillStyle = "rgba(224, 250, 255, 0.65)";
    for (let i = 0; i < 12; i += 1) {
      const gx = ((i * 210 + animTime * 54) % (worldWidth - 60)) + 30;
      const gy = creekTop + 10 + (i % 3) * 11 + Math.sin(animTime * 3 + i) * 1.6;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 5, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Organic rocky cliff cascade waterfall at horizon into plunge pool
    const wfX = park.waterfallX ?? 1138;
    ctx.fillStyle = "#314842";
    ctx.beginPath();
    ctx.moveTo(wfX - 42, worldHorizonY + 4);
    ctx.lineTo(wfX - 30, worldHorizonY - 34);
    ctx.lineTo(wfX + 30, worldHorizonY - 34);
    ctx.lineTo(wfX + 42, worldHorizonY + 4);
    ctx.closePath();
    ctx.fill();

    const wfGrad = ctx.createLinearGradient(wfX, worldHorizonY - 28, wfX, creekTop + 26);
    wfGrad.addColorStop(0, "#a8e6f7");
    wfGrad.addColorStop(0.55, "#4ab7d9");
    wfGrad.addColorStop(1, "rgba(225, 250, 255, 0.85)");
    ctx.fillStyle = wfGrad;
    ctx.beginPath();
    ctx.moveTo(wfX - 18, worldHorizonY - 28);
    ctx.lineTo(wfX + 18, worldHorizonY - 28);
    ctx.lineTo(wfX + 24, creekTop + 22);
    ctx.lineTo(wfX - 24, creekTop + 22);
    ctx.closePath();
    ctx.fill();

    // Animated falling whitewater streaks inside the cascade
    ctx.strokeStyle = "rgba(240, 252, 255, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -animTime * 48;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(wfX + dx, worldHorizonY - 24);
      ctx.lineTo(wfX + dx * 1.2, creekTop + 18);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Plunge pool foam rings & soft spray puffs
    const foamPulse = 22 + Math.sin(animTime * 3.4) * 4;
    ctx.fillStyle = "rgba(230, 250, 255, 0.28)";
    ctx.beginPath();
    ctx.ellipse(wfX, creekTop + 20, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(235, 252, 255, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wfX, creekTop + 22, foamPulse * 1.4, foamPulse * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Riverbank reeds & lily pads
    const reedSpots = [
      [1086, 520], [1082, 595], [1206, 540], [1214, 780], [1124, 825], [1128, 905],
      [215, creekTop + 38], [520, creekTop + 40], [875, creekTop + 38],
    ];
    for (const [rx, ry] of reedSpots) {
      const sway = Math.sin(animTime * 2 + rx * 0.05) * 2.5;
      ctx.strokeStyle = "#488f5b";
      ctx.lineWidth = 2;
      for (let b = -1; b <= 1; b += 1) {
        ctx.beginPath();
        ctx.moveTo(rx + b * 4, ry + 6);
        ctx.lineTo(rx + b * 5 + sway, ry - 12);
        ctx.stroke();
      }
      ctx.fillStyle = "#5c3b24";
      ctx.beginPath();
      ctx.ellipse(rx + sway * 0.8, ry - 11, 2.2, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const lilyPads = [[1132, 550], [1166, 790], [1152, 868]];
    for (const [lx, ly] of lilyPads) {
      ctx.fillStyle = "#449c62";
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0.25, Math.PI * 1.85);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderBridgeDeck(ctx, bridge) {
    if (!bridge) return;
    const { x, y, width, height } = bridge;

    ctx.save();
    // Water shadow beneath bridge
    ctx.fillStyle = "rgba(4, 18, 24, 0.36)";
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 10, width - 16, height, 6);
    ctx.fill();

    // Stone bank abutments on left & right approaches
    ctx.fillStyle = "#4f625c";
    ctx.strokeStyle = "#293632";
    ctx.lineWidth = 1.6;
    ctx.fillRect(x - 10, y + 4, 22, height - 8);
    ctx.strokeRect(x - 10, y + 4, 22, height - 8);
    ctx.fillRect(x + width - 12, y + 4, 22, height - 8);
    ctx.strokeRect(x + width - 12, y + 4, 22, height - 8);

    // Timber walkway deck
    ctx.fillStyle = "#7a5332";
    ctx.strokeStyle = "#3b2514";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 6, width - 8, height - 12, 4);
    ctx.fill();
    ctx.stroke();

    // Plank seams across deck
    const plankStep = 14;
    for (let px = x + 12; px < x + width - 10; px += plankStep) {
      ctx.fillStyle = ((px / plankStep) | 0) % 2 === 0 ? "rgba(150, 108, 69, 0.42)" : "rgba(54, 34, 18, 0.16)";
      ctx.fillRect(px, y + 8, plankStep - 2, height - 16);
      ctx.strokeStyle = "rgba(38, 22, 10, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, y + 8);
      ctx.lineTo(px, y + height - 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  _traceSmoothPolyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
}
