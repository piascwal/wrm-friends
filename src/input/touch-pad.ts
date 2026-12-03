/* Les boutons à l'écran (téléphone) : marcher à gauche, sauter et salto au-dessus ; viser et tirer
   à droite. Plusieurs doigts à la fois ; chaque bouton reste appuyé tant que le doigt y est. */
import { BTN, type Buttons } from '../sim/core/controls';
import { h } from '../ui/dom';

const ICONS: Record<string, string> = {
  left: '<path d="M15 4 L7 12 L15 20" />',
  right: '<path d="M9 4 L17 12 L9 20" />',
  up: '<path d="M4 15 L12 7 L20 15" />',
  down: '<path d="M4 9 L12 17 L20 9" />',
  jump: '<path d="M5 18 Q10 4 19 9" /><path d="M14 5 L19 9 L14 12" />',
  back: '<path d="M19 18 Q14 2 6 8 Q3 11 6 14" /><path d="M4 9 L6 14 L11 12" />',
};

const svg = (name: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ''}</svg>`;

export class TouchPad {
  readonly el: HTMLElement;
  private held = 0;
  private readonly owners = new Map<number, number>();

  constructor() {
    const btn = (name: string, flag: number, label: string, extra = '') =>
      this.button(
        h(`button.pad-btn.pad-${name}${extra}`, {
          'aria-label': label,
          html: name === 'fire' ? 'FEU' : svg(name),
        }),
        flag,
      );
    this.el = h(
      'div.pad',
      {},
      h(
        'div.pad-l',
        {},
        btn('back', BTN.back, 'Salto arrière'),
        btn('jump', BTN.jump, 'Sauter'),
        btn('left', BTN.left, 'Gauche'),
        btn('right', BTN.right, 'Droite'),
      ),
      h(
        'div.pad-r',
        {},
        btn('up', BTN.up, 'Viser plus haut'),
        btn('down', BTN.down, 'Viser plus bas'),
        btn('fire', BTN.fire, 'Tirer'),
      ),
    );
  }

  private button(el: HTMLElement, flag: number): HTMLElement {
    const press = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      this.owners.set(e.pointerId, flag);
      this.held |= flag;
      el.classList.add('on');
    };
    const lift = (e: PointerEvent) => {
      if (this.owners.get(e.pointerId) !== flag) return;
      this.owners.delete(e.pointerId);
      if (![...this.owners.values()].includes(flag)) {
        this.held &= ~flag;
        el.classList.remove('on');
      }
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', lift);
    el.addEventListener('lostpointercapture', lift);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return el;
  }

  get buttons(): Buttons {
    return this.held;
  }

  /** Relâche tout (changement de tour, menu ouvert). */
  reset(): void {
    this.held = 0;
    this.owners.clear();
    for (const b of this.el.querySelectorAll('.on')) b.classList.remove('on');
  }
}
