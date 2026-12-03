/* Le clavier : flèches pour marcher et viser, Entrée pour sauter, Retour arrière pour le salto,
   Espace pour tirer ; 1 à 5 pour la minuterie, A (ou Tab) pour les armes, Échap pour la pause. */
import { BTN, type Buttons } from '../sim/core/controls';

const KEYS: Record<string, number> = {
  ArrowLeft: BTN.left,
  ArrowRight: BTN.right,
  ArrowUp: BTN.up,
  ArrowDown: BTN.down,
  KeyQ: BTN.left,
  KeyD: BTN.right,
  KeyZ: BTN.up,
  KeyS: BTN.down,
  Enter: BTN.jump,
  Backspace: BTN.back,
  Space: BTN.fire,
};

export interface KeyActions {
  weapons: () => void;
  pause: () => void;
  fuse: (s: number) => void;
}

export class Keyboard {
  private held = new Set<string>();
  private readonly down = (e: KeyboardEvent) => this.onDown(e);
  private readonly up = (e: KeyboardEvent) => this.held.delete(e.code);
  private readonly blur = () => this.held.clear();

  constructor(private readonly actions: KeyActions) {
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.blur);
  }

  private onDown(e: KeyboardEvent): void {
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
    if (e.code in KEYS) {
      this.held.add(e.code);
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Tab' || e.code === 'KeyA') {
      e.preventDefault();
      this.actions.weapons();
    } else if (e.code === 'Escape' || e.code === 'KeyP') this.actions.pause();
    else if (/^Digit[1-5]$/.test(e.code)) this.actions.fuse(Number(e.code.slice(5)));
  }

  get buttons(): Buttons {
    let b = 0;
    for (const k of this.held) b |= KEYS[k] ?? 0;
    return b;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.blur);
  }
}
