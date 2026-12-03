/* Début et fin des tours : vent, caisses parachutées, attente que tout s'arrête, morts (une petite
   explosion et une pierre tombale), montée des eaux, fin de partie. */
import { crateWeapon } from '../weapons/catalog';
import { charMoving } from '../world/character';
import { explode } from '../world/explosion';
import { objectsMoving } from '../world/objects';
import type { Match } from './match';
import { nextMember, teamAlive } from './teams';

const WATER_RISE = 16;

function dropCrate(m: Match): void {
  const w = m.world;
  const x = w.rng.range(w.terrain.w * 0.1, w.terrain.w * 0.9);
  const health = w.rng.chance(0.3);
  const o = w.addObject(health ? 'soin' : 'caisse', x, -30, { chute: true });
  if (!health) o.content = crateWeapon(w.rng.next());
  w.emit({
    e: 'say',
    text: health ? 'Une caisse de soin tombe du ciel !' : 'Une caisse d’armes tombe du ciel !',
  });
}

/** Camps encore en jeu. */
export function campsAlive(m: Match): Set<number> {
  const camps = new Set<number>();
  m.teams.forEach((t, i) => {
    if (teamAlive(m.world, t, i)) camps.add(t.cfg.camp);
  });
  return camps;
}

export function beginTurn(m: Match): void {
  const w = m.world;
  const n = m.teams.length;
  for (let k = 1; k <= n; k++) {
    const t = (m.team + k) % n;
    if (!teamAlive(w, m.teams[t]!, t)) continue;
    m.team = t;
    break;
  }
  m.turns++;
  // une manche : chaque équipe a joué une fois
  m.round = Math.floor((m.turns - 1) / n);
  m.charId = nextMember(w, m.currentTeam);
  const c = m.current;
  m.phase = 'intro';
  m.settleT = 0;
  m.timer = m.config.rules.turnTime * 60;
  m.shotsLeft = 1;
  m.locked = false;
  m.charging = false;
  m.power = 0;
  m.target = null;
  if ((m.currentTeam.ammo[m.weapon] ?? 0) === 0) m.weapon = 'pile';
  m.hpAtStart = c?.hp ?? 0;
  for (const ch of w.chars) {
    ch.pending = 0;
    ch.gear = '';
  }
  w.wind = m.config.rules.wind ? Math.round(w.rng.range(-1, 1) * 10) / 10 : 0;
  if (m.config.rules.crates && m.turns > 1 && w.rng.chance(0.35)) dropCrate(m);
  w.emit({ e: 'turn', team: m.team, char: m.charId });
  m.shotsLeft = 1;
}

function stillMoving(m: Match): boolean {
  const w = m.world;
  if (w.projs.length) return true;
  if (objectsMoving(w)) return true;
  return w.chars.some((c) => c.alive && charMoving(c));
}

const SHOW_TIME = 75;

/** Tout s'arrête net : projectiles retirés, potes posés là où ils sont. */
function freeze(m: Match): void {
  m.world.projs = [];
  for (const c of m.world.chars) {
    c.vx = c.vy = 0;
    c.knocked = false;
    c.still = c.state === 'dead' ? 99 : 0;
    if (c.state === 'air' || c.state === 'jet' || c.state === 'rope') {
      c.state = 'stand';
      c.rope = null;
    }
  }
  for (const o of m.world.objs) {
    o.vx = o.vy = 0;
    o.resting = true;
  }
}

/** Prochain mort à faire disparaître (un à la fois, pour qu'on voie chaque explosion). */
function nextDeath(m: Match): boolean {
  const c = m.world.chars.find((ch) => ch.alive && ch.state !== 'dead' && ch.hp <= 0);
  if (!c) return false;
  c.state = 'dead';
  c.rope = null;
  c.knocked = false;
  m.world.emit({ e: 'death', id: c.id, x: c.x, y: c.y });
  explode(m.world, c.x, c.y - 6, 24, 16);
  return true;
}

export function settleStep(m: Match): void {
  m.settleT++;
  const c = m.current;
  if (c?.state === 'jet') c.state = 'air';
  // un petit temps pour voir l'impact et les dégâts avant le tour suivant
  if (m.settleT < SHOW_TIME || stillMoving(m)) {
    // garde-fou : rien ne bloque une fin de tour plus de 8 s
    if (m.settleT < 60 * 8) return;
    freeze(m);
  }
  if (m.settleT % 40 !== 0 && m.settleT > SHOW_TIME) return;
  if (nextDeath(m)) {
    m.settleT = SHOW_TIME + 1;
    return;
  }
  const camps = campsAlive(m);
  if (camps.size <= 1) {
    m.phase = 'over';
    m.winner = camps.size === 1 ? [...camps][0]! : -1;
    m.world.emit({ e: 'say', text: 'Fin de la partie' });
    return;
  }
  const sd = m.config.rules.suddenDeath;
  if (sd > 0 && m.round >= sd) {
    m.world.seaY -= WATER_RISE;
    m.world.emit({ e: 'say', text: 'Mort subite : l’eau monte !' });
  }
  beginTurn(m);
}
