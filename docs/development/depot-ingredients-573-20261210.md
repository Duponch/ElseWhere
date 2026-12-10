# Dépôt des ingrédients comme RimWorld — schéma 573 (10 décembre 2026)

## Ce qui change pour le jeu

Un colon qui exécute une commande de production (dépeçage, cuisine, couture, forge, art, armes, armures, prothèses, composants, crémation, fonte, destruction de vêtements) apporte chaque ingrédient sur la case de travail puis le lâche sur une case voisine. Jusqu’ici, seules les quatre cases au contact de la case de travail (et celles du poste) étaient admises, et il fallait qu’elles soient libres. Dès qu’elles étaient encombrées, par exemple par le cuir des carcasses précédentes que personne n’avait rangé, la commande attendait indéfiniment avec le message « Attend un artisan disponible ».

C’est ce qui affamait les colons de Yes au vaisseau : 1 456 unités de viande fraîche sur pied ou en carcasses, un poste de dépeçage avec une commande « toujours », et aucun dépeçage pendant tout le siège, parce que les cinq cases du poste portaient du cuir.

Depuis le schéma 573, le dépôt suit RimWorld (`Toils_JobTransforms.SetTargetToIngredientPlaceCell` et `IngredientPlaceCellsInOrder`) :

- quand les cases habituelles sont prises, le colon continue dans l’ordre de Core : les cases du poste, triées par distance à sa case d’interaction, puis les 200 premières cases de `GenRadial.RadialPattern` autour de cette case d’interaction (le motif radial exact était déjà repris pour les grottes, `local-cave-radial-256.ts`) ;
- il prend la première case où l’objet peut être posé ; comme dans Core, il lâche l’ingrédient depuis la case de travail sans marcher jusqu’à la case de dépôt ;
- la pièce inachevée des travaux longs (forge, art, armes, armures, prothèses, composants, couture) suit la même règle quand les cases voisines sont encombrées ;
- la validation des sauvegardes et les contrôles en cours de tâche acceptent ces cases plus lointaines.

## Adaptations

- Les cases habituelles (le poste et les quatre voisines de la case de travail) restent essayées en premier, dans leur ordre historique, et l’ordre de Core ne sert qu’au-delà. Un atelier peu encombré dépose donc exactement comme avant ; seul le cas qui bloquait change. Dans Core, l’ordre radial commence dès les cases du poste, ce qui ne diffère qu’entre cases au contact.
- Core fait apparaître la pièce inachevée sur la case de l’établi (`Toils_Recipe.MakeUnfinishedThingIfNeeded`) ; ici elle reste sur une case voisine, comme avant, et ne va plus loin que si les voisines sont prises.
- Un tas qui se trouve déjà sur la couronne historique (poste et quatre voisines) reste pris comme « déjà posé » et n’est pas déplacé. Core transporte chaque ingrédient même s’il est déjà près du poste ; étendre ce raccourci aux 200 cases aurait fait consommer sur place tout tas situé à moins de huit cases, sans transport.
- Quand aucune des 200 cases n’accepte l’objet, Core le pose sur la première case où il peut apparaître même si un autre objet l’occupe ; ici, deux piles ne partagent jamais une case, et la commande attend comme avant. Avec 200 cases, ce cas ne se présente presque jamais.
- La case de travail elle-même n’est pas une case de dépôt : le colon s’y tient.

## Contrôles

- `tests/ingredient-staging-573.test.ts` : ordre des cases de Core (poste, case de travail, quatre voisines orthogonales puis diagonales, 200 cases sans doublon, rien hors carte) ; un dépeceur dont les cinq cases proches portent du cuir pose la carcasse plus loin, la sauvegarde la relit à l’identique et le mufalo est dépecé ; au schéma 572, le même dépeceur attend toujours.
- Les sept planificateurs spécialisés et les démarrages de travaux à pièce inachevée cherchent en deux passes (`findDropCell573`) : d’abord les cases historiques avec leur règle historique, puis seulement les cases de Core au-delà. Un premier essai qui jugeait toutes les cases avec la règle étendue posait une pièce de fabrication avancée sur une case de l’établi plus lointaine que prévu (`advanced-fabrication-v139`) : corrigé ainsi.
- Suites de production (99 fichiers qui créent des commandes : cuisine, dépeçage, crémation, fonte, couture, art, armes, armures, prothèses, composants, forge, brasserie, médicaments…) : 699 cas verts sur 702 ; les trois restants dépassent leur minuteur sous charge (`food-preservation`, déjà en échec sur la copie du schéma 572, et les deux migrations entières de `migration-v101`).
- Corrigé au passage : l’oracle de `biome-products` attendait encore le comptage en réserve seule d’une ancienne commande de vêtements alors que, depuis le schéma 569, le monde compte les produits qui ne sont pas des ressources sur toute la carte (`RecipeWorkerCounter`).
- Garde des performances (Yes) : un premier passage donnait ×6 +19,7 %, alors que la machine ralentissait (la référence elle-même variait de 31 à 41 ms) ; huit paires alternées du pas de simulation de Yes ne montrent aucun écart (médianes 47 et 49 ms, de 39 à 59 ms de part et d’autre), et les nouveaux chemins ne sont jamais appelés sur Yes en 600 ticks ; second passage : ×1 +1,2 %, ×6 −0,3 %.

## Le siège de Yes rejoué

Depuis l’arrivée au vaisseau (tick 1 335 945), avec ce correctif : la commande de dépeçage tourne, les six colons restent nourris (jauge de nourriture entre 10 et 98 pendant onze jours, quand le premier siège les voyait tous à zéro au bout de trois). Le premier raid (deux assaillants du clan de l’oasis, composition de Core depuis le schéma 572) est repoussé sans perte. Le siège tombe au tick 1 400 745 sous une vengeance de quatre mégaparesseux, ce qui est conforme à Core : un animal blessé qui se venge entraîne, une fois sur deux, ses congénères à moins de 24 cases (`Pawn_MindState.StartManhunterBecauseOfPawnAction`). Rejoué sans joueur scripté depuis le tick 1 392 195, aucun mégaparesseux n’est blessé : la blessure vient des actions du joueur scripté (chasse près du troupeau ou tirs des colons mobilisés), pas du moteur.

## Restent signalés

- Le joueur scripté du siège (outil privé) attend dix jours avant d’allumer la balise (il exige un moral d’au moins 35 pour tous), n’arrive pas à désigner son anneau de barricades et chasse près des bêtes vengeresses ; c’est la suite pour atteindre le lancement.

## Publication

Publié le 10 décembre : commit `d993bbf24`, déploiement Cloudflare `e344864c` à la place de `9ac9cca7`, 80 contrôles d’octets identiques entre le build et les deux adresses.
