/* Choisir un pote parmi ceux de la banque (portraits). */
import { characterInfo, poseUrl } from '../assets/loader';
import { ALL_CHARS } from '../app/setup';
import { h } from './dom';

export function openCharPicker(parent: HTMLElement, taken: string[], pick: (id: string) => void): void {
  const close = (): void => modal.remove();
  const grid = h('div.picker-grid');
  const modal: HTMLElement = h(
    'div.modal.picker',
    { onclick: (e: Event) => e.target === e.currentTarget && close() },
    h(
      'div.panel',
      {},
      h('h2', {}, 'Choisis un pote'),
      grid,
      h('button.btn.btn-alt', { onclick: close }, 'Annuler'),
    ),
  );
  for (const id of ALL_CHARS) {
    const cell = h(`button.picker-cell${taken.includes(id) ? '.taken' : ''}`, {
      onclick: () => {
        close();
        pick(id);
      },
    });
    grid.append(cell);
    void characterInfo(id).then((info) => {
      if (!info) return;
      const url = poseUrl(info, 'portrait') ?? poseUrl(info, 'idle');
      cell.append(url ? h('img', { src: url, alt: info.name }) : '', h('span', {}, info.name));
    });
  }
  parent.append(modal);
}

/** Petit portrait d'un pote (bouton). */
export function portrait(id: string, onclick?: () => void): HTMLElement {
  const el = h('button.face', { onclick, 'aria-label': id });
  void characterInfo(id).then((info) => {
    if (!info) return;
    const url = poseUrl(info, 'head_ready') ?? poseUrl(info, 'portrait');
    if (url) el.append(h('img', { src: url, alt: info.name }));
    el.append(h('span', {}, info.name));
  });
  return el;
}
