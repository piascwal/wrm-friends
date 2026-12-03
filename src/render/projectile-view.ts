/* Les projectiles en vol : image de la banque quand elle existe, sinon un petit dessin. Le pote du
   super-plongeon est dessiné à la place de son projectile. */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import { CHAR_H, type Projectile } from '../sim/world/types';
import { drawFlame, drawWeaponArt } from './drawn';
import { drawCentered, npcImg, propImg } from './icons';
import { drawPose } from './sprite';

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
  cd: { kind: 'prop', id: 'arme-boitier-cd', w: 11 },
  disc: { kind: 'prop', id: 'arme-minidisc', w: 7 },
  baril: { kind: 'prop', id: 'baril', w: 14 },
  or: { kind: 'prop', id: 'tonneau-or', w: 14 },
  vache: { kind: 'prop', id: 'vache', w: 34 },
  frisbee: { kind: 'prop', id: 'arme-frisbee', w: 12 },
  pigeon: { kind: 'npc', id: 'pigeon', w: 16, walker: true },
  castor: { kind: 'npc', id: 'castor', w: 14, walker: true },
  mouton: { kind: 'npc', id: 'mouton', w: 15, walker: true },
  caribou: { kind: 'npc', id: 'caribou', w: 20, walker: true },
  goeland: { kind: 'npc', id: 'goeland', w: 18 },
  ananas: { kind: 'prop', id: 'arme-ananas', w: 11, art: 'ananas' },
  tranche: { kind: 'prop', id: 'arme-tranche-ananas', w: 8, art: 'tranche' },
  sauce: { kind: 'prop', id: 'arme-sauce-piquante', w: 10, art: 'sauce-piquante' },
  taupe: { kind: 'prop', id: 'arme-taupe', w: 13, art: 'taupe' },
  fleche: { kind: 'prop', id: 'arme-fleche-ventouse', w: 14, art: 'fleche' },
  meteore: { kind: 'prop', id: 'arme-meteore', w: 16, art: 'meteore' },
};

/** Sortes dont on affiche la minuterie au-dessus. */
const FUSE_LABEL = ['bidon', 'cd', 'ananas', 'baril'];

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

/** Ce qui n'a pas d'image : œuf, flamme, outils, super-plongeon. */
function drawSpecial(g: CanvasRenderingContext2D, p: Projectile, m: Match, a: MatchAssets): boolean {
  const f = m.world.frame;
  switch (p.kind) {
    case 'oeuf':
      g.fillStyle = '#2b2b2b';
      g.beginPath();
      g.ellipse(p.x, p.y, 3, 4, 0, 0, Math.PI * 2);
      g.fill();
      return true;
    case 'flamme':
      g.save();
      g.translate(p.x, p.y);
      drawFlame(g, 9, f + p.id * 7);
      g.restore();
      return true;
    case 'foreuse':
    case 'torche':
      g.fillStyle = p.kind === 'torche' ? '#7fd8ff' : '#c9b08a';
      for (let i = 0; i < 3; i++)
        g.fillRect(p.x + Math.sin(f * 1.3 + i * 2) * 6, p.y + Math.cos(f * 1.7 + i) * 4, 2, 2);
      return true;
    case 'plongeon': {
      const c = m.world.charById(p.owner);
      const ch = c && a.chars.get(c.charId);
      const facing = p.vx < 0 ? -1 : 1;
      const rot = facing > 0 ? p.angle + 0.3 : Math.PI - p.angle + 0.3;
      if (ch) drawPose(g, ch, 'jump_punch', p.x, p.y + 12, facing, CHAR_H, { rot: rot * facing });
      drawWeaponArt(g, 'cape', p.x - facing * 8, p.y - 2, 14, -facing * 0.6);
      return true;
    }
  }
  return false;
}

function drawProjectile(g: CanvasRenderingContext2D, p: Projectile, m: Match, a: MatchAssets): void {
  if (p.kind === 'meteore' && p.fuse > 0) return;
  if (drawSpecial(g, p, m, a)) return;
  const look = LOOKS[p.kind];
  const img = look ? (look.kind === 'prop' ? propImg(a, look.id) : npcImg(a, look.id)) : null;
  const walker = !!look?.walker;
  const flip = p.kind === 'castor' || p.kind === 'mouton' || p.kind === 'caribou' ? p.tx < 0 : p.vx < 0;
  const tilted = p.kind === 'pile' || p.kind === 'meteore';
  const rot = walker ? 0 : tilted ? p.angle - Math.PI / 4 : p.angle;
  if (p.kind === 'goeland') {
    const left = Math.cos(p.angle) < 0;
    if (img) drawCentered(g, img, p.x, p.y, look!.w, left ? p.angle - Math.PI : p.angle, left);
  } else if (img && look) drawCentered(g, img, p.x, p.y, look.w, rot, walker && flip);
  else if (!(look?.art && drawWeaponArt(g, look.art, p.x, p.y, look.w, rot))) {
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
