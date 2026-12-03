/* Ce qui se passe pendant une image et que le rendu, le son et les invités doivent savoir :
   le terrain qui change, les explosions, les dégâts, les annonces. */

export type GameEvent =
  | { e: 'boom'; x: number; y: number; r: number; carve: boolean }
  | { e: 'hurt'; id: number; n: number; x: number; y: number }
  | { e: 'heal'; id: number; n: number; x: number; y: number }
  | { e: 'splash'; x: number; y: number; big: boolean }
  | { e: 'fire'; weapon: string; x: number; y: number }
  | { e: 'bounce'; x: number; y: number; v: number }
  | { e: 'jump'; id: number }
  | { e: 'death'; id: number; x: number; y: number }
  | { e: 'pickup'; id: number; what: string; x: number; y: number }
  | { e: 'raid'; x: number; dir: number }
  | { e: 'shot'; x0: number; y0: number; x1: number; y1: number }
  | { e: 'turn'; team: number; char: number }
  | { e: 'say'; text: string }
  | { e: 'teleport'; x0: number; y0: number; x1: number; y1: number }
  | { e: 'sound'; name: string }
  /** petit trou creusé sans explosion (taupe, marteau-piqueur, chalumeau, braises) */
  | { e: 'dig'; x: number; y: number; r: number }
  /** lasso lancé, rayon de la boule disco, éclair du nuage */
  | { e: 'rope'; x0: number; y0: number; x1: number; y1: number }
  | { e: 'beamray'; x0: number; y0: number; x1: number; y1: number; hue: number }
  | { e: 'zap'; x0: number; y0: number; x1: number; y1: number }
  /** onde de l'enceinte */
  | { e: 'pulse'; x: number; y: number; r: number };

export type EventSink = (ev: GameEvent) => void;
