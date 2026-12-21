import { BRAND_THEME } from "../core/theme.js";

/**
 * Pure Canvas 2D renderer for trees, buildings, walls, bridge rails, rocks, and park props.
 */
export class ObstacleRenderer {
  render(ctx, obstacle, palette, time = 0, reducedMotion = false) {
    const animTime = reducedMotion ? 0 : time;
    switch (obstacle.type) {
      case "tree":
        this._renderTree(ctx, obstacle, palette, animTime);
        break;
      case "building":
        this._renderBuilding(ctx, obstacle, palette);
        break;
      case "wall":
        this._renderWall(ctx, obstacle, palette);
        break;
      case "chimney":
        this._renderChimney(ctx, obstacle, palette, animTime);
        break;
      case "drain-pipe":
        this._renderDrainPipe(ctx, obstacle, palette, animTime);
        break;
      case "manhole":
        this._renderManhole(ctx, obstacle);
        break;
      case "bridge-rail":
        this._renderBridgeRail(ctx, obstacle, palette);
        break;
      case "water-barrier":
        break;
      default:
        this._renderPropObstacle(ctx, obstacle, palette);
        break;
    }
  }

  _renderTree(ctx, tree, palette, animTime = 0) {
    const cx = tree.x + tree.width / 2;
    const baseY = tree.y + tree.height;
    const scale = tree.width / 76;
    const swayAngle = animTime > 0 ? Math.sin(animTime * 1.45 + tree.x * 0.02) * 0.026 : 0;

    ctx.save();
    // Soft canopy cast shadow
    ctx.fillStyle = "rgba(4, 14, 10, 0.4)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, 28 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle wind pivot from tree trunk base
    if (swayAngle !== 0) {
      ctx.translate(cx, baseY - 6 * scale);
      ctx.rotate(swayAngle);
      ctx.translate(-cx, -(baseY - 6 * scale));
    }

    // Trunk & root flare
    ctx.fillStyle = "#4d3524";
    ctx.fillRect(cx - 7 * scale, baseY - 38 * scale, 14 * scale, 36 * scale);
    ctx.fillStyle = "#694932";
    ctx.fillRect(cx - 4 * scale, baseY - 36 * scale, 4 * scale, 32 * scale);

    if (tree.variant === "oak") {
      const lobes = [
        { dx: -16 * scale, dy: -66 * scale, rx: 22 * scale, ry: 20 * scale, color: "#1c573c" },
        { dx: 16 * scale, dy: -64 * scale, rx: 21 * scale, ry: 19 * scale, color: "#1b5239" },
        { dx: 0, dy: -82 * scale, rx: 25 * scale, ry: 22 * scale, color: "#287350" },
        { dx: -6 * scale, dy: -87 * scale, rx: 14 * scale, ry: 12 * scale, color: "#449b6c" },
      ];
      for (const lobe of lobes) {
        ctx.fillStyle = lobe.color;
        ctx.strokeStyle = "rgba(149, 213, 178, 0.32)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx + lobe.dx, baseY + lobe.dy, lobe.rx, lobe.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (tree.variant === "willow") {
      ctx.fillStyle = "#266850";
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 76 * scale, 30 * scale, 22 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cascading willow fronds
      ctx.strokeStyle = "#52a881";
      ctx.lineWidth = 2.4 * scale;
      for (let i = -3; i <= 3; i += 1) {
        const fx = cx + i * 7.5 * scale;
        const drop = (32 + (2 - Math.abs(i)) * 6) * scale;
        ctx.beginPath();
        ctx.moveTo(fx, baseY - 82 * scale);
        ctx.quadraticCurveTo(fx + i * 2, baseY - 58 * scale, fx + i * 1.4, baseY - 78 * scale + drop);
        ctx.stroke();
      }
      ctx.fillStyle = "#6bc497";
      ctx.beginPath();
      ctx.ellipse(cx - 5 * scale, baseY - 86 * scale, 15 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (tree.variant === "mangrove") {
      // Shallow tidewater root ripple ring
      ctx.strokeStyle = "rgba(114, 214, 207, 0.34)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 4 * scale, 32 * scale, 9 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Arching coastal mangrove aerial prop-roots (stilt roots)
      ctx.strokeStyle = "#5c422c";
      ctx.lineWidth = 3.2 * scale;
      for (const offset of [-22, -13, -4, 5, 14, 22]) {
        ctx.beginPath();
        ctx.moveTo(cx + offset * 0.25 * scale, baseY - 48 * scale);
        ctx.quadraticCurveTo(
          cx + offset * 0.85 * scale,
          baseY - 30 * scale,
          cx + offset * scale,
          baseY - 4 * scale
        );
        ctx.stroke();
      }

      // Salt-marsh mangrove foliage lobes
      const lobes = [
        { dx: -16 * scale, dy: -62 * scale, rx: 20 * scale, ry: 17 * scale, color: "#195e47" },
        { dx: 16 * scale, dy: -60 * scale, rx: 20 * scale, ry: 16 * scale, color: "#1b664c" },
        { dx: 0, dy: -76 * scale, rx: 24 * scale, ry: 20 * scale, color: "#287e5d" },
        { dx: -6 * scale, dy: -82 * scale, rx: 13 * scale, ry: 10 * scale, color: "#43a47d" },
      ];
      for (const lobe of lobes) {
        ctx.fillStyle = lobe.color;
        ctx.strokeStyle = "rgba(114, 214, 207, 0.32)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx + lobe.dx, baseY + lobe.dy, lobe.rx, lobe.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Pine conifer tiers
    const tiers = [
      { topY: tree.y + 34 * scale, halfW: 34 * scale, h: 46 * scale, color: "#174634" },
      { topY: tree.y + 16 * scale, halfW: 27 * scale, h: 40 * scale, color: "#1f5c43" },
      { topY: tree.y, halfW: 20 * scale, h: 34 * scale, color: "#2d7a59" },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = tier.color;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, tier.topY);
      ctx.lineTo(cx + tier.halfW, tier.topY + tier.h);
      ctx.lineTo(cx - tier.halfW, tier.topY + tier.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderBuilding(ctx, building, palette) {
    const { x, y, width, height } = building;
    const roofH = Math.round(height * 0.42);
    const wallY = y + roofH - 6;
    const wallH = height - roofH + 6;

    ctx.save();
    // Ground shadow
    ctx.fillStyle = "rgba(4, 12, 9, 0.45)";
    ctx.fillRect(x + 8, y + height - 6, width - 6, 12);

    // Main wall facade
    ctx.fillStyle = "#183029";
    ctx.strokeStyle = BRAND_THEME.palette.barkBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 4, wallY, width - 8, wallH, 4);
    ctx.fill();
    ctx.stroke();

    // Pitched/overhang or sawtooth factory roof
    ctx.fillStyle = building.roofColor ?? "#234a40";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.6;
    if (building.variant === "factory") {
      const bayW = width / 3;
      ctx.beginPath();
      ctx.moveTo(x, y + roofH);
      for (let i = 0; i < 3; i += 1) {
        ctx.lineTo(x + i * bayW + 8, y + 6);
        ctx.lineTo(x + (i + 1) * bayW, y + 22);
      }
      ctx.lineTo(x + width, y + roofH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Factory hazard stripe over bay doors
      ctx.fillStyle = "rgba(217, 155, 56, 0.72)";
      ctx.fillRect(x + width / 2 - 22, y + height - 42, 44, 5);
    } else if (building.variant === "barn") {
      // Classic pitched gambrel barn roof
      ctx.beginPath();
      ctx.moveTo(x - 4, y + roofH);
      ctx.lineTo(x + width * 0.18, y + 10);
      ctx.lineTo(x + width / 2, y);
      ctx.lineTo(x + width * 0.82, y + 10);
      ctx.lineTo(x + width + 4, y + roofH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White timber barn fascia & ridge cap
      ctx.strokeStyle = "#e8f1e8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + width * 0.18, y + 12);
      ctx.lineTo(x + width / 2, y + 2);
      ctx.lineTo(x + width * 0.82, y + 12);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(x, y, width, roofH, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Door & glowing observation windows
    const doorW = building.variant === "barn" ? 38 : 24;
    const doorH = building.variant === "barn" ? 38 : 34;
    ctx.fillStyle = building.variant === "barn" ? "#5c251d" : "#0e211a";
    ctx.fillRect(x + width / 2 - doorW / 2, y + height - doorH - 2, doorW, doorH);
    if (building.variant === "barn") {
      // Cross-braced white barn doors
      ctx.strokeStyle = "#e8f1e8";
      ctx.lineWidth = 1.4;
      const dx = x + width / 2 - doorW / 2;
      const dy = y + height - doorH - 2;
      ctx.strokeRect(dx, dy, doorW, doorH);
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx + doorW, dy + doorH);
      ctx.moveTo(dx + doorW, dy);
      ctx.lineTo(dx, dy + doorH);
      ctx.moveTo(x + width / 2, dy);
      ctx.lineTo(x + width / 2, dy + doorH);
      ctx.stroke();
    }

    ctx.fillStyle = "#89c2d9";
    ctx.globalAlpha = 0.72;
    if (building.variant === "urban") {
      // Multi-story lit city facade window grid & storefront awning
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#89c2d9" : "#f2c15a";
          ctx.fillRect(x + 20 + col * ((width - 46) / 3), wallY + 12 + row * 20, 22, 13);
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#2b5968";
      ctx.fillRect(x + 12, wallY + wallH - 38, width - 24, 7);
    } else if (building.variant === "pump-shed") {
      // Agricultural pump manifold & valve gauge windows
      ctx.fillStyle = "#a3d9a5";
      ctx.fillRect(x + 18, wallY + 16, 22, 18);
      ctx.fillRect(x + width - 40, wallY + 16, 22, 18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#7a8c89";
      ctx.fillRect(x + 12, y + height - 22, 20, 8);
      ctx.fillRect(x + width - 32, y + height - 22, 20, 8);
    } else if (building.variant === "coastal-station") {
      // Marine monitoring outpost windows & roof radar/weather mast
      ctx.fillStyle = "#72d6cf";
      ctx.fillRect(x + 18, wallY + 16, 26, 18);
      ctx.fillRect(x + width - 44, wallY + 16, 26, 18);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#b8e6e2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + width - 28, y);
      ctx.lineTo(x + width - 28, y - 16);
      ctx.stroke();
      ctx.fillStyle = "#f2c15a";
      ctx.beginPath();
      ctx.arc(x + width - 28, y - 17, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x + 20, wallY + 18, 28, 20);
      ctx.fillRect(x + width - 48, wallY + 18, 28, 20);
      ctx.globalAlpha = 1;
    }

    // Building label sign
    ctx.fillStyle = "rgba(9, 24, 18, 0.85)";
    ctx.beginPath();
    ctx.roundRect(x + 16, y + 10, width - 32, 22, 4);
    ctx.fill();

    ctx.fillStyle = BRAND_THEME.palette.creamText;
    ctx.font = `700 10px ${BRAND_THEME.typography.mono}`;
    ctx.textAlign = "center";
    ctx.fillText(building.label.toUpperCase(), x + width / 2, y + 25);
    ctx.restore();
  }

  _renderWall(ctx, wall, palette) {
    const { x, y, width, height } = wall;
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 9, 0.4)";
    ctx.fillRect(x + 4, y + height - 3, width - 4, 8);

    ctx.fillStyle = wall.material === "metal" ? "#263f4c" : "#283c35";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 4);
    ctx.fill();
    ctx.stroke();

    // Masonry / panel seams
    ctx.strokeStyle = "rgba(237, 244, 238, 0.14)";
    ctx.lineWidth = 1;
    for (let sx = x + 32; sx < x + width - 10; sx += 32) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 4);
      ctx.lineTo(sx, y + height - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderChimney(ctx, chimney, palette, animTime = 0) {
    const { x, y, width, height } = chimney;
    const cx = x + width / 2;
    const baseY = y + height;

    ctx.save();
    ctx.fillStyle = "rgba(4, 10, 10, 0.48)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, width * 0.52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Concrete foundation collar
    ctx.fillStyle = "#364042";
    ctx.strokeStyle = "#1c2426";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x + 8, baseY - 30, width - 16, 28);
    ctx.strokeRect(x + 8, baseY - 30, width - 16, 28);

    // Tapered brick-and-steel smokestack tower
    ctx.fillStyle = "#4f3730";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 12, baseY - 28);
    ctx.lineTo(x + 17, y + 18);
    ctx.lineTo(x + width - 17, y + 18);
    ctx.lineTo(x + width - 12, baseY - 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Industrial hazard warning rings near top rim
    ctx.fillStyle = "#d99b38";
    ctx.fillRect(x + 16, y + 26, width - 32, 7);
    ctx.fillStyle = "#2b3234";
    ctx.fillRect(x + 15, y + 14, width - 30, 8);

    // Animated soot & exhaust smoke puffs drifting upward from chimney top
    for (let i = 0; i < 4; i += 1) {
      const cycle = ((animTime * 0.42 + i * 0.25 + chimney.x * 0.01) % 1 + 1) % 1;
      const dx = -2 + cycle * 28 + Math.sin(animTime * 1.6 + i) * 3;
      const dy = -4 - cycle * 42;
      const r = 9 + cycle * 15;
      const alpha = (1 - cycle) * 0.36;
      ctx.fillStyle = `rgba(156, 166, 162, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderDrainPipe(ctx, pipe, palette, animTime = 0) {
    const { x, y, width, height } = pipe;
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 10, 0.45)";
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height - 2, width * 0.48, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Concrete culvert headwall
    ctx.fillStyle = "#3a4748";
    ctx.strokeStyle = "#20292a";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x + 4, y + 4, 24, height - 8);
    ctx.strokeRect(x + 4, y + 4, 24, height - 8);

    // Riveted horizontal cast-iron pipe barrel
    ctx.fillStyle = "#526366";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x + 20, y + 10, width - 26, height - 20, 4);
    ctx.fill();
    ctx.stroke();

    // Dark pipe mouth + toxic green-amber runoff puddle below
    ctx.fillStyle = "#162120";
    ctx.beginPath();
    ctx.ellipse(x + width - 8, y + height / 2, 5, (height - 22) / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    const pulse = 1 + Math.sin(animTime * 3.1 + x * 0.03) * 0.16;
    ctx.fillStyle = "rgba(130, 168, 72, 0.52)";
    ctx.beginPath();
    ctx.ellipse(x + width - 4, y + height - 5, 16 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing effluent splash ring & droplets
    const dripPhase = (animTime * 1.9 + x * 0.02) % 1;
    ctx.strokeStyle = `rgba(176, 214, 96, ${(0.55 * (1 - dripPhase)).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(x + width - 4, y + height - 5, 12 + dripPhase * 14, 4 + dripPhase * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _renderBridgeRail(ctx, rail) {
    const { x, y, width, height, variant } = rail;
    const isSteel = variant === "steel";
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 9, 0.35)";
    ctx.fillRect(x + 2, y + height - 3, width - 4, 5);

    // Posts along the rail
    const postPositions = [x + 6, x + width * 0.34, x + width * 0.66, x + width - 14];
    for (const px of postPositions) {
      ctx.fillStyle = isSteel ? "#2f3d42" : "#5c3e26";
      ctx.strokeStyle = isSteel ? "#161d1f" : "#362214";
      ctx.lineWidth = 1.2;
      ctx.fillRect(px, y, 8, height);
      ctx.strokeRect(px, y, 8, height);
    }

    // Horizontal rail bar
    const isUrban = variant === "urban";
    ctx.fillStyle = isSteel ? "#d99b38" : isUrban ? "#4a7c8c" : "#8a5f3b";
    ctx.strokeStyle = isSteel ? "#282e30" : isUrban ? "#1c2d33" : "#3d2616";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y + 3, width, 7, 3);
    ctx.fill();
    ctx.stroke();

    // End beacon / lantern caps
    for (const lx of [x + 10, x + width - 10]) {
      ctx.fillStyle = isSteel ? "#ffae42" : isUrban ? "#80e5d1" : "#f2c15a";
      ctx.beginPath();
      ctx.arc(lx, y + 1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSteel
        ? "rgba(255, 174, 66, 0.25)"
        : isUrban
          ? "rgba(128, 229, 209, 0.25)"
          : "rgba(242, 193, 90, 0.25)";
      ctx.beginPath();
      ctx.arc(lx, y + 1, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderManhole(ctx, hole) {
    const cx = hole.x + hole.width / 2;
    const cy = hole.y + hole.height / 2;
    ctx.save();
    // Outer stone collar & steel ring
    ctx.fillStyle = "#263338";
    ctx.strokeStyle = "#5b7982";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, hole.width / 2, hole.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cast-iron bolted hatch lid
    ctx.fillStyle = "#3c4b52";
    ctx.beginPath();
    ctx.ellipse(cx, cy, hole.width * 0.38, hole.height * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cross vents leaking faint vapor glow
    ctx.strokeStyle = "rgba(82, 183, 136, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx, cy - 3.5);
    ctx.lineTo(cx, cy + 3.5);
    ctx.stroke();
    ctx.restore();
  }

  _renderPropObstacle(ctx, obs, palette) {
    const { x, y, width, height, variant } = obs;
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 9, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height - 2, width * 0.48, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (variant === "drums") {
      const drumW = Math.floor((width - 8) / 2);
      for (let i = 0; i < 2; i += 1) {
        const dx = x + 2 + i * (drumW + 4);
        ctx.fillStyle = i === 0 ? "#2c7da0" : "#b87b28";
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(dx, y + 4, drumW, height - 6, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(232, 93, 74, 0.72)";
        ctx.fillRect(dx + 3, y + Math.round(height * 0.42), drumW - 6, 5);
      }
    } else if (variant === "boulder" || variant === "mossy-rock" || variant === "rock-cluster") {
      // Faceted granite boulder base
      const cx = x + width / 2;
      const cy = y + height / 2;
      ctx.fillStyle = "#485956";
      ctx.strokeStyle = "#263330";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + height - 5);
      ctx.lineTo(x + 9, y + height * 0.36);
      ctx.lineTo(cx - 6, y + 4);
      ctx.lineTo(x + width - 10, y + height * 0.25);
      ctx.lineTo(x + width - 3, y + height - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit upper facet
      ctx.fillStyle = "#6c827d";
      ctx.beginPath();
      ctx.moveTo(x + 11, y + height * 0.38);
      ctx.lineTo(cx - 5, y + 6);
      ctx.lineTo(x + width - 12, y + height * 0.28);
      ctx.lineTo(cx + 4, y + height * 0.56);
      ctx.closePath();
      ctx.fill();

      if (variant === "mossy-rock" || variant === "rock-cluster") {
        ctx.fillStyle = "#3f8c58";
        ctx.beginPath();
        ctx.ellipse(cx - 4, y + height * 0.26, width * 0.26, height * 0.14, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      if (variant === "rock-cluster") {
        ctx.fillStyle = "#546763";
        ctx.beginPath();
        ctx.ellipse(x + width - 10, y + height - 7, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === "signpost") {
      ctx.fillStyle = "#593b25";
      ctx.fillRect(x + width / 2 - 4, y + 18, 8, height - 20);
      ctx.fillStyle = "#7a5333";
      ctx.strokeStyle = "#382313";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 2, width - 12, 26, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#a3d9a5";
      ctx.fillRect(x + 12, y + 8, width - 24, 14);
    } else if (variant === "haybale") {
      // Golden cylindrical & stacked straw haybales
      ctx.fillStyle = "#b58b38";
      ctx.strokeStyle = "#5c4218";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 10, width - 8, height - 12, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#d9b45a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 13);
      ctx.lineTo(x + 14, y + height - 4);
      ctx.moveTo(x + width - 14, y + 13);
      ctx.lineTo(x + width - 14, y + height - 4);
      ctx.stroke();
    } else if (variant === "tank") {
      // Cylindrical liquid agricultural fertilizer tank on cradle legs
      ctx.fillStyle = "#2b3836";
      ctx.fillRect(x + 10, y + height - 14, 7, 12);
      ctx.fillRect(x + width - 17, y + height - 14, 7, 12);
      ctx.fillStyle = "#c9d4d2";
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 6, width - 12, height - 16, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#52b788";
      ctx.fillRect(x + 10, y + Math.round(height * 0.42), width - 20, 5);
    } else if (variant === "driftwood") {
      // Sun-bleached coastal driftwood log on beach sand
      ctx.fillStyle = "#7e684e";
      ctx.strokeStyle = "#3c2e1f";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 14, width - 4, height - 20, 7);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#a68f70";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 20);
      ctx.lineTo(x + width - 12, y + 22);
      ctx.stroke();
    } else if (variant === "buoy") {
      // Orange-and-white coastal containment marker buoys
      const buoyW = Math.floor((width - 8) / 2);
      for (let i = 0; i < 2; i += 1) {
        const bx = x + 3 + i * (buoyW + 3);
        ctx.fillStyle = i === 0 ? "#e85d4a" : "#e39b38";
        ctx.strokeStyle = "#202e34";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx, y + 6, buoyW, height - 10, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#edf4ee";
        ctx.fillRect(bx + 2, y + Math.round(height * 0.42), buoyW - 4, 6);
      }
    } else if (variant === "park-bench") {
      ctx.fillStyle = "#3b4744";
      ctx.fillRect(x + 8, y + height - 12, 6, 10);
      ctx.fillRect(x + width - 14, y + height - 12, 6, 10);
      ctx.fillStyle = "#8c613b";
      ctx.strokeStyle = "#422a16";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 10, width - 8, 12, 3);
      ctx.roundRect(x + 2, y + 24, width - 4, 10, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#4c3c2a";
      ctx.strokeStyle = BRAND_THEME.palette.brassAmber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 4, width - 4, height - 6, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
