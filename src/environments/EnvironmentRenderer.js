import { GAME_CONFIG } from "../core/config.js";
import { BRAND_THEME } from "../core/theme.js";
import { AgriculturalRenderer } from "./AgriculturalRenderer.js";
import { CoastalRenderer } from "./CoastalRenderer.js";
import { EcosystemRenderer } from "./EcosystemRenderer.js";
import { IndustrialRenderer } from "./IndustrialRenderer.js";
import { NatureParkRenderer } from "./NatureParkRenderer.js";
import { ObstacleRenderer } from "./ObstacleRenderer.js";
import { UrbanRenderer } from "./UrbanRenderer.js";

/**
 * Pure Canvas 2D environment renderer supporting large scrollable maps,
 * parallax scenery, Y-sorted obstacles, and fixed screen-space dossier plaques.
 */
export class EnvironmentRenderer {
  constructor({
    obstacleRenderer = new ObstacleRenderer(),
    natureParkRenderer = new NatureParkRenderer(),
    industrialRenderer = new IndustrialRenderer(),
    urbanRenderer = new UrbanRenderer(),
    agriculturalRenderer = new AgriculturalRenderer(),
    coastalRenderer = new CoastalRenderer(),
    ecosystemRenderer = new EcosystemRenderer(),
  } = {}) {
    this.obstacleRenderer = obstacleRenderer;
    this.natureParkRenderer = natureParkRenderer;
    this.industrialRenderer = industrialRenderer;
    this.urbanRenderer = urbanRenderer;
    this.agriculturalRenderer = agriculturalRenderer;
    this.coastalRenderer = coastalRenderer;
    this.ecosystemRenderer = ecosystemRenderer;
    this._cachedVignette = null;
  }

  render(
    ctx,
    levelDefinition,
    {
      time = 0,
      reducedMotion = false,
      camera = null,
      playerController = null,
      explorationSnapshot = null,
      traceSnapshot = null,
      investigationSnapshot = null,
    } = {}
  ) {
    const { canvasWidth, canvasHeight } = GAME_CONFIG;
    const palette = levelDefinition.palette;
    const worldWidth = levelDefinition.mapSize?.width ?? canvasWidth;
    const worldHeight = levelDefinition.mapSize?.height ?? canvasHeight;
    const camX = camera?.x ?? 0;
    const camY = camera?.y ?? 0;
    const worldHorizonY = Math.round(canvasHeight * 0.6);
    const screenHorizonY = worldHorizonY - camY;
    const animTime = reducedMotion ? 0 : time;

    // 1. Parallax Sky & Horizon Scenery (Screen-relative vertical + horizontal parallax)
    const skyHeight = Math.max(0, Math.min(canvasHeight, screenHorizonY));
    if (skyHeight > 0) {
      const skyGradient = ctx.createLinearGradient(0, 0, 0, Math.max(screenHorizonY, 1));
      skyGradient.addColorStop(0, palette.skyTop);
      skyGradient.addColorStop(1, palette.skyBottom);
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, canvasWidth, skyHeight + 2);

      this._renderAnimatedMist(ctx, canvasWidth, screenHorizonY, palette, animTime, camX * 0.15);
      this._renderRidgeLayer(
        ctx,
        canvasWidth,
        screenHorizonY,
        palette.farRidge ?? "#13353d",
        camX * 0.25
      );
      if (levelDefinition.industrialZone) {
        this._renderIndustrialSkyline(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#1b282b",
          camX * 0.45
        );
      } else if (levelDefinition.urbanZone) {
        this._renderCitySkyline(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#17323c",
          camX * 0.45
        );
      } else if (levelDefinition.agriculturalZone) {
        this._renderValleyHorizon(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#1b4a33",
          camX * 0.4
        );
      } else if (levelDefinition.coastalZone) {
        this._renderCoastalHorizon(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#133a44",
          camX * 0.35
        );
      } else if (levelDefinition.ecosystemZone) {
        this._renderEcosystemHorizon(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#143d2c",
          camX * 0.4
        );
      } else {
        this._renderForestTreeline(
          ctx,
          canvasWidth,
          screenHorizonY,
          palette.treeLine ?? "#163b2d",
          camX * 0.45
        );
      }
    }

    // 2. World-space ground, river channel, grid, obstacles, and player
    if (camera) {
      camera.applyTransform(ctx);
    }

    const viewBounds = {
      minX: camX - 220,
      maxX: camX + canvasWidth + 220,
    };

    if (levelDefinition.naturePark) {
      this.natureParkRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        viewBounds
      );
    } else if (levelDefinition.industrialZone) {
      this.industrialRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        explorationSnapshot?.dynamicHazards ?? []
      );
    } else if (levelDefinition.urbanZone) {
      this.urbanRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        explorationSnapshot?.drainageNetwork ?? null
      );
    } else if (levelDefinition.agriculturalZone) {
      this.agriculturalRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        explorationSnapshot?.weather ?? null
      );
    } else if (levelDefinition.coastalZone) {
      this.coastalRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        explorationSnapshot?.tide ?? null
      );
    } else if (levelDefinition.ecosystemZone) {
      this.ecosystemRenderer.renderGroundAndWater(
        ctx,
        levelDefinition,
        worldHorizonY,
        worldWidth,
        worldHeight,
        animTime,
        explorationSnapshot
      );
      if (explorationSnapshot?.drainageNetwork?.enabled) {
        this.urbanRenderer.renderDrainageOverlay(
          ctx,
          explorationSnapshot.drainageNetwork,
          levelDefinition.ecosystemZone.stormDrains ?? [],
          animTime
        );
      }
      if (explorationSnapshot?.tide?.enabled) {
        this.coastalRenderer.renderSpreadingOilSpills(ctx, explorationSnapshot.tide, animTime);
      }
      if (explorationSnapshot?.dynamicHazards?.length) {
        this.industrialRenderer.renderDynamicHazards(
          ctx,
          explorationSnapshot.dynamicHazards,
          animTime
        );
      }
    } else {
      const groundGradient = ctx.createLinearGradient(0, worldHorizonY, 0, worldHeight);
      groundGradient.addColorStop(0, palette.ground);
      groundGradient.addColorStop(1, BRAND_THEME.palette.canopyBlack);
      ctx.fillStyle = groundGradient;
      ctx.fillRect(0, worldHorizonY, worldWidth, worldHeight - worldHorizonY);

      this._renderWaterChannel(ctx, worldWidth, worldHorizonY, palette, animTime);
      this._renderSurveyGrid(ctx, worldWidth, worldHeight);
    }

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, worldHorizonY);
    ctx.lineTo(worldWidth, worldHorizonY);
    ctx.stroke();

    this._renderWorldBoundaryMarkers(ctx, levelDefinition.bounds, palette);
    this._renderPollutionZones(
      ctx,
      explorationSnapshot?.pollutionZones ?? levelDefinition.pollutionZones ?? [],
      animTime,
      viewBounds
    );
    this._renderPollutionTrails(ctx, traceSnapshot?.trails ?? levelDefinition.pollutionTrails ?? [], animTime);
    this._renderSourceIndicators(
      ctx,
      traceSnapshot?.sources ?? levelDefinition.sourceCandidates ?? [],
      animTime,
      viewBounds
    );
    this._renderInvestigationPoints(
      ctx,
      explorationSnapshot?.investigationPoints ?? levelDefinition.investigationPoints ?? [],
      animTime,
      viewBounds
    );
    this._renderWaypointMarker(ctx, explorationSnapshot?.waypoint ?? null, animTime);
    this._renderAmbientMotes(ctx, worldWidth, worldHeight, palette.accent, animTime, reducedMotion);

    // Y-sorted rendering of visible obstacles + detective for 2.5D depth
    this._renderYSortedEntities(
      ctx,
      levelDefinition.obstacles ?? [],
      playerController,
      palette,
      animTime,
      reducedMotion,
      viewBounds
    );

    this._renderScannerPrompt(
      ctx,
      playerController,
      investigationSnapshot?.nearbyPrompt ?? null
    );

    if (camera) {
      camera.restoreTransform(ctx);
    }

    this._renderRainfallOverlay(
      ctx,
      canvasWidth,
      canvasHeight,
      explorationSnapshot?.weather ?? null,
      animTime,
      reducedMotion
    );

    // 3. Soft cached screen vignette + fixed screen-space dossier UI
    if (!this._cachedVignette) {
      const vignette = ctx.createRadialGradient(
        canvasWidth / 2,
        canvasHeight / 2,
        canvasHeight * 0.35,
        canvasWidth / 2,
        canvasHeight / 2,
        canvasWidth * 0.72
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(4, 12, 9, 0.42)");
      this._cachedVignette = vignette;
    }
    ctx.fillStyle = this._cachedVignette;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    this._renderCasePlaque(ctx, levelDefinition, palette);
    this._renderControlHint(ctx, canvasWidth, canvasHeight, palette, camera, playerController);
    this._renderLevelTransitionFade(ctx, canvasWidth, canvasHeight, time, reducedMotion);
  }

  _renderLevelTransitionFade(ctx, width, height, elapsedSeconds, reducedMotion) {
    if (reducedMotion || elapsedSeconds >= 0.45) return;
    const alpha = Math.max(0, 1 - elapsedSeconds / 0.45) * 0.55;
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.fillStyle = `rgba(6, 18, 14, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  _renderYSortedEntities(
    ctx,
    obstacles,
    playerController,
    palette,
    animTime,
    reducedMotion,
    viewBounds = null
  ) {
    const drawList = [];
    const minX = viewBounds?.minX ?? -Infinity;
    const maxX = viewBounds?.maxX ?? Infinity;

    for (const obs of obstacles) {
      if (obs.x + obs.width < minX || obs.x > maxX) continue;
      drawList.push({
        baselineY: obs.type === "manhole" ? -1000 : obs.y + obs.height,
        draw: () => this.obstacleRenderer.render(ctx, obs, palette, animTime, reducedMotion),
      });
    }

    if (playerController) {
      drawList.push({
        baselineY: playerController.y + playerController.height,
        draw: () => playerController.render(ctx, { reducedMotion }),
      });
    }

    drawList.sort((a, b) => a.baselineY - b.baselineY);
    for (const item of drawList) {
      item.draw();
    }
  }

  _renderWorldBoundaryMarkers(ctx, bounds, palette) {
    if (!bounds) return;
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.25;
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      bounds.minX,
      bounds.minY,
      bounds.maxX - bounds.minX,
      bounds.maxY - bounds.minY
    );
    ctx.restore();
  }

  _renderPollutionZones(ctx, zones, time, viewBounds = null) {
    ctx.save();
    const minX = viewBounds?.minX ?? -Infinity;
    const maxX = viewBounds?.maxX ?? Infinity;
    for (const zone of zones) {
      const baseR = zone.radius ?? 96;
      if (zone.x + baseR < minX || zone.x - baseR > maxX) continue;
      const color =
        zone.severity === "high"
          ? BRAND_THEME.palette.rustAlert
          : zone.severity === "elevated"
            ? BRAND_THEME.palette.brassAmber
            : BRAND_THEME.palette.skyBlue;
      const pulse = 1 + 0.06 * Math.sin(time * 2.2 + zone.x * 0.01);
      const radius = (zone.radius ?? 96) * pulse;

      const grad = ctx.createRadialGradient(zone.x, zone.y, 10, zone.x, zone.y, radius);
      grad.addColorStop(0, `${color}44`);
      grad.addColorStop(0.7, `${color}1f`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(zone.x, zone.y, radius, radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(zone.x, zone.y, radius * 0.72, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rising toxic fume bubbles inside elevated & high contamination plumes
      if (time > 0 && (zone.severity === "high" || zone.severity === "elevated")) {
        const bubbleCount = zone.severity === "high" ? 5 : 3;
        for (let b = 0; b < bubbleCount; b += 1) {
          const cycle = ((time * 0.55 + b * 0.21 + zone.x * 0.005) % 1 + 1) % 1;
          const bx = zone.x + Math.sin(b * 2.1 + zone.y) * radius * 0.42;
          const by = zone.y - cycle * 32;
          ctx.fillStyle = color;
          ctx.globalAlpha = (1 - cycle) * 0.48;
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + (1 - cycle) * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _renderPollutionTrails(ctx, trails, time) {
    ctx.save();
    for (const trail of trails) {
      const nodes = trail.nodes ?? [];
      if (nodes.length === 0) continue;

      const anyTraced = nodes.some((n) => n.traced);
      const lineColor = !anyTraced
        ? "rgba(137, 194, 217, 0.36)"
        : trail.isTrueSource
          ? "rgba(217, 155, 56, 0.72)"
          : "rgba(118, 147, 132, 0.38)";

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = anyTraced && trail.isTrueSource ? 3.2 : 2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      nodes.forEach((node, idx) => {
        if (idx === 0) ctx.moveTo(node.x, node.y);
        else ctx.lineTo(node.x, node.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Traveling flow pulse orb along interconnected trail segments
      if (time > 0 && nodes.length >= 2) {
        const segCount = nodes.length - 1;
        const tRaw = (time * 0.45) % segCount;
        const segIdx = Math.floor(tRaw);
        const segFrac = tRaw - segIdx;
        const a = nodes[segIdx];
        const b = nodes[segIdx + 1];
        if (a && b) {
          const px = a.x + (b.x - a.x) * segFrac;
          const py = a.y + (b.y - a.y) * segFrac;
          ctx.fillStyle = trail.isTrueSource ? BRAND_THEME.palette.brassAmber : BRAND_THEME.palette.mistBlue;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const node of nodes) {
        const ringColor = !node.traced
          ? BRAND_THEME.palette.mistBlue
          : trail.isTrueSource
            ? BRAND_THEME.palette.brassAmber
            : BRAND_THEME.palette.sageMuted;

        ctx.fillStyle = "rgba(9, 24, 18, 0.8)";
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.traced ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (node.traced) {
          ctx.fillStyle = ringColor;
          ctx.font = `700 10px ${BRAND_THEME.typography.mono}`;
          ctx.textAlign = "center";
          ctx.fillText(`${node.concentration}`, node.x, node.y - 12);
        }
      }
    }
    ctx.restore();
  }

  _renderSourceIndicators(ctx, sources, time, viewBounds = null) {
    ctx.save();
    const minX = viewBounds?.minX ?? -Infinity;
    const maxX = viewBounds?.maxX ?? Infinity;
    for (const src of sources) {
      if (src.x + 80 < minX || src.x - 80 > maxX) continue;
      const status = src.status ?? "unverified";
      const ringColor =
        status === "confirmed"
          ? BRAND_THEME.palette.rustAlert
          : status === "false_lead"
            ? BRAND_THEME.palette.sageMuted
            : BRAND_THEME.palette.brassAmber;

      const pulse = 18 + Math.sin(time * 3.2) * 3;
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(src.x, src.y + 4, pulse, pulse * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(9, 24, 18, 0.88)";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(src.x - 52, src.y - 36, 104, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ringColor;
      ctx.font = `700 10px ${BRAND_THEME.typography.mono}`;
      ctx.textAlign = "center";
      const tag =
        status === "confirmed"
          ? "CONFIRMED SRC"
          : status === "false_lead"
            ? "FALSE LEAD"
            : "SOURCE?";
      ctx.fillText(tag, src.x, src.y - 21);
    }
    ctx.restore();
  }

  _renderScannerPrompt(ctx, playerController, nearbyPrompt) {
    if (!playerController || !nearbyPrompt) return;
    ctx.save();
    const label = nearbyPrompt.promptText ?? `[E] Inspect: ${nearbyPrompt.label}`;
    const boxW = Math.max(180, label.length * 6.9 + 24);
    const px = playerController.x + playerController.width / 2;
    const py = playerController.y - 24;

    const borderColor =
      nearbyPrompt.kind === "clue"
        ? BRAND_THEME.palette.brassAmber
        : nearbyPrompt.kind === "object"
          ? BRAND_THEME.palette.mistBlue
          : BRAND_THEME.palette.mossBright;

    ctx.fillStyle = "rgba(9, 24, 18, 0.92)";
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px - boxW / 2, py - 14, boxW, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BRAND_THEME.palette.creamText;
    ctx.font = `700 11px ${BRAND_THEME.typography.mono}`;
    ctx.textAlign = "center";
    ctx.fillText(label, px, py + 2);
    ctx.restore();
  }

  _renderInvestigationPoints(ctx, points, time, viewBounds = null) {
    ctx.save();
    const minX = viewBounds?.minX ?? -Infinity;
    const maxX = viewBounds?.maxX ?? Infinity;
    for (const pt of points) {
      if (pt.x + 60 < minX || pt.x - 60 > maxX) continue;
      const collected = Boolean(pt.inspected);
      const bob = collected ? 0 : Math.sin(time * 3 + pt.x * 0.02) * 3;
      const border = collected ? BRAND_THEME.palette.mossBright : BRAND_THEME.palette.mistBlue;
      const core = collected ? BRAND_THEME.palette.sprout : BRAND_THEME.palette.brassAmber;

      ctx.fillStyle = collected ? "rgba(27, 67, 50, 0.85)" : "rgba(9, 24, 18, 0.78)";
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - 14 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.font = `700 11px ${BRAND_THEME.typography.mono}`;
      ctx.textAlign = "center";
      ctx.fillText(collected ? "✓" : "?", pt.x, pt.y - 10 + bob);
    }
    ctx.restore();
  }

  _renderWaypointMarker(ctx, waypoint, time) {
    if (!waypoint) return;
    ctx.save();
    const pulse = 12 + Math.sin(time * 4) * 3;
    ctx.strokeStyle = BRAND_THEME.palette.mossBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(waypoint.x, waypoint.y, pulse * 1.4, pulse * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = BRAND_THEME.palette.sprout;
    ctx.beginPath();
    ctx.moveTo(waypoint.x, waypoint.y - 4);
    ctx.lineTo(waypoint.x - 7, waypoint.y - 22);
    ctx.lineTo(waypoint.x + 7, waypoint.y - 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderAnimatedMist(ctx, width, horizonY, palette, time, parallaxX = 0) {
    const mistGradient = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 24);
    mistGradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    mistGradient.addColorStop(1, palette.horizonMist ?? "rgba(137, 194, 217, 0.16)");
    ctx.fillStyle = mistGradient;
    ctx.fillRect(0, horizonY - 120, width, 144);

    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const bandWidth = 420;
      const rawX = (i * 440 + time * (12 + i * 5) - parallaxX) % (width + bandWidth);
      const x = (rawX < 0 ? rawX + width + bandWidth : rawX) - bandWidth;
      const y = horizonY - 85 + i * 28;
      const puff = ctx.createRadialGradient(
        x + bandWidth / 2,
        y,
        8,
        x + bandWidth / 2,
        y,
        bandWidth / 2
      );
      puff.addColorStop(0, palette.horizonMist ?? "rgba(137, 194, 217, 0.14)");
      puff.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = puff;
      ctx.fillRect(x, y - 34, bandWidth, 68);
    }
    ctx.restore();
  }

  _renderWaterChannel(ctx, width, horizonY, palette, time) {
    ctx.save();
    ctx.fillStyle = palette.waterTint ?? BRAND_THEME.palette.riverBlue;
    ctx.globalAlpha = 0.26;
    ctx.fillRect(0, horizonY + 18, width, 44);

    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 2; row += 1) {
      const y = horizonY + 30 + row * 18;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 64) {
        const wave = Math.sin(x * 0.018 + time * (1.5 + row * 0.4) + row) * 2.5;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderAmbientMotes(ctx, width, height, accent, time, reducedMotion) {
    ctx.save();
    ctx.fillStyle = accent;
    for (let i = 0; i < 28; i += 1) {
      const baseX = (i * 113) % width;
      const baseY = (i * 71) % Math.round(height * 0.9);
      const x = reducedMotion ? baseX : (baseX + time * (7 + (i % 4) * 3)) % width;
      const y = reducedMotion ? baseY : baseY + Math.sin(time * 1.6 + i) * 10;
      const alpha = reducedMotion ? 0.25 : 0.2 + 0.3 * Math.abs(Math.sin(time * 1.3 + i));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderRidgeLayer(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    ctx.fillStyle = color;
    const span = 1280;
    const shift = -(parallaxX % span);
    for (let tile = 0; tile <= 1; tile += 1) {
      const ox = shift + tile * span;
      ctx.beginPath();
      ctx.moveTo(ox, horizonY);
      const peaks = [
        [0, -42],
        [180, -88],
        [360, -52],
        [560, -108],
        [780, -64],
        [980, -96],
        [1160, -54],
        [span, -42],
      ];
      for (const [px, offset] of peaks) {
        ctx.lineTo(ox + px, horizonY + offset);
      }
      ctx.lineTo(ox + span, horizonY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderForestTreeline(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    ctx.fillStyle = color;
    const step = 36;
    const offset = -(parallaxX % step);
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = offset - step; x <= width + step * 2; x += step) {
      const worldIndex = Math.round((x + parallaxX) / step);
      const height = 22 + (Math.abs(worldIndex * 17) % 34);
      ctx.lineTo(x - step / 2, horizonY);
      ctx.lineTo(x, horizonY - height);
      ctx.lineTo(x + step / 2, horizonY);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderIndustrialSkyline(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    ctx.fillStyle = color;
    const blockSpan = 160;
    const offset = -(parallaxX % blockSpan);
    for (let x = offset - blockSpan; x <= width + blockSpan; x += blockSpan) {
      // Sawtooth factory hall silhouette
      ctx.beginPath();
      ctx.moveTo(x, horizonY);
      ctx.lineTo(x, horizonY - 34);
      ctx.lineTo(x + 40, horizonY - 52);
      ctx.lineTo(x + 40, horizonY - 34);
      ctx.lineTo(x + 82, horizonY - 52);
      ctx.lineTo(x + 82, horizonY - 28);
      ctx.lineTo(x + 124, horizonY - 28);
      ctx.lineTo(x + 124, horizonY);
      ctx.closePath();
      ctx.fill();

      // Skyline smokestack pair
      ctx.fillRect(x + 96, horizonY - 78, 12, 50);
      ctx.fillRect(x + 132, horizonY - 64, 10, 64);
    }
    ctx.restore();
  }

  _renderEcosystemHorizon(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    const span = 520;
    const offset = -(parallaxX % span);
    for (let ox = offset - span; ox <= width + span; ox += span) {
      ctx.fillStyle = color;
      // Forest & farm ridge -> sawtooth factory + smokestack -> city towers -> lighthouse
      ctx.beginPath();
      ctx.moveTo(ox, horizonY);
      ctx.lineTo(ox + 45, horizonY - 40);
      ctx.lineTo(ox + 90, horizonY - 12);
      ctx.lineTo(ox + 150, horizonY - 34);
      ctx.lineTo(ox + 210, horizonY);
      ctx.closePath();
      ctx.fill();

      // Distant farm silo & industrial stack
      ctx.fillRect(ox + 160, horizonY - 44, 14, 44);
      ctx.fillRect(ox + 245, horizonY - 70, 12, 70);
      ctx.fillRect(ox + 265, horizonY - 44, 48, 44);

      // Urban skyline block
      ctx.fillRect(ox + 335, horizonY - 82, 34, 82);
      ctx.fillRect(ox + 375, horizonY - 58, 30, 58);

      // Coastal lighthouse beacon
      ctx.fillRect(ox + 455, horizonY - 56, 12, 56);
      ctx.fillStyle = "rgba(242, 193, 90, 0.45)";
      ctx.beginPath();
      ctx.arc(ox + 461, horizonY - 60, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderCitySkyline(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    const span = 240;
    const offset = -(parallaxX % span);
    const towers = [
      { dx: 4, w: 42, h: 74 },
      { dx: 52, w: 54, h: 108 },
      { dx: 112, w: 38, h: 64 },
      { dx: 156, w: 62, h: 94 },
    ];
    for (let ox = offset - span; ox <= width + span; ox += span) {
      for (const t of towers) {
        ctx.fillStyle = color;
        ctx.fillRect(ox + t.dx, horizonY - t.h, t.w, t.h);
        ctx.fillStyle = "rgba(137, 214, 224, 0.22)";
        for (let wy = horizonY - t.h + 10; wy < horizonY - 12; wy += 12) {
          for (let wx = ox + t.dx + 6; wx < ox + t.dx + t.w - 8; wx += 11) {
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }
    }
    ctx.restore();
  }

  _renderRainfallOverlay(ctx, canvasWidth, canvasHeight, weather, animTime, reducedMotion) {
    const intensity = weather?.enabled ? weather.rainIntensity ?? 0 : 0;
    if (intensity <= 0.02) return;

    ctx.save();
    // Subtle rainstorm overcast wash & storm cloud ceiling haze
    ctx.fillStyle = `rgba(12, 28, 34, ${0.06 + intensity * 0.14})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    if (intensity >= 0.4) {
      const stormHaze = ctx.createLinearGradient(0, 0, 0, Math.round(canvasHeight * 0.42));
      stormHaze.addColorStop(0, `rgba(10, 24, 30, ${(0.34 * intensity).toFixed(3)})`);
      stormHaze.addColorStop(1, "rgba(10, 24, 30, 0)");
      ctx.fillStyle = stormHaze;
      ctx.fillRect(0, 0, canvasWidth, Math.round(canvasHeight * 0.42));
    }

    const dropCount = reducedMotion ? Math.round(45 * intensity) : Math.round(135 * intensity);
    const fallOffset = reducedMotion ? 0 : animTime * (480 + intensity * 260);
    const driftOffset = reducedMotion ? 0 : animTime * 115;

    ctx.strokeStyle = `rgba(176, 224, 240, ${0.22 + intensity * 0.28})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < dropCount; i += 1) {
      const seedX = (i * 97 + (i % 7) * 53) % canvasWidth;
      const seedY = (i * 151 + (i % 11) * 41) % canvasHeight;
      const x = (seedX - (driftOffset % canvasWidth) + canvasWidth) % canvasWidth;
      const y = (seedY + (fallOffset % canvasHeight)) % canvasHeight;
      const len = 12 + (i % 4) * 4 + intensity * 8;
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.22, y + len);
    }
    ctx.stroke();

    // Subtle puddle splash rings in the lower half of viewport
    if (!reducedMotion && intensity >= 0.45) {
      const splashCount = Math.round(18 * intensity);
      ctx.strokeStyle = `rgba(168, 228, 232, ${0.18 * intensity})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < splashCount; i += 1) {
        const phase = (animTime * 2.2 + i * 0.37) % 1;
        const sx = 60 + ((i * 183) % (canvasWidth - 120));
        const sy = Math.round(canvasHeight * 0.62) + ((i * 71) % Math.round(canvasHeight * 0.34));
        ctx.beginPath();
        ctx.ellipse(sx, sy, 3 + phase * 10, 1.5 + phase * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderCoastalHorizon(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    const span = 340;
    const offset = -(parallaxX % span);
    for (let ox = offset - span; ox <= width + span; ox += span) {
      // Distant coastal headland bluff
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ox, horizonY);
      ctx.quadraticCurveTo(ox + span * 0.35, horizonY - 38, ox + span * 0.72, horizonY);
      ctx.closePath();
      ctx.fill();

      // Coastal lighthouse tower silhouette on headland
      ctx.fillStyle = "rgba(21, 56, 66, 0.92)";
      ctx.fillRect(ox + 104, horizonY - 58, 12, 34);
      ctx.fillStyle = "rgba(242, 193, 90, 0.52)";
      ctx.beginPath();
      ctx.arc(ox + 110, horizonY - 61, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(242, 193, 90, 0.14)";
      ctx.beginPath();
      ctx.moveTo(ox + 110, horizonY - 61);
      ctx.lineTo(ox + 210, horizonY - 76);
      ctx.lineTo(ox + 210, horizonY - 46);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderValleyHorizon(ctx, width, horizonY, color, parallaxX = 0) {
    ctx.save();
    const span = 280;
    const offset = -(parallaxX % span);
    for (let ox = offset - span; ox <= width + span; ox += span) {
      // Rolling orchard hills
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ox, horizonY);
      ctx.quadraticCurveTo(ox + span * 0.5, horizonY - 46, ox + span, horizonY);
      ctx.closePath();
      ctx.fill();

      // Distant farm silo & barn ridge silhouette
      ctx.fillStyle = "rgba(18, 52, 34, 0.9)";
      ctx.fillRect(ox + 92, horizonY - 44, 14, 44);
      ctx.beginPath();
      ctx.arc(ox + 99, horizonY - 44, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(ox + 110, horizonY - 26, 32, 26);

      // Distant farm windmill tower
      ctx.strokeStyle = "rgba(149, 213, 178, 0.25)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox + 216, horizonY);
      ctx.lineTo(ox + 224, horizonY - 42);
      ctx.lineTo(ox + 232, horizonY);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderSurveyGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = "rgba(149, 213, 178, 0.05)";
    ctx.lineWidth = 1;
    const gridSize = 64;
    for (let x = gridSize; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = gridSize; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderCasePlaque(ctx, levelDefinition, palette) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 26, 20, 0.84)";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(30, 26, 560, 102, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BRAND_THEME.palette.mossBright;
    ctx.beginPath();
    ctx.roundRect(42, 38, 4, 78, 2);
    ctx.fill();

    ctx.fillStyle = palette.accent;
    ctx.font = `700 12px ${BRAND_THEME.typography.mono}`;
    ctx.fillText(
      `CASE ${String(levelDefinition.number).padStart(2, "0")} / 06  •  ${levelDefinition.biome.toUpperCase()}`,
      58,
      56
    );

    ctx.fillStyle = BRAND_THEME.palette.creamText;
    ctx.font = `700 24px ${BRAND_THEME.typography.display}`;
    ctx.fillText(levelDefinition.title, 58, 88);

    ctx.fillStyle = BRAND_THEME.palette.sageMuted;
    ctx.font = `13px ${BRAND_THEME.typography.body}`;
    ctx.fillText(levelDefinition.summary, 58, 112);
    ctx.restore();
  }

  _renderControlHint(ctx, width, height, palette, camera, playerController) {
    ctx.save();
    const posText = playerController
      ? `POS ${Math.round(playerController.x)},${Math.round(playerController.y)}`
      : "";
    const camText = camera
      ? `CAM ${Math.round(camera.x)},${Math.round(camera.y)}`
      : "";
    const label = posText
      ? `${posText} • ${camText} • WASD • E: SCAN • M: MAP`
      : "WASD: MOVE • E: SCAN • M: MAP";

    const boxW = Math.max(220, label.length * 7.4 + 28);
    ctx.fillStyle = "rgba(10, 26, 20, 0.78)";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(width - boxW - 28, height - 46, boxW, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BRAND_THEME.palette.sageMuted;
    ctx.font = `600 11px ${BRAND_THEME.typography.mono}`;
    ctx.textAlign = "center";
    ctx.fillText(label, width - boxW / 2 - 28, height - 28);
    ctx.restore();
  }
}
