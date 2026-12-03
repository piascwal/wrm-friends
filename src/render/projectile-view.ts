/* Les projectiles en vol : image de la banque quand elle existe, sinon un petit dessin. */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import type { Projectile } from '../sim/world/types';
import { drawWeaponArt } from './drawn';
import { drawCentered, npcImg, propImg } from './icons';

interface ProjLook {
  kind: 'prop' | 'npc';
  id: string;
  w: number;
  /** dessin de secours */
  art?: string;
  /** l'image regarde dans le sens de la marche au lieu de tourner */
  walker?: boolean;
}

const LOOKS: Record<string, ProjLook> = {
  pile: { kind: 'prop', id: 'arme-pile', w: 13 },
  bidon: { kind: 'prop', id: 'bidon', w: 10 },
  baril: { kind: 'prop', id: 'baril', w: 14 },
  frisbee: { kind: 'prop', id: 'arme-frisbee', w: 12 },
  caribou: { kind: 'npc', id: 'caribou', w: 20, walker: true },
  voiture: {
    kind: 'prop',
    id: 'arme-voiture-telecommandee',
    w: 16,
    art: 'voiture-telecommandee',
    walker: true,
  },
  boomerang: { kind: 'prop', id: 'arme-boomerang', w: 12, art: 'boomerang' },
  fusee: { kind: 'prop', id: 'arme-feu-artifice', w: 11, art: 'feu-artifice' },
  etincelle: { kind: 'prop', id: 'arme-etincelle', w: 7, art: 'etincelle' },
  chewing: { kind: 'prop', id: 'arme-chewing-gum', w: 8, art: 'chewing-gum' },
  petanque: { kind: 'prop', id: 'arme-petanque', w: 9, art: 'petanque' },
  disco: { kind: 'prop', id: 'arme-boule-disco', w: 13, art: 'boule-disco' },
  sac: { kind: 'prop', id: 'arme-sac-de-sable', w: 10, art: 'sac' },
  enclume: { kind: 'prop', id: 'arme-enclume', w: 18, art: 'enclume' },
  montgolfiere: { kind: 'prop', id: 'arme-montgolfiere', w: 46, art: 'montgolfiere' },
  nuage: { kind: 'prop', id: 'arme-nuage-orage', w: 48, art: 'nuage-orage' },
  aimant: { kind: 'prop', id: 'arme-aimant', w: 14, art: 'aimant' },
  enceinte: { kind: 'prop', id: 'enceinte-34', w: 16, art: 'aimant' },
};

/** Sortes dont on affiche la minuterie au-dessus. */
const FUSE_LABEL = ['bidon', 'baril', 'chewing'];

function fuseLabel(g: CanvasRenderingContext2D, p: Projectile): void {
  if (p.fuse <= 0 || !FUSE_LABEL.includes(p.kind)) return;
  g.font = 'bold 9px "Pixelify Sans", sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.strokeStyle = '#000';
  g.lineWidth = 2.5;
  const s = String(Math.ceil(p.fuse / 60));
  g.strokeText(s, p.x, p.y - 9);
  g.fillText(s, p.x, p.y - 9);
}

/** Ce qui se dessine à part : bulle (autour du pote), souffle, aspiration, trou noir. */
function drawSpecial(g: CanvasRenderingContext2D, p: Projectile, m: Match): boolean {
  const f = m.world.frame;
  switch (p.kind) {
    case 'bulle':
      drawWeaponArt(g, 'bulle', p.x, p.y, p.tx ? 30 : 14);
      return true;
    case 'souffle':
    case 'aspi': {
      g.fillStyle = p.kind === 'souffle' ? 'rgba(235,245,255,0.7)' : 'rgba(150,110,70,0.8)';
      for (let i = 0; i < 6; i++) {
        const k = ((f * 3 + i * 17) % 40) / 40;
        const d = p.kind === 'souffle' ? k : 1 - k;
        const a = p.angle + Math.sin(i * 2.3 + f * 0.2) * 0.3;
        const c = m.world.charById(p.owner);
        const dir = c?.facing ?? 1;
        g.fillRect(p.x + Math.cos(a) * dir * d * 70, p.y + Math.sin(a) * d * 70, 2, 2);
      }
      return true;
    }
    case 'trounoir': {
      const r = Math.min(26, 6 + p.age / 8);
      g.fillStyle = 'rgba(124,77,255,0.35)';
      g.beginPath();
      g.arc(p.x, p.y, r * 1.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#05020c';
      g.beginPath();
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
      g.fill();
      return true;
    }
  }
  return false;
}

function drawProjectile(g: CanvasRenderingContext2D, p: Projectile, m: Match, a: MatchAssets): void {
  if (drawSpecial(g, p, m)) return;
  const look = LOOKS[p.kind];
  const img = look ? (look.kind === 'prop' ? propImg(a, look.id) : npcImg(a, look.id)) : null;
  const walker = !!look?.walker;
  const flip = walker ? p.tx < 0 : p.vx < 0;
  const still = walker || ['nuage', 'montgolfiere', 'enclume', 'aimant', 'enceinte'].includes(p.kind);
  const rot = still ? 0 : p.kind === 'pile' ? p.angle - Math.PI / 4 : p.angle;
  if (img && look) drawCentered(g, img, p.x, p.y, look.w, rot, walker && flip);
  else if (!(look?.art && drawWeaponArt(g, look.art, p.x, p.y, look.w, rot, walker && flip))) {
    g.fillStyle = '#222';
    g.beginPath();
    g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    g.fill();
  }
  fuseLabel(g, p);
}

export function drawProjectiles(g: CanvasRenderingContext2D, m: Match, a: MatchAssets): void {
  for (const p of m.world.projs) drawProjectile(g, p, m, a);
}
