/* Les plans du paysage, peints une fois : montagnes lointaines (neige, volcan, ville), collines du
   milieu et premier plan, avec des silhouettes d'objets de la banque et la brume de l'éloignement. */
import { Rng } from '../sim/core/rng';
import type { Look } from './look';

export const LAYER_W = 1800;
const RES = 0.6;

/** Profil périodique (le plan se répète sans couture) : 0 en bas, 1 en haut. */
function ridge(seed: number, u: number, rough: number): number {
  const a = (u / LAYER_W) * Math.PI * 2;
  let v = 0;
  let amp = 1;
  let norm = 0;
  for (let o = 1; o <= 5; o++) {
    const f = o * o;
    v += Math.sin(a * f + seed * 1.7 * o) * amp + Math.cos(a * (f + 1) + seed * o) * amp * 0.5;
    norm += amp * 1.5;
    amp *= 0.45 + rough * 0.1;
  }
  return 0.5 + (v / norm) * 0.5;
}

function newLayer(h: number): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = Math.round(LAYER_W * RES);
  c.height = Math.max(4, Math.round(h * RES));
  const g = c.getContext('2d')!;
  g.scale(RES, RES);
  return { c, g };
}

function fillRidge(
  g: CanvasRenderingContext2D,
  h: number,
  seed: number,
  rough: number,
  lo: number,
  color: string | CanvasGradient,
): void {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, h);
  for (let u = 0; u <= LAYER_W; u += 6) g.lineTo(u, h - (lo + ridge(seed, u, rough) * (1 - lo)) * h);
  g.lineTo(LAYER_W, h);
  g.fill();
}

function haze(g: CanvasRenderingContext2D, h: number, color: string, a: number): void {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a;
  g.fillStyle = grad;
  g.fillRect(0, 0, LAYER_W, h);
  g.restore();
}

function snowCaps(g: CanvasRenderingContext2D, h: number, seed: number, rough: number, color: string): void {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  for (let u = 0; u <= LAYER_W; u += 6) {
    const top = h - ridge(seed, u, rough) * h;
    g.lineTo(u, top + 18 + Math.sin(u * 0.13) * 6 + (1 - ridge(seed, u, rough)) * h * 0.25);
  }
  g.lineTo(LAYER_W, 0);
  g.fill();
  g.restore();
}

function city(g: CanvasRenderingContext2D, h: number, look: Look, rng: Rng): void {
  for (let x = 0; x < LAYER_W;) {
    const bw = rng.range(40, 110);
    const bh = rng.range(0.3, 1) * h;
    g.fillStyle = rng.chance(0.5) ? look.far.color : look.far.light;
    g.fillRect(x, h - bh, bw, bh);
    g.fillStyle = 'rgba(255,214,120,0.55)';
    for (let wy = h - bh + 8; wy < h - 6; wy += 12)
      for (let wx = x + 6; wx < x + bw - 6; wx += 10) if (rng.chance(0.35)) g.fillRect(wx, wy, 4, 6);
    x += bw + rng.range(2, 14);
  }
}

function volcano(g: CanvasRenderingContext2D, h: number, look: Look): void {
  const cx = LAYER_W * 0.55;
  g.fillStyle = look.far.color;
  g.beginPath();
  g.moveTo(cx - 520, h);
  g.lineTo(cx - 70, h * 0.08);
  g.lineTo(cx + 70, h * 0.1);
  g.lineTo(cx + 560, h);
  g.fill();
  const glow = g.createRadialGradient(cx, h * 0.1, 4, cx, h * 0.1, 120);
  glow.addColorStop(0, 'rgba(255,160,60,0.9)');
  glow.addColorStop(1, 'rgba(255,80,20,0)');
  g.fillStyle = glow;
  g.fillRect(cx - 140, 0, 280, h * 0.4);
  g.strokeStyle = 'rgba(255,110,30,0.75)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx - 20, h * 0.1);
  g.quadraticCurveTo(cx - 60, h * 0.4, cx - 30, h * 0.75);
  g.moveTo(cx + 25, h * 0.11);
  g.quadraticCurveTo(cx + 80, h * 0.5, cx + 140, h * 0.85);
  g.stroke();
}

/** Silhouettes d'objets de la banque posées sur la crête. */
function silhouettes(
  g: CanvasRenderingContext2D,
  h: number,
  seed: number,
  lo: number,
  imgs: HTMLImageElement[],
  color: string,
  size: number,
  rng: Rng,
): void {
  if (!imgs.length) return;
  const tmp = document.createElement('canvas');
  const tg = tmp.getContext('2d')!;
  for (let u = rng.range(0, 60); u < LAYER_W; u += rng.range(size * 0.5, size * 1.6)) {
    const img = rng.pick(imgs);
    const w = size * rng.range(0.6, 1.2);
    const ih = (w * img.height) / img.width;
    tmp.width = Math.max(1, Math.round(w));
    tmp.height = Math.max(1, Math.round(ih));
    tg.globalCompositeOperation = 'source-over';
    tg.drawImage(img, 0, 0, tmp.width, tmp.height);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = color;
    tg.fillRect(0, 0, tmp.width, tmp.height);
    const base = h - (lo + ridge(seed, u, 0.5) * (1 - lo)) * h;
    g.drawImage(tmp, u - w / 2, base - ih + 4, w, ih);
  }
}

export interface Layers {
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
  heights: [number, number, number];
}

export function paintLayers(
  look: Look,
  mapH: number,
  seed: number,
  props: Map<string, HTMLImageElement[]>,
): Layers {
  const rng = new Rng(seed ^ 0x3131);
  const hf = look.far.height * mapH;
  const far = newLayer(hf);
  if (look.far.kind === 'ville') city(far.g, hf, look, rng);
  else {
    fillRidge(far.g, hf, seed + 1, look.far.rough, 0.25, look.far.light);
    fillRidge(far.g, hf * 0.85, seed + 2, look.far.rough, 0.2, look.far.color);
    if (look.far.snow) snowCaps(far.g, hf * 0.85, seed + 2, look.far.rough, look.far.snow);
    if (look.far.kind === 'volcan') volcano(far.g, hf, look);
  }
  haze(far.g, hf, look.sky[2], 0.45);
  const hm = look.mid.height * mapH;
  const mid = newLayer(hm);
  const midImgs = look.mid.props.flatMap((id) => props.get(id) ?? []);
  silhouettes(mid.g, hm, seed + 3, 0.3, midImgs, look.mid.light, 70, rng);
  fillRidge(mid.g, hm, seed + 3, 0.5, 0.3, look.mid.light);
  fillRidge(mid.g, hm * 0.7, seed + 5, 0.4, 0.2, look.mid.color);
  haze(mid.g, hm, look.sky[2], 0.25);
  const hn = look.near.height * mapH;
  const near = newLayer(hn);
  const nearImgs = look.near.props.flatMap((id) => props.get(id) ?? []);
  silhouettes(near.g, hn, seed + 4, 0.35, nearImgs, look.near.color, 90, rng);
  fillRidge(near.g, hn, seed + 4, 0.5, 0.35, look.near.color);
  return { far: far.c, mid: mid.c, near: near.c, heights: [hf, hm, hn] };
}
