/* Toutes les sortes de projectiles (l'ordre sert au codage réseau). */
export const PROJ_KINDS = [
  'pile',
  'bidon',
  'baril',
  'frisbee',
  'bulle',
  'boomerang',
  'fusee',
  'etincelle',
  'chewing',
  'petanque',
  'disco',
  'nuage',
  'montgolfiere',
  'sac',
  'enclume',
  'voiture',
  'caribou',
  'aimant',
  'enceinte',
  'souffle',
  'aspi',
  'trounoir',
] as const;

/** Projectiles télécommandés pendant la phase « remote » (FEU les fait exploser). */
export const REMOTE_KINDS = ['voiture'];
