# Boum Friends

Jeu d'artillerie au tour par tour entre amis : deux équipes (ou plus) de petits personnages pixel art
s'affrontent sur une île générée au hasard, entièrement destructible, avec un arsenal farfelu tiré de la
banque de sprites. Se joue sur téléphone ou ordinateur, seul contre l'ordinateur, à plusieurs sur le même
appareil, ou à plusieurs sur le même Wi-Fi.

Jouer : https://piascwal.github.io/wrm-friends/ (installable : « Ajouter à l'écran d'accueil », fonctionne
ensuite hors ligne et en plein écran).

## Comment jouer

- Chaque équipe joue à son tour avec un de ses personnages. Le chrono du tour tourne en haut.
- Se déplacer, sauter (avant ou en arrière), viser (haut/bas), puis maintenir FEU pour doser la puissance.
- Le vent (flèche en haut) dévie les projectiles légers.
- Après le tir, quelques secondes pour se mettre à l'abri.
- Tomber à l'eau élimine. Au bout de quelques tours, la mort subite fait monter l'eau.
- Des caisses tombent du ciel : armes en plus ou soins.

Commandes :

| Action                              | Tactile                                    | Clavier                 | Manette              |
| ----------------------------------- | ------------------------------------------ | ----------------------- | -------------------- |
| Marcher                             | flèches gauche/droite                      | flèches ou Q/D          | croix ou stick       |
| Viser                               | flèches haut/bas                           | flèches ou Z/S          | croix ou stick       |
| Sauter / salto arrière              | boutons de saut                            | Entrée / Retour arrière | A / B                |
| Tirer (maintenir pour la puissance) | FEU                                        | Espace                  | X ou gâchette droite |
| Minuterie des grenades              | menu des armes                             | 1 à 5                   | menu des armes       |
| Armes                               | bouton d'armes                             | A ou Tab                | Y                    |
| Caméra                              | glisser, pincer, double-tap pour recentrer | molette, glisser        | -                    |
| Pause                               | bouton pause                               | Échap ou P              | Start                |

Les boutons à l'écran sont affichés partout par défaut (écrans de voiture compris) ; au clavier ou à la
manette, on peut les masquer dans Paramètres ou dans la pause. La caméra suit le pote actif de près ; on
dézoome au choix, et le double-tap revient au zoom d'origine.

Les armes à cible (nuage d'orage, enclume, téléporteur…) se visent en touchant le décor.

## Organisation

- `src/sim/` : la simulation, sans navigateur (tourne dans les tests et chez l'hôte réseau).
  - `core/` hasard, bruit, commandes ; `terrain/` masque du terrain, génération, thèmes ;
    `world/` personnages, physique, explosions, objets ; `weapons/` catalogue et tirs ;
    `match/` règles, tours, victoire ; `ai/` ordinateur.
- `src/render/` : rendu Canvas (fond en parallaxe, sol peint avec objets enfouis, acteurs, effets, HUD).
- `src/ui/`, `src/app/` : écrans, menus, boucle de jeu. `src/input/` : clavier, tactile, gestes caméra.
- `src/net/` : parties en Wi-Fi local avec `@piascwal/lan-kit` (l'hôte simule et envoie des instantanés).
- `scripts/sprites.mjs` : récupère les images de la banque (`npm run sprites`), selon `needs.json`.
- `public/sw.js` : mise en cache pour le hors-ligne (liste générée à la construction).

## Développer

```
npm ci
npm run sprites   # images de la banque dans public/assets
npm run dev       # #demo dans l'URL : partie entre ordinateurs
npm run check     # types, lint, tests (parties complètes entre IA sur chaque type de carte)
```

Chaque push sur `main` vérifie, construit et publie sur GitHub Pages.

## Plan par étapes

1. Version complète (faite) : génération de niveaux, 18 armes, IA à 5 niveaux, équipes et alliances,
   Wi-Fi local, PWA hors ligne.
2. Premiers retours (fait) : fin de tour qui restait bloquée, vrai salto arrière, 37 armes en 7 familles (remplacées ensuite)
   avec leur description dans le menu. Les armes sans image dans la banque sont dessinées en attendant :
   leurs prompts sont dans l'atelier de la banque (onglet Décor, « À créer »), et `needs.json` les demande
   déjà, donc elles apparaîtront à la construction qui suit leur ajout.
3. Deuxièmes retours (fait) : 31 armes, presque toutes inventées (bulle de savon, lasso, boomerang,
   boule disco, nuage d'orage, enclume, aimant, trou noir…), autour de quelques bases du genre (fusée,
   grenade, tir droit, mine, grappin) ; le vent sur tout ce qui vole, selon le poids ; la caméra reste sur
   l'impact avant de revenir ; jusqu'à 8 potes par équipe.
4. Troisièmes retours (fait) : caméra plus proche, boutons à l'écran partout (masquables), manette,
   taille de carte selon le nombre de potes ; outils pour sortir d'un trou ou rejoindre les autres
   (jetpack, chalumeau qui creuse en avançant, téléporteur), grenade des supporters, drone disco
   téléguidé, 5 s de repli après le tir ; retrait du souffleur, de l'aspirateur, de l'échangeur et de la conque.
5. Ensuite, selon les retours : réglages d'armes, nouveaux thèmes, sons, statistiques de fin de partie.
