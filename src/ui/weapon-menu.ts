/* Le sac d'armes : les armes par famille, avec leurs munitions ; celles qui ne sont pas encore
   disponibles sont grisées. Minuterie, passer son tour et abandonner en bas. */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import { canUse } from '../sim/match/teams';
import { CATEGORIES, WEAPONS, weaponById } from '../sim/weapons/catalog';
import { weaponArtUrl } from '../render/drawn';
import { weaponImg } from '../render/icons';
import { h } from './dom';

export interface WeaponMenuActions {
  pick: (id: string) => void;
  fuse: (s: number) => void;
  skip: () => void;
  surrender: () => void;
  close: () => void;
}

function icon(m: Match, a: MatchAssets, id: string): HTMLElement {
  const img = weaponImg(a, id, m.current?.charId);
  const art = weaponById(id)?.icon.draw;
  const src = img?.src ?? (art ? weaponArtUrl(art) : null);
  return src ? h('img.wm-icon', { src, alt: '' }) : h('span.wm-icon');
}

export function weaponMenu(m: Match, a: MatchAssets, act: WeaponMenuActions): HTMLElement {
  const team = m.currentTeam;
  const groups = CATEGORIES.map((cat) => {
    const cells = WEAPONS.filter((w) => w.cat === cat.id).map((w) => {
      const n = team.ammo[w.id] ?? 0;
      const ok = canUse(team, w.id, m.round) && !m.locked;
      const wait =
        m.round < w.delay ? `dans ${w.delay - m.round} manche${w.delay - m.round > 1 ? 's' : ''}` : '';
      return h(
        `button.wm-cell${w.id === m.weapon ? '.sel' : ''}${ok ? '' : '.off'}`,
        { title: w.desc, disabled: !ok, onclick: () => act.pick(w.id) },
        icon(m, a, w.id),
        h('span.wm-name', {}, w.name),
        h('span.wm-ammo', {}, wait || (n < 0 ? '∞' : `x${n}`)),
        h('span.wm-desc', {}, w.desc),
      );
    });
    return h('div.wm-group', {}, h('h3', {}, cat.name), h('div.wm-grid', {}, ...cells));
  });
  const fuses = [1, 2, 3, 4, 5].map((s) =>
    h(`button.wm-fuse${s === m.fuse ? '.sel' : ''}`, { onclick: () => act.fuse(s) }, `${s} s`),
  );
  return h(
    'div.modal.weapon-menu',
    { onclick: (e: Event) => e.target === e.currentTarget && act.close() },
    h(
      'div.wm-panel',
      {},
      h(
        'div.wm-head',
        {},
        h('h2', {}, 'Armes'),
        h('button.wm-close', { onclick: act.close, 'aria-label': 'Fermer' }, '✕'),
      ),
      h('div.wm-body', {}, ...groups),
      h(
        'div.wm-foot',
        {},
        h('span.wm-label', {}, 'Minuterie'),
        ...fuses,
        h('span.wm-sep'),
        h('button.wm-skip', { onclick: act.skip }, 'Passer'),
        h('button.wm-give', { onclick: act.surrender }, 'Abandonner'),
      ),
    ),
  );
}
