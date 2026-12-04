/* La pause : reprendre, couper le son, boutons à l'écran, quitter. */
import { padMode, setPadMode } from '../app/pwa';
import { setMuted, muted } from '../audio/synth';
import { h } from './dom';

/** Bouton qui affiche ou masque les boutons de jeu à l'écran (choix mémorisé). */
export function padToggle(changed: () => void = () => {}): HTMLElement {
  const label = () => (padMode() === 'on' ? 'Boutons à l’écran : affichés' : 'Boutons à l’écran : masqués');
  const b = h('button.btn.btn-alt', {}, label());
  b.addEventListener('click', () => {
    setPadMode(padMode() === 'on' ? 'off' : 'on');
    b.textContent = label();
    changed();
  });
  return b;
}

/** Bouton qui coupe ou remet le son (choix mémorisé). */
export function soundToggle(): HTMLElement {
  const label = () => (muted() ? 'Son : coupé' : 'Son : activé');
  const b = h('button.btn.btn-alt', {}, label());
  b.addEventListener('click', () => {
    setMuted(!muted());
    b.textContent = label();
  });
  return b;
}

export function pauseMenu(act: {
  resume: () => void;
  quit: () => void;
  padChanged: () => void;
}): HTMLElement {
  return h(
    'div.modal.pause',
    {},
    h(
      'div.panel',
      {},
      h('h2', {}, 'Pause'),
      h('button.btn', { onclick: act.resume }, 'Reprendre'),
      soundToggle(),
      padToggle(act.padChanged),
      h('button.btn.btn-alt', { onclick: act.quit }, 'Quitter la partie'),
    ),
  );
}
