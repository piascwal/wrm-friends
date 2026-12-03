/* Les écrans simples : titre, menu principal, comment jouer. */
import { characterInfo, poseUrl } from '../assets/loader';
import type { Screen } from '../app/screen';
import { h } from './dom';

export function titleScreen(start: () => void): Screen {
  const heroes = h('div.title-heroes');
  for (const id of ['elo', 'lolo', 'soso', 'mat']) {
    void characterInfo(id).then((info) => {
      const url = info && poseUrl(info, 'head_ready');
      if (url) heroes.append(h('img', { src: url, alt: info.name }));
    });
  }
  const el = h(
    'div.screen.title-screen',
    { onclick: start },
    h('div.title-sky'),
    h('h1.logo', {}, h('span', {}, 'BOUM'), h('span.logo-2', {}, 'FRIENDS')),
    h('p.tagline', {}, 'Artillerie entre potes, tour par tour'),
    heroes,
    h('p.blink', {}, 'Touche l’écran pour jouer'),
  );
  return { el };
}

export interface MenuActions {
  local: () => void;
  lan: () => void;
  help: () => void;
  fullscreen: () => void;
}

export function menuScreen(a: MenuActions, installHint: string | null): Screen {
  const el = h(
    'div.screen.menu-screen',
    {},
    h('h1.logo.logo-small', {}, h('span', {}, 'BOUM'), h('span.logo-2', {}, 'FRIENDS')),
    h(
      'div.menu-list',
      {},
      h('button.btn.btn-big', { onclick: a.local }, 'Partie sur cet appareil'),
      h('button.btn.btn-big', { onclick: a.lan }, 'Jouer en Wi-Fi'),
      h('button.btn.btn-alt', { onclick: a.help }, 'Comment jouer'),
      h('button.btn.btn-alt', { onclick: a.fullscreen }, 'Plein écran'),
    ),
    installHint ? h('p.hint', {}, installHint) : null,
  );
  return { el };
}

const HELP: [string, string][] = [
  [
    'But',
    'Chaque équipe joue à tour de rôle avec un de ses potes. La dernière équipe (ou le dernier camp) debout gagne. Tomber à l’eau, c’est perdu pour ce pote.',
  ],
  [
    'Téléphone',
    'Flèches à gauche pour marcher, sauter (vers l’avant) et faire un salto arrière. À droite : viser plus haut ou plus bas, et FEU. Maintiens FEU pour charger la puissance, lâche pour tirer.',
  ],
  [
    'Caméra',
    'Glisse un doigt sur le décor pour regarder ailleurs, pince pour zoomer. Double touche : retour sur le pote qui joue. Sur ordinateur : glisser à la souris et molette.',
  ],
  [
    'Armes',
    'Bouton ARMES. Certaines demandent de toucher la carte pour choisir la cible (nuage d’orage, enclume, trou noir, trampoline, échangeur). Les armes rares arrivent après quelques manches ou dans les caisses.',
  ],
  [
    'Clavier',
    'Flèches : marcher et viser. Entrée : sauter. Retour arrière : salto. Espace : tirer. 1 à 5 : minuterie. A ou Tab : armes. Échap : pause.',
  ],
  [
    'Le tour',
    'Après un tir, il te reste 3 secondes pour te mettre à l’abri. Si tu es blessé pendant ton tour, il s’arrête. Le vent dévie tout ce qui vole : beaucoup les objets légers (frisbee, bulle), peu les lourds (pétanque).',
  ],
  [
    'Grappin',
    'Tire vers une paroi : le pote s’accroche. Gauche et droite pour se balancer, haut et bas pour raccourcir ou allonger la corde, sauter pour lâcher. FEU relance le grappin.',
  ],
  [
    'Wi-Fi',
    'Un téléphone crée la partie, les autres la rejoignent sur le même Wi-Fi. Chaque appareil joue son équipe. Le CPU peut compléter.',
  ],
];

export function helpScreen(back: () => void): Screen {
  const el = h(
    'div.screen.help-screen',
    {},
    h(
      'div.screen-head',
      {},
      h('button.back', { onclick: back, 'aria-label': 'Retour' }, '◀'),
      h('h1', {}, 'Comment jouer'),
    ),
    h('div.help-body', {}, ...HELP.map(([t, d]) => h('section', {}, h('h2', {}, t), h('p', {}, d)))),
  );
  return { el, back };
}
