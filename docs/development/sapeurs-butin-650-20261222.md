# Raids de sapeurs et butin des pillards (schéma 650)

Lot du 22 décembre, confié à l’agent des raids. Branche n° 4 de la [carte des priorités](priorites-20261219.md). Il reprend les deux systèmes laissés absents par le [lot 647](raids-enlevement-647-20261219.md) et les restes de la sape du [lot 638](raids-arrivee-638-20261219.md).

## Ce que le joueur voit changer

- **Un raid peut contourner les défenses.**
  - À partir de 700 points, les pirates, les tribus et les étrangers peuvent choisir la stratégie des sapeurs. À 1 000 points et plus, elle a un poids de 0,4 face à l’assaut direct, qui a 1.
  - Le groupe vise un endroit de la colonie, un lit d’abord, et y va tout droit à travers la roche, les murs et les portes, en évitant les tourelles qu’il connaît.
  - Les sapeurs creusent la roche, abattent les murs à la pioche (40 points de vie par coup) ou les font sauter à la grenade. Les autres les escortent.
  - Tuer le sapeur fait passer le relais au meilleur mineur restant. S’il n’y en a plus, le raid devient un assaut ordinaire.
  - Le message d’arrivée l’annonce : « Leurs sapeurs vont creuser et ouvrir les murs pour contourner vos défenses. »
- **Les pillards portent du butin.**
  - Argent, médicaments, composants, repas, drogues, jade ou neutroamine selon la faction ; plastacier et composants pour les mécanoïdes.
  - Un pillard mort ou à terre lâche ce qu’il porte. Celui qui s’enfuit l’emporte. Une machine détruite laisse sa part à côté de sa carcasse.
  - La valeur suit les points du raid : 120 d’argent à 100 points, 500 à 1 000, 1 000 à 4 000 et plus. Elle est divisée par l’échelle des menaces de la difficulté et multipliée par le réglage « Butin des raids » de la difficulté personnalisée, qui ne servait à rien jusqu’ici.
  - Un siège n’apporte pas de butin.
- **La sape ordinaire est complétée** (raids sans aucun chemin vers la colonie) :
  - le chemin passe aussi en biais, sans couper le coin d’un mur ou d’un rocher ;
  - les machines creusent la roche : un raid mécanoïde ordinaire ne reste plus au bord d’une colonie scellée ;
  - un pillard qui ne sait pas miner frappe la roche au corps à corps ;
  - un porteur de grenades les lance sur le mur ou la porte qui barre le chemin ;
  - quand un autre creuse déjà le rocher, le pillard attend à côté ;
  - ce que les pillards sortent de la roche est interdit au joueur, comme dans Core.
- **Une drogue ne garde plus en vie quelqu’un dont le cerveau est détruit.** Écart trouvé par les tests du lot : un pillard sous go-juice, cerveau détruit, restait « à terre » et la sauvegarde devenait invalide. Core n’applique les effets d’une drogue ou d’une maladie à une capacité que si les organes seuls donnent plus de zéro (`PawnCapacityUtility.CalculateCapacityLevel`).

Les parties en cours reçoivent ces règles à leur passage au schéma 650 ; un raid déjà arrivé garde sa stratégie et n’obtient pas de butin.

## Références de Core lues (1.6.4871)

- **Stratégie** : `RaidStrategies_Sapper.xml` (`ImmediateAttackSappers`), `RaidStrategyWorker_ImmediateAttackSappers`, `RaidStrategyWorker_WithRequiredPawnKinds`, `SappersUtility`, `PawnKindDef.canBeSapper`.
  - Poids (700, 0) → (1 000, 0,4) ; facteur des points (0, 0,85) → (5 000, 0,60), puis au moins 1,05 fois le genre le moins cher qui peut saper (50 pirate, 50 tribu, 70 étranger).
  - Arrivées : bord à pied, bord en capsules, et les mêmes en plusieurs groupes.
  - Bon sapeur : genre qui peut saper, minage 4 au moins, arme destructrice de bâtiments. Sapeur de secours : sans l’arme.
  - `CanUsePawn` : le premier membre doit être au moins de secours ; un genre qui peut saper et porte une arme destructrice doit savoir miner.
- **Groupe** : `LordJob_AssaultColony` (sapeurs), `LordToil_AssaultColonySappers`, `LordToilData_AssaultColonySappers`.
  - Renoncement après 33 000 à 38 000 ticks. Escorte à 23 à 26 cases au corps à corps, 15 à 19 à distance.
  - La transition `Trigger_PawnLost` du devoir est écrite avant `Trigger_NoFightingSappers` et répond toujours la première : sans sapeur, le groupe garde son devoir et tout le monde reçoit `AssaultColony`.
- **Devoirs** `Sapper` et `Escort` (`Duties_Misc.xml`), `JobGiver_AISapper`, `DigUtility.PassBlockerJob`, `JobDriver_Mine`, `JobDriver_AttackMelee`.
  - Destination atteinte à moins de 10 cases, même pièce, à 9 régions sans porte ; une autre est alors tirée.
  - Combat à 12 cases pour le sapeur, 65 pour l’escorte. Travaux de 450 à 550 ticks. Attente à 10 cases.
  - `JobDriver_Mine` : 80 dégâts à la roche naturelle, 40 à autre chose, vitesse 0,6 au moins hors du joueur.
- **Butin** : `IncidentWorker_RaidEnemy.GenerateRaidLoot`, `FactionDef.raidLootValueFromPointsCurve` et `raidLootMaker`, `ThingSetMaker_MarketValue`, `ThingSetMakerByTotalStatUtility`, `RaidLootDistributor`, `Difficulty.EffectiveRaidLootPointsFactor`, `RaidStrategyDef.raidLootValueFactor`.
  - Courbe humaine (35, 15) (100, 120) (1 000, 500) (2 000, 800) (4 000, 1 000) ; mécanoïdes (35, 8) (100, 60) (1 000, 250) (2 000, 400) (4 000, 500).
  - Difficulté : 1 ÷ échelle des menaces (bornée entre 0,3 et 10) × `raidLootPointsFactor`.
  - Distribution : le pillard le plus fort d’abord, puis les autres, 10 kg par taille de corps avant le suivant, cinq essais puis une remise forcée.
  - Les quinze biens des quatre faiseurs existent déjà dans Elsewhere : aucun ne manque.

## Code

- `src/sim/raid-sappers-650.ts` : poids, points, composition, sapeurs, groupe, message, validation.
- `src/sim/raid-sapper-behavior-650.ts` : devoirs du sapeur et de l’escorte, `passBlocker650`.
- `src/sim/raid-sapper-638.ts` : chemin en huit directions (`sapperPath650`), murs à la pioche, roche au corps à corps, réservation.
- `src/sim/mech-sap-650.ts` : le minage des machines.
- `src/sim/raid-loot-650.ts` et `raid-loot-drop-650.ts` : valeur, tirage, distribution, part des machines et sa chute.
- `src/sim/raid-spawn.ts`, `raid-pods-333.ts`, `raid-arrival-333.ts`, `mechanoid-raids.ts` : tirage de la stratégie, naissances, capsules, points des raids mécanoïdes.
- `src/sim/body-capacities.ts` : effets sur une capacité nulle.

Une recherche de chemin de sape n’est faite que lorsqu’un sapeur repense son devoir (toutes les 450 à 550 ticks pendant un travail, 500 pendant une marche), jamais à chaque tick. Sur la carte d’essai de 64 × 64 cases, un raid de 13 à 19 sapeurs coûte de 0,4 à 0,7 ms par tick en moyenne ; pas de mesure sur une grande colonie.

## Sauvegarde

Champs gardés par le schéma 650, refusés avant et retirés par `asOldSchema` :

- `RaidGroup.sapper650` : destination et devoirs ;
- `RaidSap638.structureId` et `melee` : mur miné, roche frappée ;
- `Mechanoid.sap650` : la roche qu’une machine creuse ;
- donneur `sapper650` d’un travail de saccage : la grenade sur le mur ;
- `RaidPod333.loot650` et `MechanoidRaidGroup.loot650` : le butin d’un pillard encore dans sa capsule, et la part des machines ;
- `planCooldown` d’une personne jusqu’à 50 (20 avant).

Le butin d’un pillard débarqué est fait de vraies piles dans son inventaire : aucun champ nouveau.

## Tirages privés

Core tire le butin dans son flux global. Elsewhere le tire dans un flux privé, dérivé de la graine du monde et du numéro du raid : aucun tirage existant d’un raid ne bouge. Un pillard refusé par la stratégie des sapeurs est tiré de nouveau (60 essais au plus) avec une graine de naissance dérivée, le premier essai gardant la graine ordinaire.

## Écarts et restes

- **Case d’entrée** : tirée également parmi les cases valables du bord. Core essaie d’abord une route, puis des cases au hasard : même répartition à peu près, tirages différents.
- **Chemin d’un assaut ordinaire** : un raid qui n’est pas de sapeurs cherche encore d’abord un chemin à travers les murs et les portes, et la roche seulement ensuite. Core compare les deux d’un coup. Une colonie à la fois murée et rocheuse est donc attaquée par ses murs même quand la roche serait plus courte.
- **Butin des machines** : gardé par leur raid et non dans un inventaire visible. Une machine qui quitte la carte emporte sa part.
- **Sans butin** : les raids sans faction du registre (anciens camps, raid du tutoriel), les embuscades et les défenseurs des sites, qui ne sont pas des `RaidEnemy` dans Core non plus. Les raids qui frappent un camp de caravane en portent.
- **Stratégie des sapeurs** : jamais tirée pour les raids d’une quête, d’un camp de caravane ou du réacteur du vaisseau, dont les groupes ont leur propre stratégie ici.
- **Message** : quand il est déjà long (plusieurs groupes), la phrase des sapeurs est raccourcie.
- **Rendu** : le minage d’un mur et celui d’une machine n’ont pas été regardés à l’écran.

## Tests

- `tests/raid-loot-650.test.ts` (6) : courbes, difficulté, faiseurs, distribution, raid réel, mort, fuite, à terre, siège, capsule, machines, reprise, refus avant 650.
- `tests/raid-sappers-650.test.ts` (6) : poids, arrivées, composition, raid réel dans la roche et contre des murs, relais des sapeurs, chemin, machines, reprise et rejeu identiques, refus avant 650.
- Tests existants adaptés au lot : `tests/raid-drifter-529.test.ts` (le pénitent du raid d’introduction porte maintenant du butin ; deux refus d’anciens schémas étaient déjà masqués par le champ `assault647` du lot 647 et sont de nouveau vérifiés) et `tests/burning-raider-592.test.ts` (le pillard part de plus loin, pour marcher quelle que soit l’arme tirée).
- Échec déjà présent avant ce lot, laissé tel quel : `tests/camp-pressure-v260.test.ts`, cas `rng: 1`, où le raid de machines d’un camp se crée alors que le test attend un échec.
