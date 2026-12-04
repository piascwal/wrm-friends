/* La caméra : centre et zoom dans le monde. Elle suit l'action (le pote qui joue, le projectile en
   vol), sauf quand le joueur vient de la déplacer lui-même (glisser, pincer, molette). */

const MAX_ZOOM = 3.2;
const MANUAL_MS = 3500;

export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  vw = 1;
  vh = 1;
  private manualUntil = 0;

  constructor(
    readonly worldW: number,
    readonly worldH: number,
  ) {
    this.x = worldW / 2;
    this.y = worldH / 2;
  }

  get minZoom(): number {
    return Math.min(this.vw / (this.worldW + 120), this.vh / (this.worldH + 160));
  }

  /** Zoom de jeu habituel, assez près du pote qui joue : environ 380 pixels de terrain en largeur (260 en
      portrait). Le joueur peut ensuite dézoomer, et son choix reste. */
  get playZoom(): number {
    return Math.max(
      this.minZoom,
      Math.min(MAX_ZOOM, Math.min(this.vw / (this.vw < this.vh ? 260 : 380), this.vh / 210)),
    );
  }

  /** Revient au zoom de jeu (double touche, recentrer). */
  resetZoom(): void {
    this.zoom = this.playZoom;
    this.release();
    this.clamp();
  }

  resize(vw: number, vh: number): void {
    const first = this.vw === 1;
    this.vw = vw;
    this.vh = vh;
    if (first) this.zoom = this.playZoom;
    this.clamp();
  }

  toWorld(sx: number, sy: number): { x: number; y: number } {
    return { x: (sx - this.vw / 2) / this.zoom + this.x, y: (sy - this.vh / 2) / this.zoom + this.y };
  }

  toScreen(wx: number, wy: number): { x: number; y: number } {
    return { x: (wx - this.x) * this.zoom + this.vw / 2, y: (wy - this.y) * this.zoom + this.vh / 2 };
  }

  /** Zoom autour d'un point de l'écran (pincement, molette). */
  zoomAt(sx: number, sy: number, factor: number): void {
    const before = this.toWorld(sx, sy);
    this.zoom = Math.max(this.minZoom, Math.min(MAX_ZOOM, this.zoom * factor));
    const after = this.toWorld(sx, sy);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
    this.manual();
  }

  pan(dx: number, dy: number): void {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.manual();
  }

  manual(): void {
    this.manualUntil = performance.now() + MANUAL_MS;
    this.clamp();
  }

  /** Reprend le suivi automatique (nouveau tir, nouveau tour). */
  release(): void {
    this.manualUntil = 0;
  }

  get isManual(): boolean {
    return performance.now() < this.manualUntil;
  }

  follow(tx: number, ty: number, k: number): void {
    if (this.isManual) return;
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this.clamp();
  }

  /** Revient doucement au zoom de jeu. */
  easeZoom(target: number, k: number): void {
    if (this.isManual) return;
    this.zoom += (target - this.zoom) * k;
  }

  private clamp(): void {
    const hw = this.vw / 2 / this.zoom;
    const hh = this.vh / 2 / this.zoom;
    const minX = Math.min(hw - 100, this.worldW / 2);
    const maxX = Math.max(this.worldW + 100 - hw, this.worldW / 2);
    this.x = Math.max(minX, Math.min(maxX, this.x));
    const minY = Math.min(hh - 260, this.worldH / 2);
    const maxY = Math.max(this.worldH + 40 - hh, this.worldH / 2);
    this.y = Math.max(minY, Math.min(maxY, this.y));
  }
}
