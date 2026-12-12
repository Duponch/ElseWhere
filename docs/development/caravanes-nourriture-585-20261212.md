# Schéma 585 — nourriture des caravanes comme Core : ambroisie jamais mangée, œufs et chocolat, choix du repas, déchargement de tous les biens (12 décembre 2026)

Ce lot corrige un plantage introduit par le lot 584 et ferme le reste « nourriture de caravane » signalé au même lot.

## Plantage des caravanes chargées d’ambroisie (correction du schéma 584)

Depuis 584, une caravane peut emporter de l’ambroisie (fret de drogues). En route, le choix du repas d’un membre affamé prenait tout aliment nourrissant autorisé par sa politique alimentaire, ambroisie comprise, puis relisait sa masse au schéma 256 : la masse manquait et la simulation s’arrêtait (« Invalid prospective food possession »). Le test l’a reproduit sur une caravane de 584.

Dans Core, l’ambroisie, la bière, le houblon et les feuilles de fumeuse et de psychoïde ont `canAutoSelectAsFoodForCaravan=false` : `CaravanPawnsNeedsUtility.CanEatForNutritionEver` les refuse, aucun membre ne les mange comme nourriture de caravane. Elsewhere les exclut maintenant à partir de 584, ce qui répare les parties de 584 : l’ambroisie reste dans les sacs, elle est prise seulement comme drogue (programme ou besoin chimique, lot 584).

## Nourriture des caravanes, à partir de 585

Règles de Core (`CaravanInventoryUtility.TryGetBestFood`, `CaravanPawnsNeedsUtility`) suivies dans `caravan-food-585.ts` :

- **Œufs et chocolat.** Ils sont proposés et chargés comme nourriture de caravane, avec leur masse de Core (la masse était lue au schéma 256, où ils n’en ont pas).
- **Préférence de Core.** Chaque aliment reçoit la préférence de son `ThingDef` : repas somptueux 10, repas raffinés et gelée d’insecte 9, repas simples, de survie et pemmican 8, pâte nutritive 7, baies et lait 5, viandes, riz, pommes de terre, maïs, agave, champignons, croquettes et œufs non fécondés 4, chocolat et œufs fécondés 2.
- **Seulement affamé.** Un humain ne mange un aliment de préférence 3 ou moins (chocolat, œufs fécondés) que s’il est affamé, niveau de nourriture à 0 (`CanEatForNutritionNow`).
- **Choix du repas.** Le membre prend l’aliment de meilleur score : la préférence (2 pour la gelée d’insecte, `lowPriorityCaravanFood`), plus l’urgence de pourriture, inférieure à 1 ; à égalité, la première pile portée. Avant 585, le choix suivait l’optimalité de la carte.
- **Joie.** Le chocolat et la gelée d’insecte donnent en caravane la joie qu’ils donnent sur la carte (`ingestible.joy`).
- **Jours de vivres.** L’estimation suit `DaysWorthOfFoodCalculator` : elle retient tout aliment qu’un membre accepte en caravane, y compris ceux qu’il ne mange qu’affamé (chocolat, œufs fécondés). Elle les consomme dans l’ordre de la préférence de Core, et non plus dans l’ordre du score de la carte.

## Décharger les biens portés, à partir de 585

La commande « Décharger les biens portés » refusait tout le lot dès qu’un objet sortait d’une ancienne liste (provisions, argent, tissu, laine, médecine, composants, bois, acier). Une caravane revenue avec des armes, des vêtements, des drogues, des teintures ou des obus ne pouvait pas l’utiliser. Elle décharge maintenant tous les biens portés, comme le déchargement automatique à l’arrivée et comme Core (`JobGiver_UnloadYourInventory`).

## Adaptations et restes

- **Gelée d’insecte.** Son score de caravane est 2, comme dans Core : elle passe après les aliments crus.
- **Politique alimentaire.** Elle reste respectée, comme dans Core (`WillEat`).
- **Portion historique.** Elle n’existe que dans les mondes aux règles alimentaires anciennes et n’a pas d’équivalent dans Core. Elle prend la préférence d’un repas simple (8), son rang dans les politiques alimentaires.
- **Cannibales.** En caravane, Core choisit par la préférence de l’aliment seule : un cannibale prend un repas simple avant la viande humaine crue. Avant 585, Elsewhere suivait ses préférences sur la carte.
- **Restes signalés.** Les cadavres, les objets inachevés et les bâtiments désinstallés autres que les arbres et les meubles déjà gérés restent refusés au chargement.

## Sauvegarde

Schéma 585, migration par numéro. Aucun champ persistant nouveau. La règle de l’ambroisie s’applique dès 584 : une partie de 584 qui portait de l’ambroisie ne pouvait pas continuer sans planter.

## Contrôles

Test ajouté, `caravan-food-585` :

- caravane de 584 et de 585 chargée d’ambroisie, membres affamés : l’ambroisie reste dans les sacs, sauvegarde valide ;
- œufs et chocolat proposés à 585, refusés à 584 ;
- membre affamé : repas simple d’abord, puis œufs non fécondés ; chocolat et œufs fécondés gardés tant qu’il n’est pas affamé ; affamé, l’œuf fécondé (périssable) puis le chocolat avec sa joie ; sauvegarde valide et aller-retour exact ;
- déchargement d’une teinture portée accepté à 585, refusé à 584 ;
- `group-travel-estimate` : le chocolat compte dans les jours de vivres à 584 comme à 585.

Deux oracles devenus faux ont été corrigés sans détendre leur règle :
- `eater-food-ranking` : le cannibale garde son choix d’avant 585 au schéma 584 ; à 585, il prend le repas simple, comme Core ;
- `formation-stagger-save-reader` : un membre en formation qui combat est refusé au schéma 583 et accepté depuis 584 (membre mobilisé, lot 584). Ce test ne figurait pas dans la passe du lot 584.

Passe ciblée : 42 fichiers (caravanes, groupes, couchages, ingestion en route, estimation du voyage, admission, migrations, contrôle final des migrations, version du schéma au bridge) ; 239 tests verts sur 242. Les trois échecs étaient les deux oracles ci-dessus et un dépassement de minuteur sous quatre processus (`namespace-membership-v228`, vert à deux processus). Après les dernières retouches, 20 fichiers et 135 tests verts.

`aulnes-current` dépassait son minuteur de 180 s, même seul sur une machine calme (187 s). La migration complète de la sauvegarde publique des Aulnes revalide chaque étape de schéma et s’allonge à chaque lot. Son minuteur passe à 600 s, assertions inchangées ; le test est vert.

## Performance

Garde de performance (`node scripts/perf-guard.mjs`, base `49a802332`, sauvegarde Yes, deux paires alternées de 20 s) : verdict « ok » à ×1 et à ×6. ×1 : 50,1 et 51,0 ms par macro-tick pour la base, 41,4 et 50,6 pour le lot, 99,8 à 100 % de la cible. ×6 : 89,6 à 93,4 % de la cible des deux côtés. Le choix du repas ne parcourt que la cargaison du groupe, au moment où un membre mange.

## Publication

Commit `91449e2a0`, poussé sur `origin/main`, publié sur Cloudflare Pages le 12 décembre : déploiement `183a36a0`, à la place de `9c969aff`. La copie propre est faite par `git archive`, typée, puis construite en mode `pages`. Contrôle des octets servis sur l’adresse principale et sur celle du déploiement : 80 contrôles, aucun écart.

