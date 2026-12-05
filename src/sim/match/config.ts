/* Réglages d'une partie : équipes (personnages de la banque, humain ou CPU, camp) et règles. */
import { Rng } from '../core/rng';
import { LAYOUTS, type LayoutId } from '../terrain/layouts';
import { THEMES, type ThemeId } from '../terrain/themes';

export interface TeamConfig {
  name: string;
  /** couleur : indice dans la palette des équipes */
  color: number;
  /** deux équipes du même camp sont alliées */
  camp: number;
  /** personnages (identifiants de la banque) */
  members: string[];
  /** 0 : humain ; 1 à 5 : niveau du CPU */
  cpu: number;
  /** appareil qui la joue : 0 = cet appareil (ou l'hôte), n = n-ième invité */
  owner: number;
}

export type MapSizeId = 'auto' | 'S' | 'M' | 'L';

export interface Rules {
  hp: number;
  /** durée d'un tour en secondes */
  turnTime: number;
  wind: boolean;
  crates: boolean;
  /** manche à partir de laquelle l'eau monte (0 : jamais) */
  suddenDeath: number;
  size: MapSizeId;
  theme: ThemeId | 'random';
  layout: LayoutId | 'random';
  /** barils et mines au départ : 0 aucun, 1 quelques-uns, 2 beaucoup */
  objects: 0 | 1 | 2;
}

export const DEFAULT_RULES: Rules = {
  hp: 100,
  turnTime: 45,
  wind: true,
  crates: true,
  suddenDeath: 12,
  size: 'auto',
  theme: 'random',
  layout: 'random',
  objects: 1,
};

export interface MatchConfig {
  seed: number;
  theme: ThemeId;
  layout: LayoutId;
  teams: TeamConfig[];
  rules: Rules;
}

/** Fixe le thème et la forme tirés au hasard (même résultat chez tous à partir de la graine). */
export function resolveConfig(seed: number, teams: TeamConfig[], rules: Rules): MatchConfig {
  const rng = new Rng(seed ^ 0x1234567);
  const theme = rules.theme === 'random' ? rng.pick(THEMES).id : rules.theme;
  const layout = rules.layout === 'random' ? rng.pick(LAYOUTS).id : rules.layout;
  return {
    seed,
    theme,
    layout,
    teams: teams.map((t) => ({ ...t, members: [...t.members] })),
    rules: { ...rules },
  };
}

export const TEAM_NAMES = ['Équipe rouge', 'Équipe bleue', 'Équipe verte', 'Équipe jaune'];
