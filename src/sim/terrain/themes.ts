/* Les thèmes de niveau, côté simulation : quels objets de la banque décorent la surface, et lesquels
   font partie du sol (destructibles, on peut marcher dessus). L'apparence est dans src/render/. */

export type ThemeId = 'foret' | 'plage' | 'neige' | 'lande' | 'festival' | 'volcan';

export interface DecorKind {
  /** identifiant de l'objet dans la banque */
  id: string;
  /** largeur dans les unités de la banque (un personnage mesure environ 21) */
  w: number;
  /** fréquence relative */
  f: number;
  solid: boolean;
}

const D = (id: string, w: number, f: number, solid = true): DecorKind => ({ id, w, f, solid });

export interface ThemeDef {
  id: ThemeId;
  name: string;
  decor: DecorKind[];
}

export const THEMES: ThemeDef[] = [
  {
    id: 'foret',
    name: 'Forêt',
    decor: [
      D('sapin', 34, 3),
      D('arbre', 34, 3),
      D('souche', 14, 2),
      D('fougere', 14, 3, false),
      D('buisson', 22, 2),
      D('tronc', 19, 1),
      D('rocher', 30, 1),
      D('plante', 9, 2, false),
    ],
  },
  {
    id: 'plage',
    name: 'Plage',
    decor: [
      D('palmier', 34, 4),
      D('parasol', 28, 2),
      D('transat', 24, 1),
      D('rocher', 30, 2),
      D('tonneau', 13, 1),
      D('figuier', 52, 1),
      D('torche', 6, 2, false),
      D('plante', 9, 2, false),
    ],
  },
  {
    id: 'neige',
    name: 'Banquise',
    decor: [
      D('sapin', 34, 3),
      D('erable-neige', 44, 2),
      D('rocher-neige', 30, 2),
      D('buisson-neige', 24, 2),
      D('cairn', 14, 1),
      D('tronc', 19, 1),
    ],
  },
  {
    id: 'lande',
    name: 'Lande bretonne',
    decor: [
      D('menhir', 14, 3),
      D('dolmen', 28, 1),
      D('cairn', 14, 2),
      D('lavande', 16, 3, false),
      D('rocher', 30, 2),
      D('buisson', 22, 2),
      D('fougere', 14, 2, false),
      D('arbre', 34, 1),
    ],
  },
  {
    id: 'festival',
    name: 'Festival en ville',
    decor: [
      D('voiture', 59, 2),
      D('pneus', 14, 2),
      D('poubelle', 11, 2),
      D('lampadaire', 15, 2),
      D('barriere', 22, 2),
      D('borne', 15, 1),
      D('enceinte-34', 26, 1),
      D('van', 56, 1),
      D('buvette', 42, 1),
      D('food-glace', 46, 1),
      D('platane', 50, 1),
      D('boite', 11, 1),
    ],
  },
  {
    id: 'volcan',
    name: 'Volcan',
    decor: [
      D('rocher', 30, 4),
      D('cairn', 14, 2),
      D('souche', 14, 2),
      D('feu', 14, 2, false),
      D('torche', 6, 2, false),
      D('tronc', 19, 1),
    ],
  },
];

export const themeById = (id: ThemeId): ThemeDef => THEMES.find((t) => t.id === id) ?? THEMES[0]!;
