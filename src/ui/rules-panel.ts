/* Les règles d'une partie : points de vie, durée du tour, carte, paysage, relief, barils et mines,
   vent, caisses, mort subite. Chaque ligne fait défiler ses choix. */
import type { Rules } from '../sim/match/config';
import { LAYOUTS } from '../sim/terrain/layouts';
import { THEMES } from '../sim/terrain/themes';
import { h } from './dom';

interface Choice<T> {
  label: string;
  values: { v: T; t: string }[];
  get: (r: Rules) => T;
  set: (r: Rules, v: T) => void;
}

const C = <T>(c: Choice<T>): Choice<unknown> => c as Choice<unknown>;

const CHOICES: Choice<unknown>[] = [
  C({
    label: 'Points de vie',
    values: [50, 100, 150, 200].map((v) => ({ v, t: String(v) })),
    get: (r) => r.hp,
    set: (r, v) => (r.hp = v),
  }),
  C({
    label: 'Durée du tour',
    values: [30, 45, 60, 90].map((v) => ({ v, t: `${v} s` })),
    get: (r) => r.turnTime,
    set: (r, v) => (r.turnTime = v),
  }),
  C({
    label: 'Carte',
    values: [
      { v: 'auto' as const, t: 'Selon les joueurs' },
      { v: 'S' as const, t: 'Petite' },
      { v: 'M' as const, t: 'Moyenne' },
      { v: 'L' as const, t: 'Grande' },
    ],
    get: (r) => r.size,
    set: (r, v) => (r.size = v),
  }),
  C({
    label: 'Paysage',
    values: [
      { v: 'random' as Rules['theme'], t: 'Au hasard' },
      ...THEMES.map((t) => ({ v: t.id as Rules['theme'], t: t.name })),
    ],
    get: (r) => r.theme,
    set: (r, v) => (r.theme = v),
  }),
  C({
    label: 'Relief',
    values: [
      { v: 'random' as Rules['layout'], t: 'Au hasard' },
      ...LAYOUTS.map((l) => ({ v: l.id as Rules['layout'], t: l.name })),
    ],
    get: (r) => r.layout,
    set: (r, v) => (r.layout = v),
  }),
  C({
    label: 'Barils et mines',
    values: [
      { v: 0 as const, t: 'Aucun' },
      { v: 1 as const, t: 'Quelques-uns' },
      { v: 2 as const, t: 'Beaucoup' },
    ],
    get: (r) => r.objects,
    set: (r, v) => (r.objects = v),
  }),
  C({
    label: 'Vent',
    values: [true, false].map((v) => ({ v, t: v ? 'Oui' : 'Non' })),
    get: (r) => r.wind,
    set: (r, v) => (r.wind = v),
  }),
  C({
    label: 'Caisses',
    values: [true, false].map((v) => ({ v, t: v ? 'Oui' : 'Non' })),
    get: (r) => r.crates,
    set: (r, v) => (r.crates = v),
  }),
  C({
    label: 'Mort subite',
    values: [8, 12, 20, 0].map((v) => ({ v, t: v ? `après ${v} manches` : 'Jamais' })),
    get: (r) => r.suddenDeath,
    set: (r, v) => (r.suddenDeath = v),
  }),
];

/** Le panneau des règles ; `changed` est appelé à chaque modification. */
export function rulesPanel(rules: Rules, changed: () => void, readOnly = false): HTMLElement {
  const rows = CHOICES.map((c) => {
    const value = h('span.rule-value');
    const show = () => (value.textContent = c.values.find((x) => x.v === c.get(rules))?.t ?? '');
    show();
    const btn = h(
      'button.rule',
      {
        disabled: readOnly,
        onclick: () => {
          const i = c.values.findIndex((x) => x.v === c.get(rules));
          c.set(rules, c.values[(i + 1) % c.values.length]!.v);
          show();
          changed();
        },
      },
      h('span.rule-label', {}, c.label),
      value,
    );
    return btn;
  });
  return h('div.rules', {}, ...rows);
}

const SIZE_NAMES: Record<Rules['size'], string> = {
  auto: 'selon les joueurs',
  S: 'petite',
  M: 'moyenne',
  L: 'grande',
};

export function rulesSummary(r: Rules): string {
  return `${r.hp} PV · ${r.turnTime} s · carte ${SIZE_NAMES[r.size]}`;
}
