# Schéma 605 — cadavres humains mangés en route, comme Core (13 décembre 2026)

Suite des restes laissés par la [note 595](caravanes-cadavres-humains-595-20261213.md) : une caravane emportait des cadavres humains, mais ni ses membres affamés ni ses bêtes ne pouvaient les manger, alors que la [note 590](caravanes-masse-cadavres-590-20261213.md) le permettait déjà pour les cadavres d’animaux.

## Ce qui change pour le joueur

- En route, un membre **affamé** (jauge de faim à zéro) qui n’a rien de mieux mange un cadavre humain que porte sa caravane, une partie à la fois, comme il mange déjà un cadavre d’animal depuis 590. Il en garde les pensées de Core : « a mangé un cadavre » (sauf l’ascète) et « a mangé de la chair humaine crue » (la version du cannibale pour un cannibale).
- Une bête de la caravane dont le régime admet les cadavres (chien, loup, ours…) mange un cadavre humain dès qu’elle a faim. Il passe avant les repas, comme dans Core, où un cadavre vaut toujours un peu plus d’un point de nourriture pour une bête.
- Chaque bouchée retire une partie du corps. La masse du cadavre baisse donc à chaque repas, et la caravane s’allège.
- Quand le torse est mangé, le cadavre disparaît, avec les vêtements et les affaires du mort, comme dans Core. Si le mort était un colon ou un prisonnier de la colonie, le journal de la caravane l’annonce : « Le corps de … a été dévoré par … ».
- Le mort lui-même n’est pas perdu : ses relations, les souvenirs des autres à son sujet et son histoire restent attachés à un dossier de la caravane.

## Règle de Core (1.6.4871)

- **Le cadavre est une nourriture désespérée.** `ThingDefGenerator_Corpses` donne à tout cadavre de chair, humain compris, la préférence `DesperateOnly` (2). Il fixe aussi une nutrition de base de 5,2, une seule unité mangée à la fois (`maxNumToIngestAtOnce` 1), la pensée `AteCorpse`, et pour un humain les pensées de la chair humaine crue, avec la variante du cannibale.
- **Qui en mange en caravane** (`CaravanPawnsNeedsUtility`).
  - Une nourriture convient si elle donne de la nutrition, si le mangeur la mangerait (`WillEat`, régime et politique alimentaire), si sa préférence dépasse 1, et si elle peut être choisie pour une caravane.
  - Un humain ne mange une nourriture de préférence 3 ou moins que s’il est affamé (`CanEatForNutritionNow`). Un animal mange un cadavre dès que son régime l’admet.
  - Les politiques alimentaires de départ de Core (`FoodRestrictionDatabase.GenerateStartingFoodRestrictions`) admettent toute définition qui donne de la nutrition, sauf « Rien ». Elles admettent donc les cadavres, dont la préférence de 2 n’est jamais retirée par les seuils de 7 à 10.
- **Score d’une bête** (`GetFoodScore`). Il vaut 1 + nutrition / 100 pour toute nourriture de préférence inférieure à 7, cadavre compris. Les aliments réservés aux bêtes et les aliments crus passent avant (de 2 à 5). Un cadavre passe donc avant un repas cuisiné, qui vaut moins de 1.
- **Une bouchée** (`Corpse.IngestedCalculateAmounts`, `FoodUtility.GetBodyPartNutrition`).
  - Chaque repas retire une partie extérieure du corps : celle dont la nutrition est la plus proche de ce que veut le mangeur.
  - La nutrition d’une partie vaut 5,2 × la taille du corps × la couverture de ce qu’elle contient encore.
  - Quand c’est le torse, tout le cadavre est consommé. Si le mort était un humain dont le joueur doit être averti (`PawnUtility.ShouldSendNotificationAbout` : un colon ou une personne tenue par le joueur), Core envoie le message `MessageEatenByPredator`.
- **Fin du cadavre** (`Corpse.Destroy`, `PostCorpseDestroy`).
  - Les réservations sont rendues (`UnclaimAll`). L’équipement, l’inventaire et les vêtements du mort sont détruits avec le corps.
  - La personne elle-même (`InnerPawn`) n’est pas détruite : elle reste parmi les personnes mortes du monde, que les relations et les souvenirs continuent de désigner.

## Dans Elsewhere

- `caravan-corpse-food-590.ts` :
  - `caravanEdibleCorpse590` admet désormais le cadavre humain porté (`caravanHumanCorpseFood605`).
  - La nutrition d’un cadavre humain vient du mort lui-même, par `humanCorpsePartNutrition570` sur le torse. C’est la même formule que sur la carte : 5,2 × taille × couverture des parties naturelles restantes.
  - Le score d’une bête reçoit le monde pour lire ce mort (`caravanAnimalFoodScore590(pile, w)`).
  - Rien d’autre ne change dans le choix du repas de 590 : un humain affamé seulement, le cadavre en dernier choix pour lui ; une bête dès que son régime admet les cadavres.
- `group-foraged-ingestion-256.ts` (membre) et `group-animal-food-256.ts` (bête) :
  - La bouchée est tirée par le même planificateur que sur la carte (`planCorpseBite570`).
  - Pour un cadavre humain, elle est écrite sur le corps du mort, dans `body.consumedParts382`, exactement comme une bouchée sur la carte. La masse de la caravane est recalculée sur le corps ainsi entamé.
- Nouveau module `caravan-human-corpse-meals-605.ts` (`commitCaravanHumanCorpseBite605`), quand le torse est mangé :
  1. La pile sort de la caravane et l’effet d’inventaire `human-corpse` baisse de 1 (`recordCaravanInventoryEffect256`), comme pour un cadavre d’animal mangé en entier depuis 590.
  2. Ce que le mort portait (`carried595.items`) disparaît avec la pile, comme `PostCorpseDestroy`. Ces objets n’étaient pas comptés à part dans le bilan de la caravane : rien d’autre n’est à débiter.
  3. Le mort perd son corps (`body`) et son ancienne place de lit est libérée (`UnclaimAll`). Il devient un **dossier de perte terminal** de la caravane (`GroupLoss`), figé au tick de sa mort, sans biens, marqué `corpseEaten605` avec le tick du dernier repas. Le contexte de perte du groupe est créé comme pour un membre mort en route (`lossContexts`).
  4. Pour un colon ou un prisonnier de la colonie, le journal reçoit le message adapté de `MessageEatenByPredator`.
- Panneau des caravanes et liste du monde (« Décès hors carte ») : le dossier d’un étranger dont le corps a été mangé n’y figure pas. Ce n’est pas un mort de la colonie. Un colon ou un prisonnier de la colonie y figure, comme un membre mort en route.

### Pourquoi un dossier de perte et pas une personne du monde

Core garde la personne parmi les morts du monde (`WorldPawns`). Elsewhere a aussi des personnes du monde (`worldPawns`, rangées mortes). Mais y entrer exige une horloge absolue d’entrée, une carte d’origine et l’ordre natif des rangées. Un mort transporté depuis plusieurs jours n’a rien de tout cela de façon sûre, et ce chemin aurait touché le ramasse-miettes du monde.

Le dossier de perte terminal est, lui, exactement la forme qu’avait un membre mort en route avant 595 : une personne morte, sans corps, figée à sa mort, qu’Elsewhere sait déjà recenser (`human-owners.ts`), sauvegarder, projeter et relire. Les relations et les souvenirs restent donc valides. Il vit avec les pertes de la campagne (`worldGroups.losses`), qui survivent à l’arrivée, à la séparation et à la fin de la caravane. Une liste nouvelle propre à la caravane aurait dû traverser chacun de ces chemins.

La seule différence avec une perte ordinaire est sa validation : un cadavre mangé peut être celui d’un pillard ou d’un visiteur, alors que la perte ordinaire n’admet qu’un colon (ou un captif tenu). D’où le marqueur `corpseEaten605`, qui ouvre la même validation détachée que la personne d’un cadavre porté (595).

## Sauvegarde

Le format change, d’où le **schéma 605**. Le schéma 604 est celui de la demande de rançon, lot de l’agent des incidents.

- `GroupLoss.corpseEaten605` (nouveau, facultatif) : tick du repas qui a fini le cadavre.
  - Validation : schéma 605 au moins ; clés exactes (`groupId`, `tile`, `tick`, `pawn`, `items`, `corpseEaten605`, `admission` facultatif) ; mort entre 0 et le tick du monde ; dernier repas entre la mort et le tick du monde ; aucune affaire ; personne morte à ce tick, sans corps, validée comme une personne détachée à sa mort ; identité unique parmi les propriétaires.
- Effet d’inventaire `human-corpse` : depuis 595, il ne pouvait être que positif (corps d’un membre mort en route). Depuis 605, c’est un compte net signé, qui peut être négatif.
- Correction d’un défaut latent de 595 : la personne d’un cadavre porté était validée avec son corps à l’heure de sa mort. Une partie mangée après la mort, sur la carte avant le départ ou désormais en route, rendait la sauvegarde invalide. Le corps reste validé à l’horloge de la caravane (`validHumanBodyShape`) et le reste du dossier à la mort.
- Une partie plus ancienne n’a aucun de ces champs : migration neutre 604 → 605. `tests/scenarios/old-schema.ts` retire `corpseEaten605` sous 605.

## Ce qui reste différent de Core

- **Reformer une caravane depuis un camp n’emporte toujours pas de cadavre humain.** Dans Core, `Dialog_FormCaravan` en mode reformation propose aussi les cadavres de la carte. Dans Elsewhere, `reformSourceChoices260` les exclut encore.
  - La reformation (`prepareGroupReform260`, `prepareReformDeparture260`) est une transaction scellée : chaque écriture sur les originaux est prévue avant le commit, puis vérifiée (`sealRemovalOriginal259`) ; le camp est ensuite retiré par `prepareCampReformRetirement260`.
  - Emporter un mort demanderait d’ajouter à ce scellé :
    - le retrait du mort de la carte et de ses affaires ;
    - la levée des réservations de tombe ;
    - l’attache `carried595` sur la pile ;
    - la masse lue avec la carte (`groupFreightUnitMass258` et `captureGroupMass` ne la passent pas encore) ;
    - le traitement des morts restés au camp par le retrait de la carte.
  - Ce chantier touche un code partagé et risqué, et ses tests (reformation, retrait du camp, migration) ne pouvaient pas tourner pendant la régression complète de ce jour. Il reste à faire en lot propre.
- Les bouchées d’une caravane ne sont pas réservées : la caravane n’a pas de réservations. Un même cadavre peut nourrir plusieurs mangeurs au même tick, une partie chacun, ce qui revient au même dans Core, où chaque repas de caravane est instantané.
- La personne d’un cadavre mangé devient une perte de la caravane plutôt qu’un mort du monde (voir plus haut). Rien ne la distingue pour le joueur.
- Le message de Core part aussi pour une personne tenue par le joueur hors colonie (invité en quête, par exemple). Elsewhere l’envoie pour un colon ou un prisonnier de la colonie.

## Code touché

- `src/sim/schema-605.ts`, `src/sim/caravan-human-corpse-meals-605.ts` (nouveaux).
- `src/sim/caravan-corpse-food-590.ts` : cadavre humain admis, nutrition et score lus sur le mort.
- `src/sim/group-foraged-ingestion-256.ts`, `src/sim/group-animal-food-256.ts` : bouchée sur le corps du mort, fin du cadavre, effet signé.
- `src/sim/group-state.ts` : `GroupLoss.corpseEaten605`.
- `src/sim/group-save.ts` : perte d’un cadavre mangé, corps d’un cadavre porté validé à l’horloge de la caravane.
- `src/ui/group-panel.ts`, `src/ui3d/native-world.ts` : « Décès hors carte » sans les étrangers mangés.
- `tests/scenarios/old-schema.ts`, numéro de schéma (`types.ts`, `serialization.ts`, par `node scripts/bump-schema.mjs`).

## Vérification

`tests/caravan-human-corpse-meals-605.test.ts`, 4 tests, tous verts (environ 16 s), avec `npx tsc --noEmit` sans erreur. La préparation est déclarée comme en 595 : un camp de quatre colons, dont le quatrième meurt d’une blessure au cœur, vêtu d’une chemise. Formation, départ, voyage et repas passent par les vraies commandes et le vrai moteur.

1. **Un membre affamé mange une partie d’un cadavre humain porté.** Le test vérifie :
   - la nutrition de Core (entre 5 et 5,2, le cœur détruit ne compte plus) et le score de bête 1 + nutrition / 100 ;
   - la partie écrite sur le corps du mort, après sa mort ;
   - les pensées « a mangé un cadavre » et « chair humaine crue » ;
   - la masse et la nutrition qui baissent ;
   - la sauvegarde valide et l’aller-retour identique. Ce point aurait échoué avec le défaut latent de 595.
2. **Un chien de la caravane mange le torse d’un cadavre déjà mangé jusqu’au torse sur la carte**, par le planificateur de la carte. Le test vérifie :
   - le chien nourri, la pile partie, l’effet −1 et la chemise détruite ;
   - le dossier de perte du mort : sans corps, sans biens, `corpseEaten605` après la mort, absent de la carte ;
   - le message du journal ;
   - la sauvegarde valide et l’aller-retour identique ;
   - le refus par le contrat 604 (« Invalid eaten corpse terminal person. ») ;
   - 600 ticks de route encore valides.
3. **Le corps d’un hors-la-loi mangé en entier** garde sa personne comme dossier. Aucun message de la colonie n’est envoyé, et la sauvegarde reste valide.
4. **Un membre mort en route est mangé par les autres, affamés, jusqu’au torse.** Le test vérifie :
   - les bouchées partielles d’abord ;
   - l’effet net de 0 (+1 à la mort, −1 au torse) ;
   - un dossier dont la mort suit le départ ;
   - une validation tous les 3 000 ticks.

Pendant le lot, une régression complète tournait sur la machine. Seuls le typage et ce fichier ont été lancés. Les tests existants du domaine restent à relancer : 590, 595, 587, formation, fret et migration finale.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
