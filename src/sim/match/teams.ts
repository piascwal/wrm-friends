/* L'état d'une équipe pendant la partie : son inventaire d'armes et l'ordre de passage de ses potes. */
import { WEAPONS } from '../weapons/catalog';
import type { World } from '../world/world';
import type { TeamConfig } from './config';

export interface TeamState {
  cfg: TeamConfig;
  /** munitions par arme (-1 : illimité) */
  ammo: Record<string, number>;
  /** identifiants des personnages, dans l'ordre de passage */
  order: number[];
  /** prochain dans l'ordre */
  next: number;
  surrendered: boolean;
}

export function newTeam(cfg: TeamConfig, ids: number[]): TeamState {
  const ammo: Record<string, number> = {};
  for (const w of WEAPONS) ammo[w.id] = w.ammo;
  return { cfg, ammo, order: ids, next: 0, surrendered: false };
}

/** Points de vie cumulés d'une équipe. */
export const teamHp = (w: World, t: number): number =>
  w.chars.filter((c) => c.team === t && c.alive && c.state !== 'dead').reduce((s, c) => s + c.hp, 0);

export const teamAlive = (w: World, team: TeamState, t: number): boolean =>
  !team.surrendered && w.chars.some((c) => c.team === t && c.alive && c.state !== 'dead' && c.hp > 0);

/** Arme utilisable maintenant par cette équipe ? */
export function canUse(team: TeamState, id: string, round: number): boolean {
  const def = WEAPONS.find((w) => w.id === id);
  if (!def) return false;
  const n = team.ammo[id] ?? 0;
  return n !== 0 && round >= def.delay;
}

/** Le prochain pote vivant de l'équipe (et avance l'ordre). */
export function nextMember(w: World, team: TeamState): number {
  for (let i = 0; i < team.order.length; i++) {
    const id = team.order[(team.next + i) % team.order.length]!;
    const c = w.charById(id);
    if (c && c.alive && c.state !== 'dead' && c.hp > 0) {
      team.next = (team.next + i + 1) % team.order.length;
      return id;
    }
  }
  return -1;
}
