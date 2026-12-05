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
