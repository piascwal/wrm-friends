/* Le fond : ciel en dégradé, soleil et étoiles, nuages poussés par le vent, puis les trois plans du
   paysage qui défilent moins vite que le terrain (parallaxe). */
import { Rng } from '../sim/core/rng';
import { LAYER_W, paintLayers, type Layers } from './backdrop-art';
import type { Camera } from './camera';
import type { Look } from './look';

interface Cloud {
  c: HTMLCanvasElement;
  x: number;
  y: number;
  s: number;
}

function cloudSprite(rng: Rng, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 90;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.ellipse(
      40 + i * 17 + rng.range(-6, 6),
      55 + rng.range(-14, 8),
      rng.range(18, 34),
      rng.range(14, 26),
      0,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.fillRect(0, 62, 220, 30);
  return c;
}

export class Backdrop {
  private readonly layers: Layers;
  private readonly clouds: Cloud[] = [];
  private readonly stars: { x: number; y: number; r: number }[] = [];

  constructor(
    private readonly look: Look,
    private readonly mapW: number,
    private readonly mapH: number,
    seed: number,
    props: Map<string, HTMLImageElement[]>,
  ) {
    this.layers = paintLayers(look, mapH, seed, props);
    const rng = new Rng(seed ^ 0x4242);
    if (look.cloud) {
      for (let i = 0; i < 7; i++)
        this.clouds.push({
          c: cloudSprite(rng, look.cloud),
          x: rng.range(0, 3000),
          y: rng.range(0.05, 0.35),
          s: rng.range(0.5, 1.1),
        });
    }
    if (look.stars)
      for (let i = 0; i < 120; i++)
        this.stars.push({ x: rng.next(), y: rng.next() * 0.6, r: rng.range(0.5, 1.6) });
  }

  private sky(g: CanvasRenderingContext2D, cam: Camera, t: number): void {
    const { vw, vh } = cam;
    const grad = g.createLinearGradient(0, 0, 0, vh);
    grad.addColorStop(0, this.look.sky[0]);
    grad.addColorStop(0.55, this.look.sky[1]);
    grad.addColorStop(1, this.look.sky[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, vw, vh);
    for (const s of this.stars) {
      g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.x * 50);
      g.fillStyle = '#fff';
      g.fillRect(s.x * vw, s.y * vh, s.r, s.r);
    }
    g.globalAlpha = 1;
    const sun = this.look.sun;
    const sx = sun.x * vw - (cam.x - this.mapW / 2) * cam.zoom * 0.03;
    const sy = sun.y * vh - (cam.y - this.mapH / 2) * cam.zoom * 0.03;
    const glow = g.createRadialGradient(sx, sy, sun.r * 0.5, sx, sy, sun.r * 4);
    glow.addColorStop(0, sun.glow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(sx - sun.r * 4, sy - sun.r * 4, sun.r * 8, sun.r * 8);
    g.fillStyle = sun.color;
    g.beginPath();
    g.arc(sx, sy, sun.r, 0, Math.PI * 2);
    g.fill();
  }

  private drawClouds(g: CanvasRenderingContext2D, cam: Camera, wind: number, dt: number): void {
    const span = cam.vw + 500;
    for (const c of this.clouds) {
      c.x += (wind * 18 + 4) * dt * c.s;
      const x = ((((c.x - cam.x * 0.06 * cam.zoom) % span) + span) % span) - 250;
      const w = 220 * c.s * Math.max(0.8, cam.vh / 500);
      g.drawImage(c.c, x, c.y * cam.vh, w, w * (90 / 220));
    }
  }

  /**
   * Un plan du paysage, à la taille de l'écran (il occupe la part `frac` de sa hauteur), qui défile
   * moins vite que le terrain (parallaxe `p`) et repose sur la ligne d'horizon (l'eau).
   */
  private layer(
    g: CanvasRenderingContext2D,
    cam: Camera,
    img: HTMLCanvasElement,
    h: number,
    frac: number,
    p: number,
    seaY: number,
    color: string,
  ): void {
    const zoomK = 1 + (cam.zoom / cam.playZoom - 1) * p * 0.4;
    const z = ((cam.vh * frac) / h) * Math.max(0.6, zoomK);
    const water = cam.toScreen(0, seaY).y;
    const w = 0.2 + 0.3 * p;
    // toujours au moins aux deux tiers visible, même quand la caméra regarde en hauteur
    const bottom = Math.min(
      cam.vh + h * z * 0.3,
      Math.max(cam.vh * 0.5, water * w + cam.vh * 0.94 * (1 - w)) + 6,
    );
    const top = bottom - h * z;
    const tw = LAYER_W * z;
    let x = -cam.x * cam.zoom * p * 0.5;
    x = (x % tw) - tw;
    for (; x < cam.vw; x += tw) g.drawImage(img, x, top, tw + 1, h * z);
    if (bottom < cam.vh) {
      g.fillStyle = color;
      g.fillRect(0, bottom - 1, cam.vw, cam.vh - bottom + 1);
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, seaY: number, wind: number, t: number, dt: number): void {
    this.sky(g, cam, t);
    this.drawClouds(g, cam, wind, dt);
    const [hf, hm, hn] = this.layers.heights;
    const k = this.look.far.height;
    this.layer(g, cam, this.layers.far, hf, 0.62 * k, 0.12, seaY, this.look.far.color);
    this.layer(g, cam, this.layers.mid, hm, 0.62 * this.look.mid.height, 0.3, seaY, this.look.mid.color);
    this.layer(g, cam, this.layers.near, hn, 0.62 * this.look.near.height, 0.55, seaY, this.look.near.color);
  }
}
