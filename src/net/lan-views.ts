/* Les écrans du salon Wi-Fi : celui de l'hôte (il règle tout) et celui d'un invité (il choisit ses
   potes et attend le lancement). */
import type { Screen } from '../app/screen';
import { TEAM_SIZES, fitMembers } from '../app/setup';
import { openCharPicker } from '../ui/char-picker';
import { h } from '../ui/dom';
import { rulesPanel, rulesSummary } from '../ui/rules-panel';
import { teamCard } from '../ui/team-card';
import type { LanHost } from './host';
import type { HostMessage } from './protocol';

export function lanScreen(title: string, back: () => void, ...body: (Node | null)[]): Screen {
  const el = h(
    'div.screen.lan-screen',
    {},
    h(
      'div.screen-head',
      {},
      h('button.back', { onclick: back, 'aria-label': 'Retour' }, '◀'),
      h('h1', {}, title),
    ),
    h('div.lan-body', {}, ...body),
  );
  return { el, back };
}

export function hostLobbyView(host: LanHost, quit: () => void, start: () => void): Screen {
  const s = { teams: host.teams, perTeam: host.perTeam, rules: host.rules };
  const changed = () => {
    host.perTeam = s.perTeam;
    host.changed();
  };
  const holder = h('div');
  const cards = host.teams.map((t, i) =>
    teamCard(
      t,
      i,
      {
        cycleCpu: t.owner === 0 && i > 0 ? () => ((t.cpu = (t.cpu % 5) + 1), changed()) : null,
        cycleCamp: () => ((t.camp = (t.camp + 1) % host.teams.length), changed()),
        pick:
          t.owner === 0
            ? (k) =>
                openCharPicker(
                  holder,
                  host.teams.flatMap((x) => x.members),
                  (id) => ((t.members[k] = id), changed()),
                )
            : null,
        remove:
          t.owner === 0 && i > 0 && host.teams.length > 2 ? () => (host.teams.splice(i, 1), changed()) : null,
      },
      t.cpu === 0 ? t.who || 'hôte' : undefined,
    ),
  );
  const addCpu = () => {
    host.teams.push({ members: [], cpu: 3, camp: host.teams.length, owner: 0, who: '' });
    fitMembers(s);
    changed();
  };
  const counts = TEAM_SIZES.map((n) =>
    h(
      `button.seg${n === s.perTeam ? '.sel' : ''}`,
      { onclick: () => ((s.perTeam = n), fitMembers(s), changed()) },
      String(n),
    ),
  );
  const scr = lanScreen(
    'Ta partie',
    quit,
    holder,
    ...cards,
    host.teams.length < 4 ? h('button.btn.btn-alt', { onclick: addCpu }, '+ Équipe CPU') : null,
    h('div.row-label', {}, 'Potes par équipe', h('span.segs', {}, ...counts)),
    rulesPanel(host.rules, () => host.changed()),
    h('button.btn.btn-big.btn-go', { onclick: start }, 'LANCER LA PARTIE'),
    h(
      'p.hint',
      {},
      host.guestCount
        ? `${host.guestCount} invité${host.guestCount > 1 ? 's' : ''} connecté${host.guestCount > 1 ? 's' : ''}.`
        : 'Les autres ouvrent « Jouer en Wi-Fi » et voient ta partie.',
    ),
  );
  return scr;
}

export function guestLobbyView(
  msg: Extract<HostMessage, { t: 'lobby' }>,
  pick: (member: number, id: string) => void,
  quit: () => void,
): Screen {
  const holder = h('div');
  const taken = msg.teams.flatMap((t) => t.members);
  const cards = msg.teams.map((t, i) =>
    teamCard(
      { ...t, members: t.members.slice(0, msg.perTeam) },
      i,
      {
        cycleCpu: null,
        cycleCamp: null,
        pick: t.owner === msg.you ? (k) => openCharPicker(holder, taken, (id) => pick(k, id)) : null,
        remove: null,
      },
      t.owner === msg.you ? 'toi' : t.cpu === 0 ? t.who : undefined,
    ),
  );
  return lanScreen(
    'Salon',
    quit,
    holder,
    ...cards,
    h('p.hint', {}, `${rulesSummary(msg.rules)} · touche tes potes pour les changer · en attente de l’hôte…`),
  );
}
