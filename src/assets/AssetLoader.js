/**
 * Reusable asynchronous asset loader with caching and graceful fallback support.
 */
export class AssetLoader {
  constructor() {
    this._images = new Map();
    this._json = new Map();
  }

  getImage(key) {
    return this._images.get(key) ?? null;
  }

  getJson(key) {
    return this._json.get(key) ?? null;
  }

  loadImage(key, src) {
    if (this._images.has(key)) {
      return Promise.resolve(this._images.get(key));
    }
    if (typeof Image === "undefined") {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this._images.set(key, img);
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = src;
    });
  }

  async loadManifest(manifest) {
    const entries = Object.entries(manifest);
    await Promise.all(entries.map(([key, item]) => this.loadImage(key, item.path)));
    return this._images;
  }

  clear() {
    this._images.clear();
    this._json.clear();
  }
}
