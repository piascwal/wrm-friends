/* La manette (disposition standard) : croix ou stick gauche pour marcher et viser, A pour sauter,
   B pour le salto, X ou gâchette droite pour tirer (maintenir pour charger), Y pour les armes,
   Start pour la pause. Lue à chaque image. */
import { BTN, type Buttons } from '../sim/core/controls';
import type { KeyActions } from './keyboard';

const HELD: [number, number][] = [
  [12, BTN.up],
  [13, BTN.down],
  [14, BTN.left],
  [15, BTN.right],
  [0, BTN.jump],
  [1, BTN.back],
  [2, BTN.fire],
  [7, BTN.fire],
];
const DEAD = 0.5;

export class GamepadInput {
  buttons: Buttons = 0;
  private prev = new Set<number>();

  constructor(private readonly actions: Pick<KeyActions, 'weapons' | 'pause'>) {}

  /** Relit les manettes branchées ; à appeler une fois par image. */
  poll(): void {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    let b = 0;
    const now = new Set<number>();
    for (const p of pads) {
      if (!p) continue;
      p.buttons.forEach((btn, i) => btn.pressed && now.add(i));
      const [x = 0, y = 0] = p.axes;
      if (x < -DEAD) b |= BTN.left;
      if (x > DEAD) b |= BTN.right;
      if (y < -DEAD) b |= BTN.up;
      if (y > DEAD) b |= BTN.down;
    }
    for (const [i, bit] of HELD) if (now.has(i)) b |= bit;
    if (now.has(3) && !this.prev.has(3)) this.actions.weapons();
    if ((now.has(9) && !this.prev.has(9)) || (now.has(8) && !this.prev.has(8))) this.actions.pause();
    this.prev = now;
    this.buttons = b;
  }
}
