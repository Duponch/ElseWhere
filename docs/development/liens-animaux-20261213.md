# Schéma 606 — noms et liens des animaux, ration du dresseur et petits de la colonie comme Core (13 décembre 2026)

Ce lot reprend les trois limites du [lot 593](compagnons-anciens-593-20261213.md). Jusqu’ici, aucun animal ne recevait de nom en rejoignant la colonie. Aucun lien ne se formait en jeu : seul l’animal de départ en avait un. Le dresseur arrondissait sa ration au-dessus, et un petit sorti de l’œuf commençait à oublier son apprivoisement au bout d’un jour.

## Ce qui change pour le joueur

- **Nom numéroté.** Un animal qui rejoint la colonie sans nom reçoit le nom de son espèce suivi du premier numéro libre : « Lièvre 1 », « Dindon 2 ». Cela vaut pour un animal apprivoisé, acheté, arrivé seul ou offert par un incident, né ou éclos dans la colonie, ou né en caravane. Le message d’apprivoisement donne ce nom (« X a apprivoisé lièvre 42. Nom donné : Lièvre 1. »).
- **Liens.** Un colon peut maintenant se lier à un animal en jeu. Il faut que l’animal ait une dressabilité au moins intermédiaire (chiens, renards, loups…). La chance est de 1 % quand le colon l’apprivoise, 0,7 % à chaque leçon réussie (entretien de l’apprivoisement compris), 0,4 % à chaque soin, et 0,1 % toutes les 2 500 tics du jeu de base près de son maître. Un message l’annonce. Un animal qui n’avait qu’un nom numéroté reçoit alors un vrai nom (« X et Labrador retriever 1 sont désormais liés. X lui a donné le nom de Aube-claire. »).
- **Effets du lien** (déjà en place pour l’animal de départ) : le colon dresse cet animal cinq fois plus facilement. Une fois l’obéissance apprise, il a la pensée « maître de son compagnon lié » s’il en est le maître, « compagnon lié confié à un autre » sinon. Il souffre de sa mort, et en veut à celui qui l’a tué (« a tué mon compagnon lié »).
- **Fiche de l’animal.** Une ligne « Lien » donne la personne liée, et l’onglet Social a une ligne « Lien » à côté de « Maître ».
- **Ration du dresseur.** Pour apprivoiser ou entretenir l’apprivoisement, chaque offrande compte autant d’unités que Core, arrondies au plus proche. Quatorze espèces reçoivent une unité de moins :
  - une au lieu de deux : castor alpha, chinchilla, iguane, raton laveur, singe ;
  - deux au lieu de trois : capybara, gazelle, chèvre, labrador, mouton, spélopède ;
  - quatre au lieu de cinq : âne, warg ;
  - cinq au lieu de six : cochon.

  Le lièvre, le cerf, le mufalo et le dromadaire ne changent pas. Le dressage par l’inventaire suivait déjà Core.
- **Petits de la colonie.** Un petit sorti de l’œuf commence à oublier son apprivoisement une période entière après l’éclosion (de 6 à 12 jours selon la sauvagerie), et non au bout d’un jour ; les animaux d’enclos, comme les poules, n’oublient de toute façon jamais. Un petit né d’une mère de la colonie naît entièrement apprivoisé, avec sa propre échéance ; avant, il copiait l’apprivoisement de sa mère et sa date d’échéance.

## Règle de Core 1.6

- **Nom.** `Pawn.SetFaction` et `PawnGenerator` appellent `Pawn.GenerateNecessaryName` : un animal du joueur sans nom reçoit `PawnBioAndNameGenerator.GeneratePawnName(pawn, NameStyle.Numeric)`. C’est l’étiquette de son espèce, capitalisée, suivie du premier numéro qu’aucun `NameSingle` de la partie n’utilise, marqué `numerical`. `InteractionWorker_RecruitAttempt.DoRecruit` affiche `MessageTameAndNameSuccess` si l’animal n’avait pas de nom, sinon `MessageTameSuccess`. Le champ `nameOnTameChance` n’a plus d’effet en 1.6 (il ne sert qu’aux erreurs de configuration).
- **Lien.** `RelationsUtility.TryDevelopBondRelation(humain, animal, chance)` refuse dans ces cas :
  - un animal mort, ou de dressabilité inférieure à intermédiaire ;
  - un humain déjà lié à cet animal ;
  - un animal déjà lié à une personne présente sur une carte ;
  - un humain psychopathe (ou inhumanisé, ou que son idéologie empêche de se lier).

  Sinon, la chance est multipliée par 0,2 par lien vivant de l’animal, par 0,55 par lien vivant de l’humain, et par le facteur `BondAnimalChanceFactor` (1 sans extension). Un seul `Rand.Value` décide. En cas de succès, la relation `Bond` est créée. Un animal sans nom ou au nom numéroté reçoit un nom de son générateur (`MessageNewBondRelationNewName`, sinon `MessageNewBondRelation`). Le maître ne change pas.
- **Appels.** Le jeu appelle ce tirage à quatre endroits :
  - à l’apprivoisement réussi (0,01, `DoRecruit`) ;
  - à une leçon réussie (0,007, `Toils_Interpersonal.TryTrain`, entretien de l’apprivoisement compris) ;
  - à un soin d’animal par un humain (0,004, `TendUtility.DoTend`, après les soins et avant la consommation du médicament) ;
  - toutes les 2 500 tics par intervalle de hachage de l’animal (0,001, `Pawn_RelationsTracker.Tick_CheckDevelopBondRelation`) : animal du joueur sur une carte, maître respecté (de la même faction) sur la même carte, à 12 cases au plus et en ligne de vue.
- **Ration.** `JobDriver_InteractAnimal.RequiredNutritionPerFeed` vaut le minimum de 0,15 × la nourriture maximale de l’animal et de 0,3. `FoodUtility.StackCountForNutrition` en tire `Max(RoundToInt(voulu / nutrition), 1)`, en simple précision.
- **Petits.** `PawnGenerator` donne à un animal né pour le joueur `SetWantedRecursive(Tameness)` et `Train(Tameness, complete: true)`. Son `Pawn_TrainingTracker`, construit à la naissance, met `countDecayFrom` à l’instant présent. La première perte vient donc une période entière (`TrainableUtility.DegradationPeriodTicks`) après la naissance ou l’éclosion.

## Dans Elsewhere

- **Code.** `src/sim/animal-bonds.ts` contient trois fonctions :
  - `generateNecessaryName606`, qui ne tire rien ;
  - `tryDevelopBondRelation606`, qui fait un seul tirage `healthRandom`, seulement quand toutes les conditions passent ;
  - `checkRespectedMasterBond606`, appelée par `advanceTameness` pour chaque animal domestique qui a un maître.

  `src/sim/animal-bond-schema.ts` porte le numéro de schéma.
- **Où les noms comptent.** Les noms déjà pris sont ceux des animaux de la carte, des animaux de monde, des caravanes et de leurs pertes, et des caissons du vaisseau. Le nom d’un lien vient du lexique original des animaux de départ (`drawOriginalStartingPetName256`), tiré du même flux `healthRandom`, sans répéter un nom d’animal ni de colon.
- **Appels.**
  - Apprivoisement réussi : `finish` de `animal-handling.ts`.
  - Leçon d’entretien réussie : même fichier.
  - Leçon de dressage réussie : `animal-training-service-282.ts`.
  - Soin d’animal : `animal-care.ts`, après la boucle de soins et avant la consommation du médicament.
  - Maître respecté : `advanceTameness`, par intervalle de hachage, `effectiveCore297` plus `thingHashOffset301`, comme les autres intervalles d’Elsewhere. La ligne de vue est lue par `captureWorldShotGrid`, bornée au rectangle entre l’animal et le maître, puis `clearShotSegment`. Elle n’est calculée qu’en dernier, une fois par intervalle de 2 500 tics et par animal proche de son maître.
- **Nommage.** `adoptAsColonyAnimal` nomme l’animal (apprivoisement, achat, incidents, outils de développement). Les naissances et éclosions sur la carte, les naissances et éclosions en caravane (`prepareNewborns`) et les naissances d’animaux de monde (`passWorldPawnBirths569`) nomment aussi leurs petits, dans l’ordre de la portée.
- **Ration.** `handlingFeedUnits` suit la formule de Core. `legacyHandlingFeedUnits` garde l’ancien arrondi au-dessus. Une tâche commencée garde sa propre ration : le nombre d’unités par offrande se lit dans la quantité de la tâche (`handlingTaskFeedUnits`), pour la durée de l’offrande comme pour la consommation. La validation accepte l’une ou l’autre ration. La ration du dressage par l’inventaire (lot 533) suivait déjà Core ; celle de l’ancien dressage d’avant 533 (`animalTrainingFeedUnits282`) n’a pas changé.
- **Petits.** Œufs éclos sur la carte et en caravane, naissances sur la carte (deux chemins), en caravane et dans le monde : apprivoisement 5, première échéance à l’instant de la naissance plus `tamenessPeriod593` de l’espèce.
- **Import RimWorld.** Un animal lié sans obéissance complète garde maintenant son lien. Un nom numéroté (`<numerical>True</numerical>`) garde sa marque, et un lien le remplacera comme dans Core.
- **Règles.** La page des règles a une nouvelle règle « Noms et liens » (domaine Animaux, valeurs lues dans `animal-bonds.ts`). La règle « Apprivoisement et dressage » donne la ration et la première échéance des petits.

## Sauvegarde

Schéma 606. Le dossier du nom de l’animal (`startingPet`, `starting-pet-state-256.ts`) accepte deux formes nouvelles :

- `numerical: true`, la marque de Core `NameSingle.numerical` ;
- un lien sans reçu d’obéissance ni maître (`{revision, name, bondedPawnId}`), celui d’un lien formé en jeu.

Avant 606, la validation stricte refuse les deux. La migration est neutre : rien n’est ajouté aux anciennes parties. `asOldSchema` retire le nom numéroté et un lien sans reçu sous 606. Le dossier reste lu par tous les consommateurs du lien : pensées, « a tué mon compagnon lié », abattage automatique, libération et exécution, sommeil, mémoires perdues, chance de dressage.

Les changements de comportement s’appliquent à toutes les parties, sans garde de schéma :

- la ration arrondie au plus proche ;
- l’échéance des petits ;
- l’apprivoisement plein à la naissance.

Seuls le nom et le lien, qui changent le format, sont gardés à 606.

## Ce qui reste différent

- **Nom du lien.** Il vient du lexique d’Elsewhere des animaux de départ (8 premiers mots × 8 seconds), pas des listes de noms de Core, qui ne sont pas reprises. Quand ces noms sont presque tous pris, le tirage s’arrête après 150 essais et peut garder un nom déjà utilisé, comme pour l’animal de départ.
- **Un seul lien par animal.** Un animal lié à un colon vivant parti en caravane, ou gardé dans le monde, ne se lie pas à un autre colon. Core ne refuse que si la personne est sur une carte, et l’animal garde alors deux liens.
- **Récit.** Core enregistre un récit « s’est lié avec un animal » et peut tirer un récit d’apprivoisement. Elsewhere n’enregistre pas ces récits ; ce tirage manque donc dans le flux, comme avant.
- **Facteur 0,2.** Il ne s’applique jamais : l’animal n’a qu’un lien, et un lien vivant refuse le tirage.
- **Ration.** La nourriture maximale prise est celle de l’espèce adulte, pas celle de l’animal (un jeune animal mange moins dans Core).

## Vérification

Une régression complète tournait sur la machine : seuls le typage et les fichiers du domaine ont été lancés, un par un (`--maxWorkers=1`).

- **Nouveau test** `tests/animal-bonds-606.test.ts`, six cas, tous verts :
  - noms numérotés, sauvegarde, projection sous 606, refus de la même sauvegarde renumérotée en 605 ;
  - conditions du lien, un seul tirage, nom du lexique, lien à la place d’un humain mort ;
  - facteur 0,55 ;
  - maître respecté (intervalle, 12 cases, mur, hors intervalle) ;
  - ration de Core et tâche commencée avec l’ancienne ration (validation, durée, consommation) ;
  - œufs éclos et petits nés (apprivoisement 5, échéance d’une période, noms « Dindon 1 » et « Dindon 2 »).
- **Fichiers du domaine, verts** :
  - `migration-final-validation` (lancé seul après le changement de schéma) et `rules-page` ;
  - animaux : `legacy-pets-593`, `animal-handling`, `fauna-eggs-v256`, `world-pawn-gestation-569`, `eggbox-374`, `first-days-343`, `killed-bonded-animal-592`, `starting-pets-four-v256`, `rws-import-animals`, `farm-animals-454`, `animal-training-loop-v459` ;
  - avant le changement de schéma : `fodder-animals-v316` et `caravan-newborn-583`.
- **`husbandry-handling-v119`** : tableau des rations mis à jour (gazelle 2). Ce fichier est dans `tests/retired-tests.txt` ; lancé avec `RETIRED_TESTS=1`, ses sept cas passent.
- **Deux oracles corrigés.**
  - `rules-page` refuse un chiffre dans le texte des règles : l’exemple « Lièvre 1 » a été retiré.
  - `animal-training-loop-v459` attendait un animal sans dossier de nom. Dans ce dressage de dix leçons, un lien se forme maintenant, comme Core le permet. Le test admet un lien avec le dresseur, jamais un reçu d’animal de départ.
- **Typage** : aucune erreur dans les fichiers du lot. Les erreurs restantes viennent de travaux en cours d’autres lots (`remaining-breaks-state.ts`, entités du monde 607).
- **Non faits** : `npm run test:smoke`, régression complète, garde de performance. La vérification du maître respecté ne se fait qu’une fois par intervalle de 2 500 tics et par animal proche de son maître ; elle n’a pas été mesurée.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
