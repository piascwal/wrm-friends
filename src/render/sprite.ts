/* Dessin d'un pote à partir des images de la banque (une image par pose), pieds posés en (x, y).
   Une pose absente est remplacée par sa pose de repli. Repris de Smash Friends. */
import type { CharacterAssets } from '../assets/loader';

interface PoseSpec {
  /** hauteur relative à un pote debout (ou largeur pour les poses couchées) */
  h?: number;
  w?: number;
  /** ancrage horizontal des pieds (0 = bord arrière, 1 = bord avant) */
  ax: number;
  fb: string[];
}

const P = (h: number, ax: number, fb: string[]): PoseSpec => ({ h, ax, fb });

const SPECS: Record<string, PoseSpec> = {
  idle: P(1, 0.5, []),
  walk1: P(1, 0.5, ['idle']),
  walk2: P(1, 0.5, ['walk1', 'idle']),
  crouch: P(0.62, 0.5, ['idle']),
  jump: P(0.9, 0.5, ['idle']),
  punch_heavy: P(0.97, 0.34, ['idle']),
  uppercut: P(1.12, 0.45, ['punch_heavy', 'idle']),
  hit: P(0.98, 0.5, ['idle']),
  fall: { w: 1, ax: 0.5, fb: ['hit', 'idle'] },
  down: { w: 1.05, ax: 0.5, fb: ['fall', 'hit', 'idle'] },
  win: P(1.12, 0.5, ['idle']),
};

/** Les réglages de la banque sont exprimés pour un personnage de 200 px de haut. */
const BANK_HEIGHT = 200;

export interface DrawOpts {
  rot?: number;
  alpha?: number;
}

export function drawPose(
  g: CanvasRenderingContext2D,
  ch: CharacterAssets,
  pose: string,
  x: number,
  y: number,
  facing: number,
  height: number,
  o: DrawOpts = {},
): boolean {
  const spec0 = SPECS[pose] ?? SPECS.idle!;
  let key = pose;
  for (const k of [pose, ...spec0.fb, 'idle']) {
    if (ch.poses.has(k)) {
      key = k;
      break;
    }
  }
  const p = ch.poses.get(key);
  if (!p) return false;
  const spec = SPECS[key] ?? SPECS.idle!;
  const iw = p.img.width;
  const ih = p.img.height;
  const fit = spec.w ? (spec.w * height) / iw : ((spec.h ?? 1) * height) / ih;
  const k = fit * p.adj.s;
  const w = iw * k;
  const h = ih * k;
  const bank = height / BANK_HEIGHT;
  g.save();
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  g.translate(x, y);
  g.scale(facing, 1);
  g.translate(p.adj.dx * bank, p.adj.dy * bank);
  if (o.rot) {
    g.translate(0, -h / 2);
    g.rotate(o.rot);
    g.translate(0, h / 2);
  }
  crispWhenEnlarged(g, k);
  g.drawImage(p.img, -spec.ax * w, -h, w, h);
  g.restore();
  return true;
}

/**
 * Lissage selon l'échelle à l'écran (`k` : taille dessinée / taille de l'image, fois la transformation en cours) :
 * une image réduite est lissée (sinon elle crénèle), une image agrandie reste nette, au plus proche voisin
 * (les sprites de la banque sont du vrai pixel art).
 */
export function crispWhenEnlarged(g: CanvasRenderingContext2D, k: number): void {
  const t = g.getTransform();
  g.imageSmoothingEnabled = k * Math.hypot(t.a, t.b) < 1;
  g.imageSmoothingQuality = 'high';
}
