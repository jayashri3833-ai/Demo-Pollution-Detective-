import { BRAND_THEME } from "../core/theme.js";

/**
 * Pure Canvas 2D renderer for trees, buildings, walls, and environmental obstacles.
 */
export class ObstacleRenderer {
  render(ctx, obstacle, palette) {
    switch (obstacle.type) {
      case "tree":
        this._renderTree(ctx, obstacle, palette);
        break;
      case "building":
        this._renderBuilding(ctx, obstacle, palette);
        break;
      case "wall":
        this._renderWall(ctx, obstacle, palette);
        break;
      default:
        this._renderPropObstacle(ctx, obstacle, palette);
        break;
    }
  }

  _renderTree(ctx, tree, palette) {
    const cx = tree.x + tree.width / 2;
    const baseY = tree.y + tree.height;

    ctx.save();
    // Shadow
    ctx.fillStyle = "rgba(4, 12, 9, 0.42)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = "#4b3627";
    ctx.fillRect(cx - 7, baseY - 36, 14, 34);

    // Layered pine/canopy tiers
    const tiers = [
      { topY: tree.y + 34, halfW: 34, h: 46, color: "#174231" },
      { topY: tree.y + 16, halfW: 27, h: 40, color: "#1f5941" },
      { topY: tree.y, halfW: 20, h: 34, color: "#2d7354" },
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

    // Pitched/overhang roof
    ctx.fillStyle = building.roofColor ?? "#234a40";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, width, roofH, 6);
    ctx.fill();
    ctx.stroke();

    // Door & glowing observation windows
    const doorW = 24;
    const doorH = 34;
    ctx.fillStyle = "#0e211a";
    ctx.fillRect(x + width / 2 - doorW / 2, y + height - doorH - 2, doorW, doorH);

    ctx.fillStyle = "#89c2d9";
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x + 20, wallY + 18, 28, 20);
    ctx.fillRect(x + width - 48, wallY + 18, 28, 20);
    ctx.globalAlpha = 1;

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

  _renderPropObstacle(ctx, obs, palette) {
    const { x, y, width, height, variant } = obs;
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 9, 0.42)";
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
      }
    } else if (variant === "boulder") {
      ctx.fillStyle = "#2b423a";
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width / 2 - 2, height / 2 - 3, 0, 0, Math.PI * 2);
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
