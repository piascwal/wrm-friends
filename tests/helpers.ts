import { Brain } from '../src/sim/ai/brain';
import {
  DEFAULT_RULES,
  resolveConfig,
  type MatchConfig,
  type Rules,
  type TeamConfig,
} from '../src/sim/match/config';
import { Match } from '../src/sim/match/match';

export function cpuTeams(n: number, members: number, level = 4): TeamConfig[] {
  const ids = ['lolo', 'soso', 'mat', 'elo', 'jbm', 'clem', 'roro', 'bubu'];
  return Array.from({ length: n }, (_, i) => ({
    name: `T${i}`,
    color: i,
    camp: i,
    members: ids.slice(i * members, i * members + members),
    cpu: level,
    owner: 0,
  }));
}

export function config(seed: number, teams: TeamConfig[], rules: Partial<Rules> = {}): MatchConfig {
  return resolveConfig(seed, teams, { ...DEFAULT_RULES, ...rules });
}

/** Fait jouer des CPU jusqu'à la fin (ou la limite d'images) ; renvoie la partie. */
export function playOut(cfg: MatchConfig, maxFrames: number): Match {
  const m = new Match(cfg);
  let brain = new Brain(cfg.teams[m.team]!.cpu);
  let turn = m.turns;
  for (let f = 0; f < maxFrames && m.phase !== 'over'; f++) {
    if (m.turns !== turn) {
      turn = m.turns;
      brain = new Brain(cfg.teams[m.team]!.cpu);
    }
    const { buttons, orders } = brain.tick(m);
    for (const o of orders) m.order(o);
    m.step(buttons);
  }
  return m;
}
