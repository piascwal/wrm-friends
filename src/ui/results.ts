/* Fin de partie : le camp gagnant, ses potes qui fêtent ça, et les points de vie restants. */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import { teamHp } from '../sim/match/teams';
import { TEAM_COLORS } from '../render/look';
import { h } from './dom';

export function resultsPanel(
  m: Match,
  a: MatchAssets,
  act: { again: () => void; menu: () => void },
): HTMLElement {
  const winners = m.teams.filter((t) => t.cfg.camp === m.winner);
  const title =
    winners.length === 0
      ? 'Égalité !'
      : winners.length === 1
        ? `${winners[0]!.cfg.name} gagne !`
        : 'Victoire du camp !';
  const faces = m.world.chars
    .filter((c) => m.teams[c.team]!.cfg.camp === m.winner)
    .map((c) => {
      const ch = a.chars.get(c.charId);
      const img = ch?.poses.get('win')?.img ?? ch?.poses.get('idle')?.img;
      return img ? h('img.res-face', { src: img.src, alt: c.name }) : null;
    });
  const rows = m.teams.map((t, i) =>
    h(
      'div.res-row',
      { style: `--team:${TEAM_COLORS[i]}` },
      h('span.res-dot'),
      h('span.res-name', {}, t.cfg.name),
      h('span.res-hp', {}, t.surrendered ? 'abandon' : `${teamHp(m.world, i)} PV`),
    ),
  );
  return h(
    'div.modal.results',
    {},
    h(
      'div.panel',
      {},
      h('h2', {}, title),
      h('div.res-faces', {}, ...faces),
      h('div.res-rows', {}, ...rows),
      h('button.btn', { onclick: act.again }, 'Rejouer'),
      h('button.btn.btn-alt', { onclick: act.menu }, 'Menu'),
    ),
  );
}
