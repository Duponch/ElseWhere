# Contours de la Gouache dans le Pastel — 5 décembre 2026

## La demande

Saf veut retrouver en Pastel les réglages de la Gouache : contours, imperfection du remplissage, usure, relief. Sans coût supplémentaire quand ils restent à zéro.

Cette première étape couvre les contours : contours noirs, contours carton d'origine, épaisseur et irrégularité du trait. L'usure, l'imperfection du remplissage et le relief viendront ensuite.

## Ce qui change pour le joueur

Options → Graphismes, avec le style Pastel, affiche maintenant quatre curseurs : « Contours noirs », « Contours carton d'origine », « Épaisseur des contours » et « Irrégularité du trait ». La Gouache garde ses sept curseurs.

Chaque style a ses propres valeurs. Le Pastel part de zéro : sans réglage, l'image est exactement celle d'avant. Changer un curseur du Pastel ne touche pas la Gouache, et inversement. Les valeurs du Pastel sont enregistrées dans la même préférence du navigateur (`pastel`), jamais dans une sauvegarde de partie.

Le trait est celui de la Gouache : même tracé le long des faces, même épaisseur physique, même brosse sèche. En Pastel, sa couleur est unie (encre noire ou kraft) : le Pastel n'a pas de pigments Gouache préparés.

L'atelier des assets (`assets.html`) suit la même règle : « Réglages Pastel » montre les quatre curseurs quand le Pastel est choisi.

## Comment

- `native-preferences.ts` : valeurs propres au Pastel (`pastel`), `activeStyleControls`, opacité de l'encre (`styleLineAlpha`, même calcul que `referenceEdgeVisuals`), `pastelInkActive`, et `strokeTableControls` (largeur et irrégularité des tables de traits préparées).
- `graphics-style.ts` : un interrupteur partagé `strokeEncoding`, toujours à 1 en Gouache, à 1 en Pastel seulement si ses contours sont levés. Les uniformes d'encre (opacité, couleurs, largeur, irrégularité) suivent le style actif. Les cartes de brosse sèche sont aussi préparées en Pastel quand l'encre y est active.
- Producteurs d'encre (humains, animaux, roches, modèles naturels) : leur trait s'allume sur `strokeEncoding` au lieu de l'encodage Gouache.
- `SharedPaintSurface.ts` : le trait est appliqué après le choix du style, derrière l'interrupteur. En Gouache, le calcul est identique. Les plantes et les cultures, qui annulent la teinte d'instance autour du trait, appliquent cette teinte dans leur fonction de trait, si bien que leur Pastel garde sa couleur.
- Les copies « Pastel pures » (surfaces préparées, acteurs, atlas des plantes, arbres nommés) n'ont pas de trait. Quand l'encre Pastel est active, leurs propriétaires choisissent les graphes Source qui le dessinent, comme pour le relief et l'usure. Le passage de zéro à une valeur positive est une frontière de fonctionnalité (`:pastel-ink` dans la clé de pipeline), comme le relief.

## Coût

**À zéro (réglage par défaut), aucun coût ajouté.** L'interrupteur `strokeEncoding` vaut 0 : la branche du trait, uniforme pour toute l'image, n'est pas exécutée. La clé de pipeline ne change pas, les copies Pastel préparées restent utilisées, aucune carte de brosse n'est préparée et aucune table de traits n'est reconstruite. L'image est identique au pixel près à celle de main (voir plus bas).

**Encre levée : le coût de la Gouache sans son relief.** Le Pastel passe alors par les mêmes graphes Source que lorsqu'on lève son relief ou son usure : le noyau de trait tourne près des arêtes, comme en Gouache. Le passage de zéro à une valeur positive prépare une fois les graphes et les cartes de brosse (comme le relief). Ensuite, bouger un curseur ne change que des uniformes, sauf l'épaisseur et l'irrégularité, qui reconstruisent les tables de traits préparées, comme en Gouache.

Aucune mesure d'images par seconde n'a été faite : la machine était chargée (deux lots Codex en cours, environ 1,3 Gio de mémoire libre), et à zéro rien ne change à mesurer.

## Limites

- L'encre Pastel est d'une couleur unie (noir ou kraft). La Gouache prend la couleur de ses pigments préparés ; le Pastel n'en a pas.
- Encre levée, les surfaces préparées sans trait (surfaces, acteurs, atlas des plantes, arbres nommés) laissent la place aux graphes Source. Le coût est alors celui de ces graphes, comme pour le relief ou l'usure du Pastel.
- L'usure, l'imperfection du remplissage et le relief ne sont pas encore dans le Pastel : ce sera la deuxième étape.

## Vérifications

- Typage complet : aucune erreur dans ce lot. Une erreur antérieure, sans rapport, existe sur main dans `tests/room-facing.test.ts` (ligne 50, `p.sx` peut être indéfini), venue du lot des rotations.
- Nouveau test `tests/pastel-ink-controls.test.ts` : valeurs propres du Pastel et bornes, opacité de l'encre égale à celle du rendu, frontière de pipeline, tables de traits, uniformes en Gouache et en Pastel (la Gouache ne bouge pas, même avec des valeurs Pastel enregistrées).
- Tests liés au rendu, aux surfaces, aux préférences et à l'atelier : 132 fichiers, 657 tests, tous verts, en quatre lots avec un seul processus de test (les 7 autres fichiers listés sont des tests retirés).
- Contrôle à l'écran dans l'atelier (Chromium WebGPU, serveur privé, captures dans `tmp/pastel-ink-20261205/`) :
  - Quatorze vues : vue d'ensemble, humain, lièvre, cerf, mécanoïde, chêne, peuplier, herbe, riz, granite, fragment de roche, mur en bois, petit cratère et pavage.
  - Pastel à zéro contre le kit de main : toutes identiques au pixel près. Les 278 seuls pixels différents sont le titre du panneau, « Réglages Pastel » au lieu de « Réglages Gouache ».
  - Contours noirs à 80 % : l'encre apparaît sur chacune. Contours carton à 65 % (humain, lièvre, chêne, peuplier, mur) : trait kraft clair. Le riz et l'herbe gardent leur couleur sous le trait.
  - Retour à zéro : toutes les vues rapprochées redeviennent identiques au pixel près. Seule la vue d'ensemble diffère, par la fiche de sélection restée ouverte dans le panneau, pas par la 3D.
  - Le panneau ne montre en Pastel que les quatre curseurs de contour.
