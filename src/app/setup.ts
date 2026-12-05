/* Les réglages préparés dans le menu (équipes, règles), gardés d'une partie à l'autre. */
import { randomSeed } from '../sim/core/rng';
import {
  DEFAULT_RULES,
  TEAM_NAMES,
  resolveConfig,
  type MatchConfig,
  type Rules,
  type TeamConfig,
} from '../sim/match/config';

export interface TeamSetup {
  members: string[];
  /** 0 : humain ; 1 à 5 : CPU */
  cpu: number;
  camp: number;
}

export interface Setup {
  teams: TeamSetup[];
  perTeam: number;
  rules: Rules;
  /** version des réglages enregistrés (2 : carte « selon les joueurs » par défaut) */
  v?: number;
}

const KEY = 'boum-friends:setup';
const SETUP_VERSION = 2;

export const ALL_CHARS = [
  'elo',
  'lolo',
  'soso',
  'mat',
  'clem',
  'jbm',
  'roro',
  'bubu',
  'mar-1',
  'indianne',
  'tom',
  'roulie',
  'roulian',
  'jbg',
];

export function defaultSetup(): Setup {
  return {
    teams: [
      { members: ['elo', 'lolo', 'soso'], cpu: 0, camp: 0 },
      { members: ['mat', 'clem', 'jbm'], cpu: 3, camp: 1 },
    ],
    perTeam: 3,
    rules: { ...DEFAULT_RULES },
    v: SETUP_VERSION,
  };
}

export function loadSetup(): Setup {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Setup;
      if (Array.isArray(s.teams) && s.teams.length >= 2 && s.rules) {
        const rules = { ...DEFAULT_RULES, ...s.rules };
        // anciens réglages : la taille de carte passe à « selon les joueurs », la nouvelle valeur par défaut
        if (s.v !== SETUP_VERSION) rules.size = DEFAULT_RULES.size;
        return { ...s, rules, v: SETUP_VERSION };
      }
    }
  } catch {
    /* réglages illisibles : on repart des réglages par défaut */
  }
  return defaultSetup();
}

export function saveSetup(s: Setup): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* stockage indisponible */
  }
}

/** Nombres de potes par équipe proposés (un même pote peut revenir plusieurs fois). */
export const TEAM_SIZES = [1, 2, 3, 4, 5, 6, 7, 8];

/** Complète ou raccourcit les équipes au nombre de potes voulu, sans doublon si possible. */
export function fitMembers(s: Setup): void {
  const used = new Set(s.teams.flatMap((t) => t.members));
  for (const t of s.teams) {
    t.members = t.members.slice(0, s.perTeam);
    while (t.members.length < s.perTeam) {
      const free = ALL_CHARS.find((c) => !used.has(c)) ?? ALL_CHARS[t.members.length % ALL_CHARS.length]!;
      used.add(free);
      t.members.push(free);
    }
  }
}

export function teamConfigs(s: Setup, owners: number[] = []): TeamConfig[] {
  return s.teams.map((t, i) => ({
    name: TEAM_NAMES[i] ?? `Équipe ${i + 1}`,
    color: i,
    camp: t.camp,
    members: t.members.slice(0, s.perTeam),
    cpu: t.cpu,
    owner: owners[i] ?? 0,
  }));
}

export function toConfig(s: Setup, owners: number[] = []): MatchConfig {
  return resolveConfig(randomSeed(), teamConfigs(s, owners), s.rules);
}
