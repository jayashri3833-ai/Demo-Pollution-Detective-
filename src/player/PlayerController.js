import { BRAND_THEME } from "../core/theme.js";
import { BaseEntity } from "../entities/BaseEntity.js";

/**
 * Player controller scaffold connecting PlayerState to the 2D canvas lifecycle.
 * Full movement, animation, and tool mechanics will be implemented in later phases.
 */
export class PlayerController extends BaseEntity {
  constructor({ playerState, inputManager = null }) {
    super({
      id: "player-detective",
      x: playerState.x,
      y: playerState.y,
      width: 42,
      height: 58,
    });
    this.state = playerState;
    this.inputManager = inputManager;
  }

  syncWithSpawn(spawn) {
    this.state.resetForSpawn(spawn);
    this.x = this.state.x;
    this.y = this.state.y;
  }

  update(_dt) {
    this.x = this.state.x;
    this.y = this.state.y;
  }

  render(ctx, time = 0) {
    const bobOffset = Math.sin(time * 2.6) * 2.2;
    const drawY = this.y + bobOffset;

    ctx.save();

    // Ground shadow
    ctx.fillStyle = "rgba(4, 12, 9, 0.45)";
    ctx.beginPath();
    ctx.ellipse(this.x + this.width / 2, this.y + this.height + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Detective field coat (forest green)
    ctx.fillStyle = BRAND_THEME.palette.forestMid;
    ctx.strokeStyle = BRAND_THEME.palette.sprout;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x, drawY, this.width, this.height, 9);
    ctx.fill();
    ctx.stroke();

    // River-blue visor / scanner band
    ctx.fillStyle = BRAND_THEME.palette.riverBlue;
    ctx.beginPath();
    ctx.roundRect(this.x + 6, drawY + 8, this.width - 12, 12, 4);
    ctx.fill();

    // Brass agency badge dot
    ctx.fillStyle = BRAND_THEME.palette.brassAmber;
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, drawY + 34, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = BRAND_THEME.palette.creamText;
    ctx.font = `700 10px ${BRAND_THEME.typography.mono}`;
    ctx.textAlign = "center";
    ctx.fillText("G0500", this.x + this.width / 2, drawY + this.height - 7);
    ctx.restore();
  }
}
