import { BRAND_THEME } from "../core/theme.js";

/**
 * Pure Canvas 2D procedural animator for the G0500 environmental detective character.
 */
export class DetectiveSprite {
  render(ctx, { x, y, width, height, state, dustPuffs = [], scanTimer = 0, reducedMotion = false }) {
    const centerX = x + width / 2;
    const footY = y + height;
    const dir = state.facing === "left" ? -1 : 1;
    const moving = state.isMoving;

    const stride = moving ? Math.sin(state.walkPhase) : 0;
    const strideCos = moving ? Math.cos(state.walkPhase) : 0;
    const bounce = reducedMotion
      ? 0
      : moving
        ? Math.abs(Math.sin(state.walkPhase)) * -3.5
        : Math.sin(state.idleTime * 2.5) * 1.4;

    const lean = moving ? dir * 0.045 : 0;

    // 1. Subtle movement dust puffs behind feet
    if (!reducedMotion && dustPuffs.length > 0) {
      ctx.save();
      for (const puff of dustPuffs) {
        const alpha = Math.max(0, puff.life / puff.maxLife) * 0.35;
        ctx.fillStyle = `rgba(149, 213, 178, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Ground shadow
    ctx.save();
    const shadowScale = 1 - Math.abs(bounce) * 0.03;
    ctx.fillStyle = "rgba(4, 12, 9, 0.48)";
    ctx.beginPath();
    ctx.ellipse(centerX, footY + 2, 18 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Character body transform (mirrored horizontally for left/right facing)
    ctx.save();
    ctx.translate(centerX, footY + bounce);
    ctx.rotate(lean);
    ctx.scale(dir, 1);

    // Back leg
    this._drawLeg(ctx, -5 - stride * 5.5, -14 + Math.max(0, -strideCos) * -2.5, "#112b22");

    // Back arm (swinging opposite stride)
    this._drawArm(ctx, -10 + stride * 5, -36, -stride * 0.35, BRAND_THEME.palette.forestMid);

    // Front leg
    this._drawLeg(ctx, 4 + stride * 5.5, -14 + Math.max(0, strideCos) * -2.5, "#173b2d");

    // Coat hem sway + trenchcoat torso
    const hemFlare = moving ? Math.abs(stride) * 1.8 : 0;
    ctx.fillStyle = BRAND_THEME.palette.forestMid;
    ctx.strokeStyle = BRAND_THEME.palette.sprout;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12 - hemFlare, -13);
    ctx.lineTo(-10, -40);
    ctx.lineTo(10, -40);
    ctx.lineTo(13 + hemFlare, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Coat lapel & field vest stripe + fluttering field scarf/lanyard
    ctx.fillStyle = BRAND_THEME.palette.forestLeaf;
    ctx.beginPath();
    ctx.moveTo(-4, -39);
    ctx.lineTo(6, -39);
    ctx.lineTo(3, -24);
    ctx.lineTo(-2, -24);
    ctx.closePath();
    ctx.fill();

    const scarfWave = reducedMotion
      ? 0
      : moving
        ? Math.sin(state.walkPhase * 1.4) * 3.8 + 4
        : Math.sin(state.idleTime * 2.2) * 1.4;
    ctx.strokeStyle = BRAND_THEME.palette.riverBlue;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -39);
    ctx.quadraticCurveTo(-11 - scarfWave * 0.6, -34, -13 - scarfWave, -28 + Math.abs(stride) * 2);
    ctx.stroke();

    // Belt + brass agency buckle
    ctx.fillStyle = "#0e221a";
    ctx.fillRect(-11, -25, 22, 4);
    ctx.fillStyle = BRAND_THEME.palette.brassAmber;
    ctx.fillRect(-2, -25.5, 5, 5);

    // Head
    ctx.fillStyle = "#efc79e";
    ctx.strokeStyle = "#264737";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(1, -48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive blinking eyes
    const blinking = !reducedMotion && state.idleTime % 4.4 > 4.26;
    ctx.fillStyle = "#0f241b";
    if (blinking) {
      ctx.fillRect(2, -49, 4, 1.4);
    } else {
      ctx.beginPath();
      ctx.arc(4.2, -48.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Detective field cap + brim + brass G0500 badge
    ctx.fillStyle = "#163b2d";
    ctx.strokeStyle = BRAND_THEME.palette.sprout;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -52, 10.5, Math.PI, Math.PI * 2);
    ctx.lineTo(15, -51.5);
    ctx.lineTo(-11, -51.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cap band & brass pin
    ctx.fillStyle = BRAND_THEME.palette.riverBlue;
    ctx.fillRect(-10, -54, 19, 2.6);
    ctx.fillStyle = BRAND_THEME.palette.brassAmber;
    ctx.beginPath();
    ctx.arc(2, -56, 2, 0, Math.PI * 2);
    ctx.fill();

    // Front arm holding Eco-Forensic Magnifying Scanner
    this._drawScannerArm(
      ctx,
      5 - stride * 3.5,
      -34,
      stride * 0.25,
      state.idleTime,
      moving,
      scanTimer,
      reducedMotion
    );

    ctx.restore();
  }

  _drawLeg(ctx, offsetX, topY, trouserColor) {
    ctx.save();
    ctx.fillStyle = trouserColor;
    ctx.beginPath();
    ctx.roundRect(offsetX - 3.5, topY, 7, 10, 2);
    ctx.fill();

    // Field boot
    ctx.fillStyle = "#2b2119";
    ctx.beginPath();
    ctx.roundRect(offsetX - 4, topY + 8, 9.5, 5.5, 2);
    ctx.fill();
    ctx.restore();
  }

  _drawArm(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-3, 0, 6, 15, 3);
    ctx.fill();
    ctx.fillStyle = "#efc79e";
    ctx.beginPath();
    ctx.arc(0, 15.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawScannerArm(ctx, x, y, angle, idleTime, moving, scanTimer = 0, reducedMotion = false) {
    ctx.save();
    ctx.translate(x, y);
    const activeScanBoost = scanTimer > 0 ? -0.32 * Math.sin((scanTimer / 0.45) * Math.PI) : 0;
    ctx.rotate(angle - 0.35 + activeScanBoost);

    // Sleeve + hand
    ctx.fillStyle = BRAND_THEME.palette.forestLeaf;
    ctx.beginPath();
    ctx.roundRect(-3, 0, 6, 13, 3);
    ctx.fill();

    ctx.fillStyle = "#efc79e";
    ctx.beginPath();
    ctx.arc(0, 13, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Brass handle
    ctx.fillStyle = BRAND_THEME.palette.brassAmber;
    ctx.fillRect(1, 10, 7, 2.6);

    // Glowing eco-scanner lens + active sonar pulse ring
    const pulse = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(idleTime * (moving ? 6 : 3));
    ctx.fillStyle = `rgba(97, 165, 194, ${(0.35 * pulse).toFixed(3)})`;
    ctx.strokeStyle = scanTimer > 0 ? BRAND_THEME.palette.sprout : BRAND_THEME.palette.mistBlue;
    ctx.lineWidth = scanTimer > 0 ? 2.2 : 1.8;
    ctx.beginPath();
    ctx.arc(12, 11, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (scanTimer > 0 && !reducedMotion) {
      const progress = 1 - Math.min(1, scanTimer / 0.45);
      const ringRadius = 7 + progress * 16;
      ctx.strokeStyle = `rgba(116, 198, 157, ${(1 - progress) * 0.85})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(12, 11, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
