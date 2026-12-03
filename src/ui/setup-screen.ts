/* Les réglages d'une partie sur cet appareil : équipes (2 à 4, humain ou CPU, camps pour jouer en
   alliance), potes par équipe, règles. */
import type { Screen } from '../app/screen';
import { TEAM_SIZES, fitMembers, saveSetup, type Setup } from '../app/setup';
import { openCharPicker } from './char-picker';
import { h } from './dom';
import { rulesPanel } from './rules-panel';
import { teamCard } from './team-card';

export function setupScreen(s: Setup, play: () => void, back: () => void): Screen {
  const el = h('div.screen.setup-screen');
  const render = () => {
    saveSetup(s);
    const teams = s.teams.map((t, i) =>
      teamCard(t, i, {
        cycleCpu: () => {
          t.cpu = (t.cpu + 1) % 6;
          render();
        },
        cycleCamp: () => {
          t.camp = (t.camp + 1) % s.teams.length;
          render();
        },
        pick: (k) =>
          openCharPicker(
            el,
            s.teams.flatMap((x) => x.members),
            (id) => {
              t.members[k] = id;
              render();
            },
          ),
        remove:
          s.teams.length > 2
            ? () => {
                s.teams.splice(i, 1);
                s.teams.forEach((x) => (x.camp = Math.min(x.camp, s.teams.length - 1)));
                render();
              }
            : null,
      }),
    );
    const counts = TEAM_SIZES.map((n) =>
      h(
        `button.seg${n === s.perTeam ? '.sel' : ''}`,
        {
          onclick: () => {
            s.perTeam = n;
            fitMembers(s);
            render();
          },
        },
        String(n),
      ),
    );
    el.replaceChildren(
      h(
        'div.screen-head',
        {},
        h('button.back', { onclick: back, 'aria-label': 'Retour' }, '◀'),
        h('h1', {}, 'Nouvelle partie'),
      ),
      h(
        'div.setup-body',
        {},
        h(
          'div.setup-col',
          {},
          ...teams,
          s.teams.length < 4
            ? h('button.btn.btn-alt', { onclick: () => addTeam(s, render) }, '+ Ajouter une équipe')
            : null,
        ),
        h(
          'div.setup-col',
          {},
          h('div.row-label', {}, 'Potes par équipe', h('span.segs', {}, ...counts)),
          h('h2', {}, 'Règles'),
          rulesPanel(s.rules, () => saveSetup(s)),
        ),
      ),
      h('div.setup-foot', {}, h('button.btn.btn-big.btn-go', { onclick: play }, 'JOUER')),
    );
  };
  render();
  return { el, back };
}

function addTeam(s: Setup, render: () => void): void {
  s.teams.push({ members: [], cpu: 3, camp: s.teams.length });
  fitMembers(s);
  render();
}
