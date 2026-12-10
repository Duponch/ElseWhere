# Raids pirates de Core (schéma 571, 10 décembre 2026)

Écart signalé à la fin du [lot 570](cadavres-humains-570-20261210.md) : un raid pirate d’Elsewhere tirait ses membres parmi quatre types seulement (vagabond, cogneur, charognard, pirate), avec l’ancien barème de points et des armes tirées dans une table propre au projet. La faction pirate de Core (`Pirate`, `Factions_Misc.xml`) en a treize, répartis dans six compositions de combat.

## Ce que fait Core (1.6.4871)

- `PawnGroupMakerUtility.GeneratePawns` : la composition (`PawnGroupMaker`) est tirée selon sa fréquence parmi celles qui peuvent produire quelqu’un avec ces points (`maxTotalPoints`, au moins une option dans les points). La faction pirate en a six : mélange (100), mêlée (30), tireurs (20), explosifs (15), tireurs d’élite (10), vagabonds (2,5, jusqu’à 1 000 points).
- `ChoosePawnGenOptionsByPoints` : les points se dépensent un membre à la fois parmi les options qui tiennent dans le reste et sous le coût maximal par membre (`maxPawnCostPerTotalPointsCurve`) ; chaque option est pondérée par sa fréquence et par la fraction de son coût sur le plus cher vu jusque-là (`PawnWeightFactorByMostExpensivePawnCostFractionCurve` : 0,01 à 20 %, 0,3 à 30 %, 1 à 50 % et au-delà). Un seul chef de faction (`PirateBoss`).
- Une composition admise sur sa seule option la moins chère peut n’avoir aucune option sous le coût maximal (un cogneur de 50 points à 60 points, un tireur d’élite à 300) : elle ne produit personne et le raid n’a pas lieu.
- `PawnApparelGenerator`, `PawnWeaponGenerator`, `PawnInventoryGenerator` : chaque type a son budget de vêtements, sa probabilité de couvre-chef, ses vêtements obligatoires (ceinture-bouclier du sabreur), ses étiquettes d’armes et leur budget, ses médicaments (`inventoryOptions`), sa probabilité de biocodage.

## Dans Elsewhere

Module `src/sim/pirate-raids-571.ts` : les six compositions, leurs fréquences et options (`PIRATE_MAKERS_571`), le tirage de la composition puis la dépense des points (`choosePirateComposition571`), la validation d’une composition sauvegardée (`validPirateComposition571`). La composition retenue est gardée dans le raid (`group571`). Elle sert aux raids de Cassandra, aux menaces du réacteur du vaisseau et aux poursuivants des menaces de quête ; une quête dont les poursuivants seraient zéro n’est pas proposée.

Huit nouveaux types de pillards (`raid-factions-331.ts`) : grenadiers destructeur, IEM et fumigène, mercenaires lourd, sabreur, tireur d’élite et d’élite, chef pirate, avec leurs coûts Core et leurs fourchettes de résistance une fois prisonniers.

Équipement par type :

- vêtements (`drawPirateApparel571`, `assist-villager-apparel-53.ts`) : budget et couvre-chef de Core, ensemble de vêtements industriels, sans sac à fusées pour le pirate et le sabreur, armures de marine et de reconnaissance pour l’élite et le chef ; le sabreur porte toujours une ceinture-bouclier ;
- armes (`src/sim/pirate-weapons-571.ts`) : cogneur en mêlée de base (masse, glaive, gourdin, couteau), grenadiers à grenades ou lance-fumigènes, lourd au minigun ou aux lance-roquettes, sabreur en mêlée médiévale (masse, glaive, épée longue, lance), tireur d’élite au fusil de précision, élite et chef aux armes de spécialistes. Une arme tranchante en bois garde 1 % de sa fréquence (`IsDerpWeapon`), le budget est tiré avant l’arme et chaque arme pèse sa fréquence multipliée par son prix ;
- médicaments en inventaire selon le type, avant l’arme ; qualité tirée sauf pour les armes qui n’en ont pas dans Core (grenades, lance-roquettes, gourdins) ; biocodage selon le type (10 à 30 %), seulement pour une arme biocodable.

Les compositions avant 571 gardent l’ancienne projection à quatre types ; une sauvegarde 570 qui nommerait un type ou une composition du schéma 571 est refusée. Migration 570 → 571 par le seul numéro.

Corrigé au passage : le lance-fumigènes a une qualité dans Core (`BaseHumanMakeableGun`, comme le lance-flammes incendiaire), il n’en avait pas dans Elsewhere. À partir du schéma 571 il en reçoit une à la fabrication et au tirage des pillards ; les grenades et les lance-roquettes n’en ont toujours pas, comme dans Core. Les contrôles de sauvegarde, de fonte et de projectiles reçoivent le schéma.

## Contrôles

- `tests/pirate-raids-571.test.ts` : compositions valides sur huit budgets et 150 graines, treize types tous tirés, chef unique, vagabonds seuls sous 1 000 points, compositions vides seulement quand Core n’a plus d’option ; vagabond trois fois plus rare qu’avec l’ancienne projection une fois les mercenaires abordables ; équipement par type (armes dans leur ensemble, ceinture-bouclier du sabreur, armure de l’élite, médicaments, biocodage), raid valide et relu à l’identique ; ancienne projection avant 571 ; type 571 refusé dans une sauvegarde 570 ; qualité du lance-fumigènes.
- Suites voisines : 36 fichiers de raids, arrivée, mise en scène, factions, quêtes, menaces du réacteur, prisonniers, renforts et leur équipement, conteur ; 56 fichiers de fonte, munitions, projectiles et migrations entières (Les Forges, Les Aulnes, Les Éclaircies). Tous verts ; `assist-colony-482` dépasse son minuteur de 330 s quand les migrations entières tournent à côté et passe seul (277 s).
- Deux oracles périmés alignés sur Core : `raids-v105` attendait l’arme historique de chaque rôle pirate (cogneur au couteau en plastacier) au lieu du tirage Core du type ; `apparel-reserves-v455` attendait depuis le schéma 569 qu’une chemise par terre hors réserve ne compte pas, alors qu’un produit non-ressource se compte sur toute la carte (`RecipeWorkerCounter.CountProducts`).
- Les types du schéma 571 sont aussi refusés avant 571 dans les personnes de la planète gardées après l’abandon d’une carte (`world-lost-save.ts`).

## Garde des performances

`node scripts/perf-guard.mjs` sur Yes, machine au calme : ×1 −4,6 %, ×6 +1,4 % (verdict « ok »).

## Restent signalés

- Les pillards ne prennent pas de drogues de combat (Core en donne à certains types, avec leur IA de consommation) ni d’implants (`techHediffs` des mercenaires).
- Les gardes des caravanes étrangères rencontrées sur la carte du monde gardent l’ancienne composition pirate et leurs armes historiques.
- La courbe de fraction de coût n’est pas appliquée aux tribus et aux étrangers (leurs options ont des coûts proches, l’effet est faible).

## Publication

Publié le 10 décembre : commit `6c6a3c9a0`, déploiement Cloudflare `e2edc797` à la place de `f2b371e2`, 80 contrôles d’octets identiques (copie propre par `git archive`, typage et build Pages verts).
