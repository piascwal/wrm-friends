/* La carte d'une équipe dans les réglages : couleur, humain ou CPU, camp, ses potes. */
import { TEAM_NAMES } from '../sim/match/config';
import { TEAM_COLORS } from '../render/look';
import type { TeamSetup } from '../app/setup';
import { portrait } from './char-picker';
import { h } from './dom';

export interface TeamCardActions {
  /** null : non modifiable (invité réseau) */
  cycleCpu: (() => void) | null;
  cycleCamp: (() => void) | null;
  pick: ((member: number) => void) | null;
  remove: (() => void) | null;
}

const CAMPS = ['A', 'B', 'C', 'D'];

export function cpuLabel(cpu: number): string {
  return cpu === 0 ? 'Humain' : `CPU niveau ${cpu}`;
}

export function teamCard(t: TeamSetup, i: number, act: TeamCardActions, who?: string): HTMLElement {
  return h(
    'div.team-card',
    { style: `--team:${TEAM_COLORS[i]}` },
    h(
      'div.team-head',
      {},
      h('span.team-name', {}, TEAM_NAMES[i] ?? ''),
      who ? h('span.team-who', {}, who) : null,
      h('button.chip', { disabled: !act.cycleCpu, onclick: () => act.cycleCpu?.() }, cpuLabel(t.cpu)),
      h(
        'button.chip',
        { disabled: !act.cycleCamp, onclick: () => act.cycleCamp?.() },
        `Camp ${CAMPS[t.camp] ?? '?'}`,
      ),
      act.remove ? h('button.chip.chip-x', { onclick: act.remove, 'aria-label': 'Retirer' }, '✕') : null,
    ),
    h(
      'div.team-faces',
      {},
      ...t.members.map((id, k) => portrait(id, act.pick ? () => act.pick!(k) : undefined)),
    ),
  );
}
