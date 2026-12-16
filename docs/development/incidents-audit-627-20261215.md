# Audit des incidents, des conditions de jeu et des objets du monde de Core (schéma 627)

Lot du 15 décembre, livré par l’agent des incidents. Il vérifie, un par un, les incidents (`IncidentDef`), conditions de jeu (`GameConditionDef`), objets du monde (`WorldObjectDef`) et paramètres de conteur du jeu de base que le relevé de couverture cite comme absents, cherche sous quel identifiant ils existent déjà dans Elsewhere, corrige les écarts de valeurs et écrit ce qui manque vraiment.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Résultat

Sur les 57 incidents du jeu de base, les 13 conditions de jeu et les 15 objets du monde, **tout ce que le relevé de couverture citait comme absent existait déjà sous un autre identifiant avec les valeurs de Core**, sauf cinq choses (le détail est dans le tableau plus bas) :

1. **La fin de partie et `GameEndedWanderersJoin`** (`GameEnder` de Core) : écrite dans ce lot.
2. **Randy Random**, le troisième conteur : absent, trop gros pour le lot (voir « Restes »).
3. **`AbandonedSettlement`**, le marqueur d’un établissement abandonné : absent (voir « Restes »).
4. **`ClimateCycle` et `Planetkiller`** : absents, parce que Core ne les pose que par une partie de scénario personnalisée (`PermanentGameCondition`, `GameCondition_Planetkiller`), que le jeu de base ne propose pas.
5. **`PocketMap` et `Debug_Arena`** : absents, parce qu’ils servent aux cartes de poche d’Anomaly et au débogage.

Le tableau des valeurs est produit par `PYTHONIOENCODING=utf-8 python scripts/incidents-audit.py` (les valeurs de Core sont lues dans les XML de `Data/Core/Defs`, la colonne d’Elsewhere est écrite dans le script) ; `tests/incidents-audit-627.test.ts` vérifie les valeurs d’Elsewhere contre les nombres de Core : poids de chaque ticket du tirage des incidents divers, effet sur la population, délais entre deux passages, durées des conditions, températures, temps moyens des incidents de caravane par biome. **Aucun écart de valeur n’a été trouvé** dans les incidents examinés : les lots 305, 329, 341, 350, 382, 462 et 597 à 604 les avaient déjà alignés.

## Ce qui change pour le joueur : la fin de partie

Avant ce lot, la mort ou la disparition du dernier colon ne faisait rien : la carte continuait sans lettre, les raids et les animaux enragés continuaient de tomber, et rien ne permettait de reprendre. Avec ce lot (comme Core) :

- Dès qu’il n’y a plus aucun colon libre, **à terre compris**, sur une carte, en caravane ou en capsule (30 ticks de jeu au moins écoulés), la partie « se termine ». Tant qu’elle se termine, **aucune menace majeure ni mineure ne se déclenche** (raids, infestations, meutes, fragments de vaisseau, folie des animaux).
- **40 ticks plus tard** (400 ticks de Core), la lettre « Fin de partie » arrive. Elle ne se ferme pas : elle reste dans la pile tant que la colonie est perdue.
- **2 000 ticks plus tard** (20 000 ticks de Core), si plus aucune personne du joueur ne vit nulle part, la lettre devient un choix : « Créer de nouveaux vagabonds » ou continuer à observer la carte.
- Les nouveaux vagabonds sont **trois personnes tirées comme les colons de départ**, qui entrent par une case du bord de la carte avec une chemise et leurs affaires de départ (les mêmes que celles d’une nouvelle partie), et la partie reprend. **Aucune menace majeure ne tombe pendant cinq jours** (30 000 ticks).
- Si un colon se tient de nouveau debout avant le choix (l’homme en noir, un prisonnier recruté, une caravane qui rentre), la fin est annulée et sa lettre retirée.

## Références de Core 1.6.4871

- `GameEnder` : `CheckOrUpdateGameOver` (après 300 ticks de Core ; aucun colon libre dans une carte, porté, en caravane contrôlée par le joueur ou en transporteurs ; `ticksToGameOver = 400`), `GameEndTick` (lettre à 0, remplacée par le choix à ±20 000 si `CanSpawnNewWanderers`), `CanSpawnNewWanderers` (aucun humanoïde vivant de la faction du joueur nulle part), `newWanderersCreatedTick` (−99 999 au départ).
- `IncidentWorker.CanFireNow` : `gameEnding` bloque les catégories `ThreatBig` et `ThreatSmall` ; `TicksGame < newWanderersCreatedTick + 300000` bloque `ThreatBig`.
- `ChoiceLetter_GameEnded`, `Dialog_ChooseNewWanderers` (trois colons de départ, 1 à 6, relance, retrait), `IncidentWorker_GameEndedWanderersJoin` (les personnes de départ arrivent par une case du bord découverte et accessible, avec leurs affaires ; puis `gameEnding = false` et `newWanderersCreatedTick`).
- Autres références lues pour l’audit : `StorytellerComp_OnOffCycle`, `StorytellerComp_CategoryMTB`, `StorytellerComp_RandomMain`, `StorytellerComp_Triggered`, `IncidentWorker_*` des incidents divers, `Storytellers.xml`, `Incidents_*.xml`, `GameConditions_Misc.xml`, `WorldObjects.xml`.

## Mise en œuvre

- `src/sim/game-ender-state-627.ts` (sans import, pour les validateurs et la page des règles) : constantes, état `GameEnder627`, commande, validateur strict, `threatsBlocked627`.
- `src/sim/game-ender-627.ts` : `noticeGameEnder627` (toutes les 10 ticks sur la carte de la colonie d’une partie à conteur dont la colonie a compté des colons ; la lecture locale d’abord, la campagne entière seulement si plus personne n’est debout ici), les deux lettres, `applyGameEnderWanderers627` (commande `game-ended-wanderers`, tout ou rien : les trois personnes, leurs vêtements et leurs affaires entrent ensemble ou pas du tout).
- Blocage des menaces : `advanceRaids` (grandes menaces, raids compris), `advanceSmallIncidents` (folie d’un animal) et la fonction d’admission des infestations de foreuse.
- Lettre : nouveau genre d’offre `game-ended` (sans échéance, `choice` quand elle propose les vagabonds) ; la fermeture est refusée tant qu’elle est dans la pile ; bouton « Créer de nouveaux vagabonds » dans la fenêtre de la lettre.
- Règle ajoutée à la page des règles (`src/rules/domains/world.ts`, « Fin de partie et nouveaux vagabonds »).

## Schéma 627 : pas un passage neutre

Un champ naît : `World.gameEnder627` (`revision`, `created`, `endingSince?`, `letterId?`, `choice?`, `newWanderersTick?`), champ de carte locale, **créé seulement à la première chute de la colonie** (une colonie qui n’est jamais tombée n’en a pas, et ses octets ne changent pas). Il est refusé en dessous de 627 (`validGameEnder627`, `tests/scenarios/old-schema.ts`), de même que l’offre `game-ended` d’une lettre. Les comportements (blocage des menaces, lettres) s’appliquent aussi aux anciennes parties une fois migrées, sans garde de schéma.

## Tableau Core / Elsewhere

## Incidents

| IncidentDef | Catégorie | Poids | Jour min. | Délai min. (j) | Durée (j) | Pts min. | Elsewhere | Valeurs d’Elsewhere | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alphabeavers | Misc | 0.5 | · | 30 | · | · | misc `alphabeavers` | poids 0,5 ; 30 j ; toundra, garrigue | identique |
| AmbrosiaSprout | Misc | 1.0 | · | · | · | · | misc `ambrosia-sprout` | poids 1 ; six biomes de Core | identique |
| Ambush | ThreatBig | · | · | 0.17 | · | · | caravane `ambush` | MTB par biome | identique |
| AnimalInsanityMass | ThreatBig | 1.3 | · | 1 | · | · | grande menace `mass-animal-insanity` | poids 1,3 ; 1 j | identique |
| AnimalInsanitySingle | ThreatSmall | 5 | · | 2 | · | · | petite menace (cassandra-small) | poids 5 ; 2 j | identique |
| Aurora | Misc | 1.2 | · | 15 | 0.125~0.35 | · | monde, ticket 1,2 | 15 j ; 0,125 à 0,35 j | identique |
| CaravanDemand | ThreatSmall | · | · | · | · | · | caravane `demand` | MTB par biome | identique |
| CaravanMeeting | Misc | · | · | 0.17 | · | · | caravane `meeting` | MTB par biome | identique |
| ColdSnap | Misc | 1.0 | · | 30 | 1.5~3.5 | · | misc `cold-snap` | poids 1 ; 30 j ; 1,5 à 3,5 j ; −20 °C | identique |
| CropBlight | Misc | 0.3 | · | 30 | · | · | misc `crop-blight` | poids 0,3 ; 30 j | identique |
| DeepDrillInfestation | DeepDrillInfestation | 1 | · | · | · | · | foreuse (deep-drill-infestation-580) | poids 1 | identique |
| DefoliatorShipPartCrash | ThreatBig | 2.0 | · | 15 | · | 400 | grande menace `defoliator-ship-part` | poids 2 ; 400 points ; 15 j | identique |
| Disease_AnimalFlu | DiseaseAnimal | · | · | · | · | · | maladies animales (flu-incidents) | contrôle propre | identique |
| Disease_AnimalPlague | DiseaseAnimal | · | · | · | · | · | maladies animales (flu-incidents) | contrôle propre | identique |
| Disease_FibrousMechanites | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_Flu | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | premier contrôle jour 9 (Phoebe 12) ; MTB par biome | identique |
| Disease_GutWorms | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_Malaria | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_MuscleParasites | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_OrganDecay | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_Plague | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_SensoryMechanites | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Disease_SleepingSickness | DiseaseHuman | · | · | · | · | · | maladies humaines (flu-incidents) | poids par biome (biome-disease-facts-256) | identique |
| Eclipse | Misc | 1.5 | · | 15 | 0.75~1.25 | · | monde, ticket 1,5 | 15 j ; 0,75 à 1,25 j | identique |
| FarmAnimalsWanderIn | Misc | 0.4 | · | · | · | · | misc `farm-animals` | poids 0,4 | identique |
| Flashstorm | Misc | 0.4 | · | 15 | 0.075~0.1 | · | misc `flashstorm` | poids 0,4 ; 15 j ; 0,075 à 0,1 j | identique |
| GameEndedWanderersJoin | Special | 0 | · | 60 | · | · | game-ender-627 (627) | choix après 2 040 ticks ; trois vagabonds ; 5 j de répit | adapté |
| GiveQuest_EndGame_ShipEscape | GiveQuest | 0 | · | · | · | · | quête « Offre de voyage » | poids 0 | identique |
| GiveQuest_Random | GiveQuest | 1 | 2 | · | · | · | quêtes naturelles (natural-quests-446) | jour 2 | identique |
| HeatWave | Misc | 1.0 | · | 30 | 1.5~3.5 | · | misc `heat-wave` | poids 1 ; 30 j ; 1,5 à 3,5 j ; +17 °C | identique |
| HerdMigration | Misc | 1.0 | · | · | · | · | misc `herd-migration` | poids 1 ; cinq biomes de Core | identique |
| Infestation | ThreatBig | 2.7 | · | 20 | · | 400 | grande menace `infestation` | poids 2,7 ; 400 points ; 20 j | identique |
| ManhunterAmbush | ThreatBig | · | · | 0.17 | · | · | caravane `manhunter-ambush` | MTB par biome | identique |
| ManhunterPack | ThreatBig | 2.0 | · | · | · | · | grande menace `manhunter-pack` | poids 2 | identique |
| MeteoriteImpact | Misc | 0.5 | · | · | · | · | misc `meteorite` | poids 0,5 | identique |
| OrbitalTraderArrival | OrbitalVisitor | 3 | · | · | · | · | commerce orbital (orbital-*) | poids 3 | identique |
| PsychicDrone | Misc | 1.0 | · | 15 | 0.75~1.75 | · | misc `psychic-drone` | poids 1 ; 15 j ; 0,75 à 1,75 j | identique |
| PsychicEmanatorShipPartCrash | ThreatBig | 2.0 | · | 15 | · | 400 | grande menace `psychic-ship-part` | poids 2 ; 400 points ; 15 j | identique |
| PsychicSoothe | Misc | 1.0 | · | 15 | 1.5~3.0 | · | misc `psychic-soothe` | poids 1 ; 15 j ; 1,5 à 3 j | identique |
| RaidEnemy | ThreatBig | 7.4 | · | · | · | · | grande menace `raid` | poids 7,4 | identique |
| RaidFriendly | AllyAssistance | 3.0 | · | · | · | · | aide alliée (assist-incidents-482) | 15 par an | identique |
| RansomDemand | Misc | 2.0 | · | · | · | · | misc `ransom-demand` | poids 2 ; effet +0,4 | identique |
| RefugeePodCrash | Misc | 1.5 | · | · | · | · | misc `refugee-pod` | poids 1,5 ; effet 0 | identique |
| ResourcePodCrash | Misc | 1.0 | · | · | · | · | misc `resource-pod` | poids 1 | identique |
| SelfTame | Misc | 1.0 | · | · | · | · | misc `self-tame` | poids 1 | identique |
| ShipChunkDrop | ShipChunkDrop | 3 | · | · | · | · | ship-chunk-drop (597) | poids 3 | identique |
| ShortCircuit | Misc | 1.0 | · | 8 | · | · | misc `short-circuit` | poids 1 ; 8 j | identique |
| SolarFlare | Misc | 1.3 | · | 15 | 0.15~0.5 | · | monde, ticket 1,3 | 15 j ; 0,15 à 0,5 j | identique |
| StrangerInBlackJoin | Special | 0 | · | 60 | · | · | stranger-in-black (598) | délai 18 ticks ; 60 j ; 3 colons | identique |
| ThrumboPasses | Misc | 0.7 | · | 13 | · | · | misc `thrumbo-passes` | poids 0,7 ; 13 j | identique |
| ToxicFallout | Misc | 0.12 | 60 | 90 | 2.5~10.5 | · | misc `toxic-fallout` | poids 0,12 ; jour 60 ; 90 j ; 2,5 à 10,5 j | identique |
| TraderCaravanArrival | FactionArrival | 4 | · | · | · | · | caravanes marchandes (trader-caravans-332) | poids 4 | identique |
| TravelerGroup | FactionArrival | 4 | · | · | · | · | voyageurs (visitors) | poids 4 | identique |
| VisitorGroup | FactionArrival | 4 | · | · | · | · | visiteurs (visitors) | poids 4 | identique |
| VolcanicWinter | Misc | 0.08 | 60 | 140 | 7.5~40 | · | misc `volcanic-winter` | poids 0,08 ; jour 60 ; 140 j ; 7,5 à 40 j | identique |
| WandererJoin | Misc | 0.4 | · | · | · | · | misc `wanderer-join` | poids 0,4 ; effet −0,4 | identique |
| WildManWandersIn | Misc | 1.0 | · | · | · | · | misc `wild-man` | poids 1 ; effet 0 | identique |

## Conditions de jeu

| GameConditionDef | Elsewhere | Valeurs | Statut |
| --- | --- | --- | --- |
| Aurora | misc-incidents-305.ts | humeur +14 | identique |
| ClimateCycle | absent | condition posée seulement par la partie de scénario `PermanentGameCondition` ; Elsewhere n’a pas d’éditeur de scénario | absent |
| ColdSnap | cold-snap.ts | −20 °C, transition 1 200 ticks | identique |
| Eclipse | eclipse.ts | lumière et production solaire réduites | identique |
| Flashstorm | flashstorm.ts | éclairs sur une zone | identique |
| HeatWave | heatwave.ts | +17 °C | identique |
| Planetkiller | absent | posée seulement par la partie de scénario `GameCondition_Planetkiller` (fin de partie programmée) | absent |
| PsychicDrone | psychic-state-350.ts | humeur selon le sexe et le niveau | identique |
| PsychicDroner | psychic-emanation-350.ts (fragment à émission psychique) | onde « Émetteur psychique », animaux proches enragés | identique |
| PsychicSoothe | psychic-state-350.ts | + humeur | identique |
| SolarFlare | cassandra-world.ts | coupure du courant | identique |
| ToxicFallout | toxic-fallout-state-294.ts | retombées toxiques | identique |
| VolcanicWinter | volcanic-winter-state-310.ts | −7 °C, ciel sombre | identique |

## Objets du monde

| WorldObjectDef | Elsewhere | Remarque | Statut |
| --- | --- | --- | --- |
| AbandonedCamp | worldMaps.retired, marqueur `retiredCamps` (30 j) | présent sous un autre nom | identique |
| AbandonedSettlement | worldMaps.retired : la case reste occupée | aucun marqueur visible | absent |
| Ambush | caravane tombée dans une embuscade | présent (carte temporaire) | identique |
| AttackedNonPlayerCaravan | carte « champ de bataille » (caravan-battlefield-*-261) | présent sous un autre nom | identique |
| Camp | carte « camp » de worldMaps | présent | identique |
| Caravan | groupes du monde (worldGroups) | présent | identique |
| Debug_Arena | absent | objet de débogage | absent |
| DestroyedSettlement | world-destroyed-settlement-263 | présent | identique |
| EscapeShip | escape-ship-site-419 | présent | identique |
| PeaceTalks | peace-talks-producer-293 | présent | identique |
| PocketMap | absent | sert aux cartes de poche d’Anomaly | absent |
| RoutePlannerWaypoint | src/ui/group-route-planner.ts | présent (interface seulement) | identique |
| Settlement | worldFactions.settlements | présent | identique |
| Site | worldSites263 | présent | identique |
| TravellingTransporters | capsules en vol (transport-409) | présent | identique |

## Restes

- **Randy Random est absent.** Il n’y a ni valeur de profil, ni composant `StorytellerComp_RandomMain`, ni choix dans l’interface. Il faut reprendre les paramètres de `Storytellers.xml` : tirage principal toutes les 1,35 jours en moyenne (`mtbDays`), poids des catégories (divers 3,5, grande menace 1,4, visiteurs orbitaux 1,1, arrivées de faction 2,4, petite menace 0,6, débris de vaisseau 0,22), au plus une grande menace par 13 jours, facteur de points 0,5 à 1,5, premier jour 1, maladies dès le jour 0, aide alliée 10 par an, quêtes tous les 0,2 jour au moins, débris de vaisseau doublés dans l’espace. **Contrôle** : lire `Storytellers.xml`, créer le profil, puis comparer le tableau des tickets divers au tableau d’Elsewhere par `tests/incidents-audit-627.test.ts`. Écart signalé à Saf : c’est un lot entier à lui seul (composant, calendrier, interface, importation des parties de Randy).
- **`AbandonedSettlement`.** L’abandon d’un établissement retire sa carte, et sa case reste occupée (`worldMaps.retired`), mais aucun marqueur n’apparaît sur le globe. Il faut un champ de présentation validé (comme `retiredCamps`) et les vues du globe ; les validateurs de projection exigent des clés exactes (piège du lot 617), d’où le report.
- **Fin de partie, adaptations** : le joueur ne choisit pas le nombre de vagabonds (1 à 6) et ne peut pas relancer ni retirer de personne ; les vagabonds n’ont pas de liens de parenté entre eux ; la case d’entrée est une case libre du bord sans test d’accès à la colonie (plus personne n’est là pour la chercher) ; la chute est constatée toutes les 10 ticks ; la règle de Core sur les colons prêtés par une quête n’existe pas ; le départ du vaisseau (crédits non fermés) suspend la fin sans suivre `ShipCountdown` ; la pause de 5 jours ne s’applique pas aux incidents de caravane ; les raids déjà en cours se retirent par la règle d’Elsewhere (colonie à terre), pas par `Trigger_GameEnding` (2 500 ticks de Core), et la retraite des raids mécanoïdes n’a pas été vérifiée.
- `ClimateCycle`, `Planetkiller`, `PocketMap`, `Debug_Arena` : absents, avec leur raison plus haut ; ils n’appartiennent pas au jeu de base joué.

## Tests

- `tests/incidents-audit-627.test.ts` : poids du tirage divers, effets sur la population, délais, durées, températures, incidents de caravane.
- `tests/game-ender-627.test.ts` : silence tant qu’un colon se tient debout ; fin 10 ticks après la chute, lettre à 40 ticks puis choix à 2 040 ; annulation quand un colon revient ; commande refusée hors choix ; trois vagabonds au bord avec chemise ; fin du répit exactement 30 000 ticks plus tard ; sauvegarde et rechargement identiques, rejeu identique de la commande ; validation stricte et refus en dessous de 627.
