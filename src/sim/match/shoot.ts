/* Le tir pendant le tour : charge de la puissance, armes à cible, grappin relancé en l'air, armes à
   plusieurs coups, munitions et passage au repli. */
import { BTN, has } from '../core/controls';
import { weaponById } from '../weapons/catalog';
import { fireWeapon } from '../weapons/fire';
import { releaseRope } from '../weapons/movers';
import type { CharInput } from '../world/character';
import type { Character } from '../world/types';
import type { Match } from './match';

const CHARGE_FRAMES = 95;

function consume(m: Match, id: string): void {
  const team = m.currentTeam;
  const n = team.ammo[id] ?? 0;
  if (n > 0) team.ammo[id] = n - 1;
}

/** Le tir part vraiment ; renvoie false s'il n'a pas pu avoir lieu. */
export function release(m: Match, c: Character): boolean {
  const def = weaponById(m.weapon);
  if (!def) return false;
  const team = m.currentTeam;
  if ((team.ammo[def.id] ?? 0) === 0) return false;
  if (def.target && !m.target) {
    m.world.emit({ e: 'say', text: 'Touche la carte pour choisir la cible' });
    return false;
  }
  // depuis la corde : on lâche, puis on tire (ou on relance le grappin)
  if (c.state === 'rope') releaseRope(c);
  const ok = fireWeapon(m.world, c, def.id, { power: m.power, fuse: m.fuse, target: m.target });
  m.power = 0;
  if (!ok) {
    if (def.target) m.world.emit({ e: 'say', text: 'Impossible ici' });
    return false;
  }
  if (!def.ends) {
    if (def.id !== 'grappin') consume(m, def.id);
    return true;
  }
  if (m.shotsLeft === def.shots) consume(m, def.id);
  m.shotsLeft--;
  m.locked = def.shots > 1;
  if (m.shotsLeft > 0) return true;
  if (def.id === 'castor' || def.id === 'goeland') {
    m.phase = 'remote';
    return true;
  }
  if (def.id === 'teleport' || def.id === 'planche') m.endTurnNow();
  else m.startRetreat();
  return true;
}

export function tryFire(m: Match, c: Character, inp: CharInput): void {
  const def = weaponById(m.weapon);
  if (!def) return;
  if (c.state === 'jet' && has(inp.pressed, BTN.fire) && def.id === 'reacteur') {
    c.state = 'air';
    return;
  }
  if (def.charge && c.state !== 'rope') {
    if (has(inp.pressed, BTN.fire)) {
      m.charging = true;
      m.power = 0;
    }
    if (m.charging && has(inp.held, BTN.fire)) {
      m.power = Math.min(1, m.power + 1 / CHARGE_FRAMES);
      if (m.power >= 1) {
        m.charging = false;
        release(m, c);
      }
    } else if (m.charging) {
      m.charging = false;
      release(m, c);
    }
    return;
  }
  if (has(inp.pressed, BTN.fire)) {
    m.power = def.charge ? 0.4 : 1;
    release(m, c);
  }
}
