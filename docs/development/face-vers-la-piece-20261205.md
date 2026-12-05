# Face vers la pièce des objets non orientables — 5 décembre 2026

## Le retour

Dans Yes, et dans toute partie importée de RimWorld, certains radiateurs et certaines sculptures « regardent » le mur au lieu de la pièce.

## La cause

Dans RimWorld, ces bâtiments ne se tournent pas : leur orientation sauvegardée vaut toujours 0, et le jeu les dessine vus du sud. Elsewhere suit la même règle. Le moteur refuse toute autre orientation et les validateurs de sauvegarde l'exigent (par exemple `art-save.ts` pour les sculptures). L'import ne perd donc aucune information : elle n'existe pas dans RimWorld.

En 3D, un modèle a pourtant une face avant. À l'orientation 0, les modèles anciens du radiateur et des sculptures regardent le nord (−Z, dos à la caméra). Les nouveaux modèles regardent la caméra (+Z). Un radiateur posé contre un mur du nord regardait donc ce mur. Le défaut touchait aussi les parties normales, pas seulement les imports.

## La correction, affichage seul

`src/render/room-facing.ts` choisit la face visible d'après les cases voisines du monde complet :

- une case est un obstacle si elle porte un mur, un climatiseur, une aération ou un volume qui borde une pièce (`roomBarrierValue` = 1), de la roche, ou si elle sort de la carte ;
- chaque côté libre vaut 2 points, plus 1 si le côté opposé est un obstacle ;
- à égalité, l'ordre est la caméra (+Z), puis +X, puis −X, puis le nord.

Un objet adossé à un mur regarde donc la pièce. Un objet isolé regarde la caméra, comme le dessin de RimWorld vu du sud. Un objet dans un coin regarde la caméra si l'un des deux côtés libres y mène.

Objets concernés : radiateur, petite, grande et très grande sculpture, projecteur, pompe à humidité. Les autres objets non orientables sont symétriques ou portent des liaisons et des effets attachés : glacière passive, lampes, tables, conduits, portes, générateurs avec fumée. Ils ne changent pas.

Le monde, les sauvegardes, les règles, les empreintes et l'import gardent l'orientation 0. Aucun schéma ni migration. La correction s'applique aussi aux parties déjà importées, sans réimport.

## Mise à jour et coût

Le mobilier est produit par zones de 32 cases ; un changement de structure réécrit les zones à moins de deux cases (`furniture-zones.ts`). La face dépend des voisins directs, déjà dans cette portée. Un mur construit ou démoli à côté d'un radiateur le fait donc tourner, avec un résultat identique à une reconstruction complète (`tests/room-facing.test.ts`).

L'ensemble des murs n'est lu qu'une fois par production, et seulement si un objet concerné est produit. Rien n'est fait à l'image.

Limite : miner une roche voisine ne réécrit pas le mobilier. L'objet se retourne à la reconstruction suivante (rechargement, changement de style ou de modèles).

## Vérifications

- `tests/room-facing.test.ts` : choix de la face (mur, roche, bord de carte, coin, sculpture 2 × 2), grille du radiateur et nez du buste du côté de la pièce, mise à jour incrémentale égale à la reconstruction complète.
- Yes converti en lecture seule (`--ticks 0 --no-planet`), compte des objets dont la face touche un obstacle :

| Objets | Nombre | Anciens modèles avant | Nouveaux modèles avant | Après |
| --- | ---: | ---: | ---: | ---: |
| Radiateurs | 9 | 7 | 1 | 0 |
| Grandes sculptures | 10 | 3 | 6 | 0 |
| Petites sculptures | 4 | 0 | 4 | 0 |
| Projecteur | 1 | 0 | 0 | 0 |

## Deuxième retour : les objets orientables

Saf a ensuite vu dans Yes une commode en uranium tournée vers le mur. Sa consigne : la face principale de chaque objet doit regarder du bon côté quand la sauvegarde ne donne pas d'orientation ; une rotation écrite dans la sauvegarde, même peu heureuse, est gardée.

### Ce que dit la sauvegarde

RimWorld n'écrit `<rot>` que lorsqu'il ne vaut pas le nord (valeur par défaut de l'enregistrement). Dans Yes, les 456 rotations écrites valent 1, 2 ou 3, jamais 0. Une rotation absente vaut donc nord par omission.

### La commode : rotation écrite mais mal lue

La commode de Yes porte `<rot>2</rot>` (sud) contre un mur au nord : dans RimWorld, ses tiroirs regardent la pièce. Notre commode est posée dans le sens de son orientation et ses tiroirs s'ouvrent sur son grand côté, à l'orientation + 1. L'import prenait l'orientation 0, dont l'empreinte ne tombe pas sur les cases de RimWorld, puis la première autre orientation de même empreinte : 1, tiroirs vers le mur. L'autre orientation de même empreinte, 3, montre les tiroirs au sud.

`MODEL_FRONT_TURN` (`src/sim/room-front.ts`) déclare ce décalage pour la commode, et `placeRwsFootprint` vise l'orientation qui montre la face indiquée par RimWorld. Pour les quatre rotations, l'empreinte est exacte et la face suit la rotation (`tests/rws-furniture-front.test.ts`). Les autres meubles relus (chaises, fauteuils, canapés, tables de chevet, étagères, bibliothèques, armoire à outils, télévision, lits) ont déjà leur face dans le sens de leur orientation.

### Rotation absente

Pour les meubles dont la rotation ne change que l'image, dans Core comme ici (table de chevet, commode, petite et grande étagère, petite et grande bibliothèque, armoire à outils), l'import garde le nord par omission sauf si cette face touche un mur, de la roche ou le bord de la carte. Il choisit alors le meilleur côté libre qui garde exactement les mêmes cases, avec la même règle que l'affichage des objets non orientables. Le rapport d'import le signale. Une rotation écrite n'est jamais changée. Sièges, télévisions, lits et établis restent exclus : leur orientation compte pour le jeu.

### Sur Yes

| Objet | Rotation dans la sauvegarde | Avant | Après |
| --- | --- | --- | --- |
| Commode en uranium | sud, écrite | face au mur | face à la pièce |
| Armoire à outils | absente (nord) | face au mur | face à la pièce |
| Une table de chevet | sud, écrite | face au mur | inchangée |
| Une étagère | sud, écrite | face au mur | inchangée |

Ces deux derniers objets regardent un mur dans RimWorld aussi ; ils restent ainsi. Les 147 autres meubles orientables vérifiés ne touchent pas de mur par leur face.

Ces corrections s'appliquent à l'import : une partie déjà importée garde l'orientation enregistrée à son import. Il faut réimporter Yes pour voir la commode et l'armoire à outils retournées.
