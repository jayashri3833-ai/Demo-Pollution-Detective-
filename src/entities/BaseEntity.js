/**
 * Shared spatial base class for all 2D world entities (player, hotspots, pollution nodes).
 */
export class BaseEntity {
  constructor({ id, x = 0, y = 0, width = 32, height = 32, active = true }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.active = active;
  }

  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  update(_dt) {}

  render(_ctx) {}
}
