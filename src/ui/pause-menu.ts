/* La pause : reprendre, couper le son, quitter. */
import { setMuted, muted } from '../audio/synth';
import { h } from './dom';

export function pauseMenu(act: { resume: () => void; quit: () => void }): HTMLElement {
  const sound = h('button.btn.btn-alt', {}, muted() ? 'Son : coupé' : 'Son : activé');
  sound.addEventListener('click', () => {
    setMuted(!muted());
    sound.textContent = muted() ? 'Son : coupé' : 'Son : activé';
  });
  return h(
    'div.modal.pause',
    {},
    h(
      'div.panel',
      {},
      h('h2', {}, 'Pause'),
      h('button.btn', { onclick: act.resume }, 'Reprendre'),
      sound,
      h('button.btn.btn-alt', { onclick: act.quit }, 'Quitter la partie'),
    ),
  );
}
