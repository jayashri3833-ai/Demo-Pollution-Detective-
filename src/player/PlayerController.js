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
      width: 40,
      height: 56,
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

  render(ctx) {
    ctx.save();
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DET", this.x + this.width / 2, this.y + this.height / 2 + 4);
    ctx.restore();
  }
}
