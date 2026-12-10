# Cadavres humains, équipement des pillards et marche à l’assaut (schéma 570, 10 décembre 2026)

Écart signalé depuis le [siège 568](siege-yes-568-20261210.md) : dans Elsewhere, aucun cadavre humain n’était jamais mangé, ni par un colon affamé ni par un prédateur. Le repas désespéré du schéma 568 se limitait aux cadavres d’animaux.

## Cadavres humains : ce que fait Core (1.6.4871)

- `ThingDefGenerator_Corpses` : le cadavre humain est une nourriture `DesperateOnly` comme tout cadavre de chair, avec la pensée de goût `AteCorpse` (−12, un jour).
- `JobGiver_GetFood` : un humain mange un cadavre seulement affamé (`Starving`) et dénutri au-delà de 0,4 ; un animal le peut toujours (`AnimalOrWildMan`). Les animaux n’ont pas de politique alimentaire (`Pawn_FoodRestrictionTracker.Configurable` : humains seulement), donc un carnivore apprivoisé mange aussi le cadavre d’un colon.
- `FoodUtility.ThoughtsFromIngesting` : la pensée de goût est absente pour un Ascète ; un cadavre humain ajoute la pensée de chair humaine mangée crue (`AteHumanlikeMeatDirect`, −20), remplacée chez un Cannibale par la sienne (+20). `AteCorpse` n’a pas de trait annulateur : un Cannibale l’a aussi.
- `FoodUtility.GetBodyPartNutrition` : la nourriture du cadavre (5,2 × taille du corps) se partage entre les parties naturelles encore présentes ; les parties manquantes, artificielles ou déjà mangées ne donnent rien. Une bouchée mange la partie extérieure la plus proche de la nourriture voulue ; le torse emporte tout le corps.
- `Corpse.PostCorpseDestroy` : un corps entièrement mangé détruit les armes, vêtements et l’inventaire de la personne.

## Cadavres humains dans Elsewhere

Module `src/sim/corpse-food-570.ts`, commun aux humains et aux animaux :

- un cadavre humain frais est mangeable à partir du schéma 570 (`edibleCorpse570`) tant que la personne a son corps entier sur la carte ;
- sa nourriture suit la même anatomie que la boucherie humaine (`HUMAN_MODEL`, parties manquantes, artificielles et déjà mangées exclues, corps plus petit pour une échelle de santé 0,9) ;
- les parties mangées s’inscrivent dans le dossier du corps de la personne (`consumedParts382`), la collection qu’un cadavre importé de Core porte déjà ; le torse détruit le corps et ce qu’il porte (`destroyHumanCorpse`, cause « mangé ») ;
- le colon affamé du schéma 568 range le cadavre humain parmi ses candidats avec ses pensées prévues : −150, `AteCorpse` (sauf Ascète) et la chair humaine crue passées par la courbe d’humeur, comme `FoodUtility.FoodOptimality`. À distance égale il préfère donc un cadavre d’animal ; un Cannibale préfère le cadavre humain ;
- un cadavre qu’un colon porte vers une tombe n’est pas candidat ;
- tout animal dont le régime admet les cadavres (`FoodTypeFlags.Corpse`) mange un cadavre humain frais partie par partie, comme un cadavre d’animal.

Corrigé au passage : un Ascète ne reçoit plus la pensée « a mangé un cadavre » (règle prospective du schéma 570).

## Équipement Core des pillards tribaux et étrangers

Écart relevé au [siège 569](siege-yes-569-20261210.md) : un pillard tribal ou étranger (`Tribal_*`, `Villager`, `Town_Guard`, `Town_Councilman`, `Mercenary_Gunner`…) arrivait en simple chemise ou tenue tribale, avec une arme de qualité normale à l’état neuf, alors que les renforts alliés de la même famille recevaient déjà tout l’équipement de Core depuis les schémas 490 à 510.

Ce que fait Core : `PawnGenerator.GenerateGearFor` habille la personne selon l’argent vestimentaire de son type (`PawnApparelGenerator`), lui donne ses vivres (`PawnInventoryGenerator`), puis son arme (`PawnWeaponGenerator`) ; chaque pièce passe par `PostProcessGeneratedGear`, qui tire sa qualité autour de celle du type (`QualityUtility.GenerateQualityGeneratingPawn`), son usure (`gearHealthRange`) et l’appelle en œuvre extérieure (`CompQuality.SetQuality(…, ArtGenerationContext.Outsider)`).

Dans Elsewhere, à partir du schéma 570 :

- la génération d’équipement des renforts alliés sort de `assist-colony-482.ts` dans `src/sim/combat-gear-570.ts` (`combatGearPlan490`, `equipCombatPawn490`), sans changer leurs tirages ;
- un pillard hostile d’un type tribal ou étranger qui arrive à pied ou par le bord reçoit ce même équipement, tiré du flux du raid ; celui qui arrive en capsule le reçoit à l’ouverture de sa capsule, d’un flux propre à la personne ;
- le pénitent tribal (argent vestimentaire 50 à 100) peut ne rien pouvoir s’offrir et arrive nu, comme dans Core ;
- une arme générée de qualité excellente ou plus devient une œuvre, sans auteur ni récit (`TaleManager.GetRandomTaleReferenceForArt` renvoie une référence vide pour le contexte extérieur) : son titre est celui de la branche sans récit des œuvres de la colonie. Cela vaut aussi pour les renforts alliés et pour les armes en vente chez les marchands de passage et des caravanes (`StockGeneratorUtility.TryMakeForStockSingle` les crée aussi en contexte extérieur), à partir du schéma 570. L’équipement personnel des simples visiteurs et des pillards pirates n’a pas encore ce titre.

Restent hors de ce lot : les pillards pirates (`Scavenger`, `Pirate`, `Thrasher` ; le vagabond `Drifter` a déjà ses vêtements Core depuis le schéma 529) gardent l’équipement d’avant, une chemise et l’arme fixe du rôle. Plus largement, un raid pirate d’Elsewhere ne tire que ces quatre types dans un seul mélange, alors que la faction pirate de Core a cinq mélanges de combat et treize types (grenadiers, mercenaires mitrailleur, lourd, sabreur, tireur d’élite et d’élite, chef pirate) : c’est un chantier à part entière, avec les armes qui manquent encore.

## Les pillards et les alliés en marche réexaminent leur cible

Écart trouvé en rejouant le premier raid du siège de Yes : les pillards armés de pistolets et de fusils marchaient droit sur les colons retranchés derrière leurs barricades, jusqu’au corps à corps, alors qu’ils les voyaient à portée de tir depuis une vingtaine de cases. Un pillard ne réexaminait sa cible qu’au bout de son trajet d’assaut : dans la passe de mouvement au tick de Core, un trajet décidé s’enchaîne case après case sans revenir à la décision.

Ce que fait Core : `JobGiver_AIGotoNearestHostile` donne un déplacement vers l’ennemi le plus proche qui expire au rythme de `Pawn_JobTracker.DistanceIntervalCurve` (30 ticks à distance de Manhattan nulle, 120 à 50, 600 à 100), sur l’intervalle haché propre à la personne, et seulement quand des ennemis sont proches (`EnemiesAreNearby`, 25 régions). L’expiration relance l’arbre de décision, dont `JobGiver_AIFightEnemies` fait tirer depuis place ou gagner un poste de tir.

Dans Elsewhere, à partir du schéma 570, un pillard qui marche à l’assaut (hors rassemblement, garde de caravane et enlèvement, qui ont leur propre contrôleur) et un renfort allié qui chasse ou défend réexaminent leur cible à ce rythme (`reviewRaiderRoute570`, `reviewAssistRoute570`) ; « ennemi proche » est approché par un ennemi à moins de 34 cases (l’étendue habituelle de 25 régions en terrain ouvert). S’il trouve une cible, le trajet est abandonné : la case en cours se termine et la tactique ordinaire choisit le poste de tir.

Le cas des alliés n’a pas de test dédié (un groupe allié exige une campagne géographique complète) : il partage le rythme et la recherche de cible ordinaires, et les tests alliés existants restent verts.

Sur le raid rejoué du siège (neuf pillards de 500 points contre six colons derrière l’anneau de barricades), les six colons étaient à terre ou morts avant ce correctif ; avec lui, les pillards tirent depuis 15 à 30 cases et les six colons tiennent le raid debout.

## Contrôles

- `tests/human-corpse-food-570.test.ts` (nouveau, 6 cas) : un colon affamé et dénutri porte le cadavre d’un camarade mort d’hémorragie et le mange partie par partie, pensées « a mangé un cadavre » et « cannibalisme cru », sauvegarde relue à l’identique pendant le repas et à la fin ; un Cannibale reçoit sa propre pensée, un Ascète pas la pensée de goût ; à distance égale le cadavre de cerf est préféré, sauf par un Cannibale ; rien avant le schéma 570 ni pour un cadavre en route vers une tombe ; un renard affamé mange un cadavre humain ; migration 569 par le seul numéro.
- `tests/raider-gear-570.test.ts` (nouveau, 4 cas) : pillards étrangers en tenue Core complète (plusieurs couches, tous armés, qualités du type), pillards tribaux sans chemise d’Elsewhere, œuvre extérieure sans auteur ni récit et refusée sous la qualité excellente, armes excellentes du stock d’un marchand œuvres au schéma 570 et pas au 569. `tests/raid-factions-331.test.ts` garde l’ancien équipement au schéma 569.
- `tests/raider-route-review-570.test.ts` (nouveau, 2 cas) : sur terrain ouvert, un pirate armé d’un fusil repère sa cible à 28 cases et ne s’approche pas à moins de 16 ; au schéma 569, il ne la repère qu’à 10 cases et vient à 5.
- Tests voisins : cadavres, nourriture et prédation (36 fichiers, 336 cas) ; combat, raids, mécanoïdes, réacteur et visiteurs (75 fichiers, 484 cas, 3 sautés) ; alliés, marchands, visiteurs, œuvres et cadavres relancés après les derniers changements ; raids, pillards et alliés (27 fichiers, 150 cas) ; les deux longs assauts importés `rws-human-assaults-480` et `mechanoid-water-raid-481` à part (2 fichiers, 6 cas). Une boucle d’imports introduite par ce lot (le stock des marchands chargeait les œuvres d’armes, qui chargeaient les récits) faisait échouer `visitor-clothing-314` au chargement : la liste des armes à œuvre et l’œuvre extérieure sont dans un module sans dépendance lourde (`weapon-art-kind-561.ts`), et les 36 fichiers des marchands, visiteurs et œuvres repassent.

## Partie jouée

Le premier raid du siège de Yes (neuf assaillants étrangers, 500 points) a été rejoué depuis le même instant, avec l’outil privé `tmp/import67/battle569.ts` :

- tirés au schéma 569 (en chemise), sans le correctif de marche : les assaillants marchent jusqu’au contact, quatre colons sont à terre et un meurt ;
- mêmes assaillants, avec le correctif : ils tirent depuis 15 à 30 cases, les six colons tiennent ;
- siège rejoué au schéma 570 (`tmp/import67/site.ts`, anneau de 85 barricades autour du vaisseau) : les assaillants arrivent avec leur tenue de Core (parkas, pantalons et gilets pare-éclats, une mitraillette lourde, des armes de qualité médiocre à bonne) et prennent leurs postes de tir à 12 à 16 cases ; seul le porteur d’un couteau charge. Chris, posté hors de l’anneau avec un arc court médiocre, tombe au corps à corps, et le raid est perdu (Chris et Barra morts). L’équipe de Yes compte deux bons tireurs (fusil de précision, fusil à verrou) pour un arc, un fusil à pompe, un pistolet automatique et un gourdin : l’issue tient au rapport de forces, et le joueur scripté doit encore mieux se poster et s’armer pour tenir le siège jusqu’au lancement.

## Publication

Publié le 10 décembre 2026 : commit `8af4de791`, déploiement Cloudflare `f2b371e2` à la place de `ca981462` ; copie propre par `git archive`, typage et build Pages verts, 80 contrôles d’octets identiques (pages et ressources sur l’adresse de production et l’adresse du déploiement).
