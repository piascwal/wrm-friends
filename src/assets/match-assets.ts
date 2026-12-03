/* Les images dont une partie a besoin : les potes des équipes, les objets du thème, les armes. */
import type { MatchConfig } from '../sim/match/config';
import { themeById } from '../sim/terrain/themes';
import { WEAPONS } from '../sim/weapons/catalog';
import { EMBEDDED } from '../render/look';
import { availableProps, loadCharacter, loadFamily, type CharacterAssets } from './loader';

export interface MatchAssets {
  chars: Map<string, CharacterAssets>;
  props: Map<string, HTMLImageElement[]>;
  npcs: Map<string, HTMLImageElement[]>;
}

/** Objets et animaux toujours utiles (armes, caisses, mines). */
const BASE_PROPS = [
  'caisse',
  'caisson',
  'baril',
  'tuile-bois',
  'arme-minidisc',
  'arme-tranche-ananas',
  'arme-fleche-ventouse',
];
const NPCS = ['pigeon', 'goeland', 'castor', 'mouton', 'bernache', 'caribou'];

export async function loadMatchAssets(cfg: MatchConfig): Promise<MatchAssets> {
  const charIds = [...new Set(cfg.teams.flatMap((t) => t.members))];
  const weaponProps = WEAPONS.filter((w) => w.icon.kind === 'prop').map((w) => w.icon.id);
  const theme = themeById(cfg.theme);
  const have = await availableProps();
  const propIds = [
    ...new Set([
      ...BASE_PROPS,
      ...weaponProps,
      ...theme.decor.map((d) => d.id),
      ...(EMBEDDED[cfg.theme] ?? []),
    ]),
  ].filter((id) => have.has(id));
  const [chars, props, npcs] = await Promise.all([
    Promise.all(charIds.map(async (id) => [id, await loadCharacter(id)] as const)),
    Promise.all(propIds.map(async (id) => [id, await loadFamily('props', id)] as const)),
    Promise.all(NPCS.map(async (id) => [id, await loadFamily('npcs', id)] as const)),
  ]);
  return {
    chars: new Map(chars.filter((c): c is [string, CharacterAssets] => !!c[1])),
    props: new Map(props),
    npcs: new Map(npcs),
  };
}
