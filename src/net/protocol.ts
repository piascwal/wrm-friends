/* Le protocole de Boum Friends en Wi-Fi : identité du jeu, annonce de partie, messages du salon et de
   la partie (canal fiable) ; boutons et instantanés passent par le canal de jeu (voir snapshot.ts). */
import { TEXTE_SUR, nettoiePseudo, type AppLan, type ValideContenu } from '@piascwal/lan-kit';
import type { TeamSetup } from '../app/setup';
import { readOrder, type Order } from '../sim/core/controls';
import type { MatchConfig, Rules } from '../sim/match/config';
import type { GameEvent } from '../sim/match/events';

/** À incrémenter à chaque changement incompatible des messages : les versions différentes ne se voient pas. */
export const PROTOCOL_VERSION = 1;
export const APP: AppLan = { id: 'boum-friends', version: PROTOCOL_VERSION };

export interface Announce {
  nom: string;
  joueurs: number;
  enCours: boolean;
}

export const validateAnnounce: ValideContenu<Announce> = (a) => {
  if (typeof a.nom !== 'string' || !TEXTE_SUR.test(a.nom)) return null;
  if (typeof a.joueurs !== 'number' || !Number.isInteger(a.joueurs) || a.joueurs < 1 || a.joueurs > 4)
    return null;
  if (typeof a.enCours !== 'boolean') return null;
  return { nom: a.nom, joueurs: a.joueurs, enCours: a.enCours };
};

/** Une équipe du salon : ses réglages, et qui la joue (0 : l'hôte, n : le n-ième invité). */
export interface LobbyTeam extends TeamSetup {
  owner: number;
  who: string;
}

export type HostMessage =
  | { t: 'lobby'; you: number; teams: LobbyTeam[]; perTeam: number; rules: Rules }
  | { t: 'start'; config: MatchConfig }
  | { t: 'ev'; evs: GameEvent[] }
  | { t: 'end' }
  | { t: 'bye' };

export type GuestMessage =
  { t: 'hello'; name: string } | { t: 'pick'; member: number; id: string } | { t: 'order'; o: Order };

const CHAR_ID = /^[a-z0-9-]{1,16}$/;

/** Valide un message d'invité (tout ce qui vient du réseau est suspect). */
export function readGuestMessage(o: unknown): GuestMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'hello' && typeof m.name === 'string')
    return { t: 'hello', name: nettoiePseudo(m.name, 'JOUEUR') };
  if (
    m.t === 'pick' &&
    typeof m.id === 'string' &&
    CHAR_ID.test(m.id) &&
    Number.isInteger(m.member) &&
    (m.member as number) >= 0 &&
    (m.member as number) < 4
  )
    return { t: 'pick', member: m.member as number, id: m.id };
  if (m.t === 'order') {
    const order = readOrder(m.o);
    return order ? { t: 'order', o: order } : null;
  }
  return null;
}

/** Message de l'hôte : on fait confiance à l'hôte choisi, mais on vérifie la forme. */
export function readHostMessage(o: unknown): HostMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'lobby' && Array.isArray(m.teams) && typeof m.you === 'number')
    return m as unknown as HostMessage;
  if (m.t === 'start' && m.config && typeof m.config === 'object') return m as unknown as HostMessage;
  if (m.t === 'ev' && Array.isArray(m.evs)) return m as unknown as HostMessage;
  if (m.t === 'end' || m.t === 'bye') return m as unknown as HostMessage;
  return null;
}
