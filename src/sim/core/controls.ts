/* Les commandes d'un joueur pendant son tour : des boutons tenus (un octet, envoyé à chaque image par
   un invité) et des ordres ponctuels (choix d'arme, minuterie, cible). */

export const BTN = {
  left: 1,
  right: 2,
  up: 4,
  down: 8,
  jump: 16,
  back: 32,
  fire: 64,
} as const;

export type Buttons = number;

export const has = (b: Buttons, flag: number): boolean => (b & flag) !== 0;

export type Order =
  | { t: 'weapon'; id: string }
  | { t: 'fuse'; s: number }
  | { t: 'target'; x: number; y: number }
  | { t: 'skip' }
  | { t: 'surrender' };

/** Valide un ordre reçu du réseau (forme seulement : la partie vérifie le reste). */
export function readOrder(o: unknown): Order | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'weapon' && typeof m.id === 'string' && m.id.length < 24) return { t: 'weapon', id: m.id };
  if (m.t === 'fuse' && typeof m.s === 'number' && Number.isInteger(m.s) && m.s >= 1 && m.s <= 5)
    return { t: 'fuse', s: m.s };
  if (m.t === 'target' && Number.isFinite(m.x) && Number.isFinite(m.y))
    return { t: 'target', x: m.x as number, y: m.y as number };
  if (m.t === 'skip' || m.t === 'surrender') return { t: m.t };
  return null;
}
