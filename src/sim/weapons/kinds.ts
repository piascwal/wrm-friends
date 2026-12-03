/* Toutes les sortes de projectiles (l'ordre sert au codage réseau : ajouter à la fin). */
export const PROJ_KINDS = [
  'pile',
  'disc',
  'oeuf',
  'bidon',
  'cd',
  'baril',
  'pigeon',
  'vache',
  'frisbee',
  'or',
  'castor',
  'fleche',
  'ananas',
  'tranche',
  'sauce',
  'flamme',
  'taupe',
  'foreuse',
  'torche',
  'goeland',
  'mouton',
  'caribou',
  'meteore',
  'plongeon',
] as const;

/** Projectiles télécommandés pendant la phase « remote » (FEU les fait exploser). */
export const REMOTE_KINDS = ['castor', 'goeland'];
