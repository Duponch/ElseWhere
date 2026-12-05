# Kit d’assets d’Elsewhere

Ce dossier rassemble les modèles 3D du jeu pour un avis ou un travail de design. Il est régénéré par `npm run assets:kit` à chaque modification d’assets ; `manifeste.json` indique la version du jeu (commit) et la date.

## `atelier-assets.html` : voir tous les assets

- Une seule page, autonome : double-cliquer dessus suffit, sans installation ni connexion.
- Navigateur requis : **Chrome ou Edge récents** (la page utilise WebGPU). Firefox et Safari ne l’affichent pas encore correctement.
- Le premier affichage prend environ une minute : la page construit les modèles depuis le code du jeu.
- Glisser pour tourner, molette pour zoomer, clic droit pour se déplacer. La recherche à gauche rejoint un asset par son nom.
- « Texture » choisit le rendu Gouache ou Pastel du jeu ; « Réglages Gouache » ajuste le trait et la peinture.
- « Modèles » bascule entre les anciens modèles et les nouveaux (d'après la page de référence du 5 décembre). Le dossier voisin `kit-assets-nouveaux` contient les mêmes fichiers exportés avec les nouveaux modèles (`npm run assets:kit -- --models=new`).

## `glb/` : les modèles à modifier

- Un fichier `.glb` par asset, rangé par famille (`buildings`, `items-weapon`, `surfaces-built`…). Ils s’ouvrent dans Blender (Fichier › Importer › glTF 2.0), ainsi que dans la plupart des logiciels 3D.
- Unité : 1 = une case de la carte, soit environ 1 mètre. Chaque modèle est centré et posé sur le sol (Y = 0) ; l’avant d’une tourelle ou d’un meuble regarde vers +Z.
- Les couleurs sont des couleurs de sommets à plat. La peinture Gouache ou Pastel et les contours du jeu sont ajoutés par le moteur au rendu ; ils ne font pas partie des fichiers.
- Style du jeu : low poly, formes en blocs, peu de faces. Les objets posés au sol (armes, vêtements, nourriture) sont volontairement des silhouettes découpées très fines, comme du carton.

## Ce qui n’est pas encore exporté

Les humains, les animaux, leurs restes et une partie des plantes sont mis en forme par la carte graphique (squelettes animés, plantes au vent). Ils sont visibles dans la page, mais pas encore en `.glb`. La liste exacte, avec la raison, est dans `manifeste.json` (`status: "skipped"`).

## Retour des modifications

Les modèles du jeu sont écrits en code, comme des assemblages de blocs. Un modèle modifié dans Blender ne remplace pas directement celui du jeu : renvoyez le `.glb` modifié (ou des captures annotées), et la modification sera retranscrite dans le code. Plus le modèle reste fait de blocs simples, plus la reprise est fidèle.
