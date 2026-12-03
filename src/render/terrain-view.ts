/* Le terrain affiché : une grande image peinte une fois (sol, objets enfouis, surface, décor), puis
   creusée à chaque explosion (bord brûlé) et complétée par les planches posées. */
import type { MatchAssets } from '../assets/match-assets';
import { Rng } from '../sim/core/rng';
import type { Decor } from '../sim/match/setup';
import type { Terrain } from '../sim/terrain/terrain';
import { EMBEDDED, type Look } from './look';
import { paintEmbedded, paintTufts, surfacePixels } from './embed';
import { paintSoil } from './soil';

/** Les pixels opaques d'une image à la taille voulue (pour l'incruster dans le sol). */
function alphaMask(img: HTMLImageElement, w: number, h: number, flip: boolean): Uint8Array {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  if (flip) {
    g.translate(w, 0);
    g.scale(-1, 1);
  }
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3]! > 110 ? 1 : 0;
  return out;
}

function drawDecor(
  ctx: CanvasRenderingContext2D,
  terrain: Terrain | null,
  decor: Decor[],
  assets: MatchAssets,
): void {
  for (const d of decor) {
    const fam = assets.props.get(d.id);
    if (!fam?.length) continue;
    const img = fam[d.variant % fam.length]!;
    const w = Math.round(d.w);
    const h = Math.round((w * img.height) / img.width);
    const left = Math.round(d.x - w / 2);
    const top = Math.round(d.y - h);
    ctx.save();
    ctx.translate(left + (d.flip ? w : 0), top);
    ctx.scale(d.flip ? -1 : 1, 1);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
    if (terrain && d.solid) terrain.stamp(left, top, w, h, alphaMask(img, w, h, d.flip));
  }
}

/** Planche posée : bois clair, veinures et clous. */
export function drawBeam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  half: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -5, 0, 5);
  g.addColorStop(0, '#d7a565');
  g.addColorStop(0.5, '#b07a3c');
  g.addColorStop(1, '#7a4f22');
  ctx.fillStyle = g;
  ctx.fillRect(-half, -4.5, half * 2, 9);
  ctx.strokeStyle = 'rgba(80,45,15,0.6)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-half + 3, -1);
  ctx.lineTo(half - 6, -1.5);
  ctx.moveTo(-half + 8, 2);
  ctx.lineTo(half - 2, 2.2);
  ctx.stroke();
  ctx.fillStyle = '#3d3d44';
  for (const px of [-half + 4, half - 4]) {
    ctx.beginPath();
    ctx.arc(px, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#4a2c10';
  ctx.lineWidth = 1;
  ctx.strokeRect(-half, -4.5, half * 2, 9);
  ctx.restore();
}

export class TerrainView {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  /** `stamp` : incruste aussi les objets solides dans le masque (là où tourne la simulation). */
  constructor(
    terrain: Terrain,
    decor: Decor[],
    look: Look,
    theme: string,
    seed: number,
    assets: MatchAssets,
    stamp: boolean,
  ) {
    this.canvas = paintSoil(terrain, look, seed);
    this.ctx = this.canvas.getContext('2d')!;
    const surface = surfacePixels(terrain);
    const buriedImgs = (EMBEDDED[theme as keyof typeof EMBEDDED] ?? []).map(
      (id) => assets.props.get(id) ?? [],
    );
    paintEmbedded(this.ctx, terrain, look, { seed, buriedImgs, surface });
    paintTufts(this.ctx, surface, look, seed);
    drawDecor(this.ctx, stamp ? terrain : null, decor, assets);
    this.rng = new Rng(seed);
  }

  private readonly rng: Rng;

  /** Cratère : bord carbonisé puis trou. */
  carve(x: number, y: number, r: number): void {
    const c = this.ctx;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createRadialGradient(x, y, r * 0.8, x, y, r + 5);
    g.addColorStop(0, 'rgba(30,18,10,0.95)');
    g.addColorStop(0.7, 'rgba(40,24,12,0.7)');
    g.addColorStop(1, 'rgba(40,24,12,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r + 5, 0, Math.PI * 2);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // quelques braises sur le bord
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < r / 3; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      c.fillStyle = `rgba(255,${this.rng.int(90, 170)},40,0.6)`;
      c.fillRect(x + Math.cos(a) * (r + 1.5), y + Math.sin(a) * (r + 1.5), 1.5, 1.5);
    }
    c.restore();
  }

  beam(x: number, y: number, angle: number, half: number): void {
    drawBeam(this.ctx, x, y, angle, half);
  }
}
