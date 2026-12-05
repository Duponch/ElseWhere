# Réglages de la Gouache dans le Pastel — 5 décembre 2026

## La demande

Saf veut retrouver en Pastel les réglages de la Gouache : contours, imperfection du remplissage, usure, relief. Sans coût supplémentaire quand ils restent à zéro.

Deux étapes, intégrées le même jour : d'abord les contours, puis le relief, l'usure et l'imperfection du remplissage. Le Pastel a maintenant les sept réglages de la Gouache.

## Ce qui change pour le joueur

Options → Graphismes, avec le style Pastel, affiche les mêmes sept curseurs que la Gouache : « Relief empâtement gouache », « Contours noirs », « Contours carton d'origine », « Épaisseur des contours », « Irrégularité du trait », « Usure et écaillage des arêtes » et « Imperfection du remplissage des contours ». Seule la case « Imperfection du remplissage des arbres » reste propre à la Gouache.

Chaque style a ses propres valeurs. Le Pastel part de zéro : sans réglage, l'image est exactement celle d'avant. Changer un curseur du Pastel ne touche pas la Gouache, et inversement. Les valeurs du Pastel sont enregistrées dans la même préférence du navigateur (`pastel`), jamais dans une sauvegarde de partie.

- **Contours :** le trait de la Gouache (même tracé le long des faces, même épaisseur physique, même brosse sèche), d'une couleur unie en Pastel, encre noire ou kraft.
- **Imperfection du remplissage :** comme en Gouache, la couleur ne va pas tout à fait jusqu'aux arêtes et laisse voir le papier kraft, teinté par la couleur de l'objet.
- **Relief :** le même empâtement que la Gouache, tiré du papier et de la peinture génériques. Comme en Gouache, il est discret et s'efface aux zooms éloignés (palier de détail du relief).
- **Usure et écaillage :** les mêmes coques d'usure que la Gouache, sur les humains, les animaux et les arbres. Comme en Gouache, elles n'apparaissent qu'avec des contours carton et une imperfection du remplissage non nuls.

L'atelier des assets (`assets.html`) suit la même règle : « Réglages Pastel » montre les sept curseurs quand le Pastel est choisi.

## Comment

- `native-preferences.ts` : valeurs propres au Pastel (`pastel`), `activeStyleControls`, opacité de l'encre (`styleLineAlpha`, même calcul que `referenceEdgeVisuals`), et un test par effet levé : `pastelInkActive`, `pastelPaperActive` (remplissage ou relief), `pastelReliefActive`, `pastelWearActive`, `pastelEffectsActive`. `strokeTableControls` donne la largeur et l'irrégularité des tables de traits préparées.
- Clé de pipeline : l'encre (`:pastel-ink`), le papier (`:pastel-paper`) et le relief (`:pastel-relief`) du Pastel sont des frontières de fonctionnalité, comme le relief de la Gouache. L'usure du Pastel rejoint le segment d'usure commun, car les deux styles dessinent les mêmes coques.
- `graphics-style.ts` : un interrupteur partagé `strokeEncoding` pour le trait, toujours à 1 en Gouache, à 1 en Pastel seulement si ses contours sont levés. Les uniformes d'encre, l'intensité du relief et l'usure (étendue, opacité) suivent le style affiché. Les coques d'usure s'affichent en Gouache, ou en Pastel une fois son usure levée ; à zéro, le Pastel garde l'étendue de la Gouache, si bien qu'afficher le Pastel ne recalcule pas les coques.
- `surfaces/PastelPaper.ts` : le papier propre au Pastel. C'est le papier générique de la Gouache (couleur kraft, couverture du remplissage et, avec le relief, hauteurs du papier et de la peinture), peint une fois en 512 × 512, seulement quand le remplissage ou le relief du Pastel est levé. Le réservoir de peinture de la Gouache n'est jamais touché. Bouger le curseur de remplissage rejoue seulement le masque de couverture, après la même courte pause que la Gouache.
- `SharedPaintSurface.ts` : le trait est appliqué après le choix du style, derrière son interrupteur. La couleur du Pastel passe par son papier quand le remplissage ou le relief est levé, et le relief du Pastel a ses propres sondes de hauteur, construites seulement dans ce cas. En Gouache, le calcul est inchangé.
- Producteurs d'encre (humains, animaux, roches, modèles naturels) : leur trait s'allume sur `strokeEncoding` au lieu de l'encodage Gouache. Les plantes et les cultures appliquent la teinte d'instance dans leur fonction de trait, si bien que leur Pastel garde sa couleur.
- Les copies « Pastel pures » (surfaces préparées, acteurs, atlas des plantes, arbres nommés) ne portent aucun de ces effets. Dès qu'un effet du Pastel est levé, leurs propriétaires choisissent les graphes Source, comme pour le relief et l'usure de la Gouache.

## Coût

**À zéro (réglage par défaut), aucun coût ajouté.** La branche du trait n'est pas exécutée. Aucun papier n'est peint, aucune texture n'est créée, aucune sonde de relief n'est construite. La clé de pipeline ne change pas, et les coques d'usure et les tables de traits ne bougent pas. L'image est identique au pixel près à celle de main (voir plus bas).

**Effets levés : le coût de la Gouache, ou moins.**
- Contours : le noyau de trait tourne près des arêtes, comme en Gouache.
- Remplissage : une lecture de texture de plus par pixel, et une texture de 512 × 512 (1 Mio et ses niveaux de détail).
- Relief : trois sondes de hauteur, comme la Gouache, et deux textures de 512 × 512 (0,25 Mio chacune).
- Usure : les mêmes coques et cartes d'arête que la Gouache.
- Dans tous les cas, le Pastel passe par les graphes Source, comme la Gouache avec son relief ou son usure.

Lever un effet est une frontière : les graphes et, selon le cas, le papier (une peinture de 512 × 512) ou les cartes de brosse sont préparés une fois. Ensuite, bouger un curseur ne change que des uniformes. Le remplissage rejoue seulement son masque, et l'épaisseur ou l'irrégularité du trait reconstruisent les tables de traits préparées, comme en Gouache.

Aucune mesure d'images par seconde n'a été faite : la machine était chargée (lots Codex en cours, environ 1,3 Gio de mémoire libre), et à zéro rien ne change à mesurer.

**Constat, inchangé par ce lot :** avec les réglages par défaut de la Gouache (relief 100 %, usure 75 %), le Pastel construit déjà le graphe de relief et les coques d'usure de la Gouache, cachés. Il utilise aussi les graphes Source plutôt que ses copies préparées. N'en tenir compte qu'en Gouache rendrait le Pastel moins coûteux, mais un changement de style reconstruirait alors les graphes. C'est une piste pour plus tard, pas une régression.

## Limites

- L'encre du Pastel est d'une couleur unie (noir ou kraft). La Gouache prend la couleur de ses pigments préparés ; le Pastel n'en a pas.
- Le papier du Pastel est le papier générique, le même pour tous les objets, comme la texture du Pastel. La Gouache, elle, a des papiers propres à certains modèles (animaux, humains).
- Comme en Gouache, le relief est discret. De près, sur un mur, il change à peu près autant de pixels dans les deux styles, d'au plus 2 niveaux.
- Comme en Gouache, le mécanoïde n'est pas touché par le remplissage, et les massifs rocheux n'ont ni relief ni remplissage.
- Le remplissage des arbres en Pastel suit le réglage général ; la case propre aux arbres reste réservée à la Gouache.

## Vérifications

- Typage complet sans erreur.
- `tests/pastel-ink-controls.test.ts`, sept tests :
  - valeurs propres au Pastel et leurs bornes ;
  - opacité de l'encre égale à celle du rendu ;
  - frontières de pipeline de l'encre, du papier, du relief et de l'usure ;
  - tables de traits ;
  - uniformes, coques d'usure et relief selon le style ; la Gouache ne bouge pas, même avec des valeurs Pastel enregistrées ;
  - papier peint seulement quand il sert, remplissage rejoué après la pause, papier retiré à zéro.
- Tests liés au rendu, aux surfaces, aux préférences et à l'atelier : 132 fichiers et 657 tests après la première étape, 660 après la seconde. Tous verts, en quatre lots avec un seul processus de test (les 7 autres fichiers listés sont des tests retirés).
- Contrôle à l'écran dans l'atelier (Chromium WebGPU, serveur privé, captures dans `tmp/pastel-ink-20261205/`).
  - Première étape, contours (quatorze vues : vue d'ensemble, humain, lièvre, cerf, mécanoïde, chêne, peuplier, herbe, riz, granite, fragment de roche, mur en bois, petit cratère et pavage) :
    - Pastel à zéro identique au pixel près au kit de main ; seul le titre du panneau différait.
    - Encre visible à 80 % de contours noirs, trait kraft à 65 % de contours carton.
    - Retour à zéro identique au pixel près.
  - Seconde étape (huit vues : humain, cerf, mécanoïde, chêne, riz, mur, fragment de roche et pavage) :
    - Pastel à zéro identique au pixel près au kit de main.
    - Remplissage à 60 % : papier kraft visible au bord des faces, comme en Gouache (le mécanoïde reste inchangé dans les deux styles).
    - Relief à 150 % : discret à ces distances, comme en Gouache (au plus 239 pixels d'un niveau en Gouache).
    - Usure à 75 % avec contours carton à 65 % : arêtes usées visibles.
    - Retour à zéro identique au pixel près.
    - Relief de près : sur le mur, l'humain et le pavage, le Pastel change 109 284, 8 084 et 74 782 pixels contre 98 658, 6 594 et 65 906 en Gouache, d'au plus 2 niveaux dans les deux styles.
