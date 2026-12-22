# Arrivée des raids et accès à la colonie (schéma 638)

Lot du 19 décembre, confié à l’agent des raids. Il reprend deux écarts laissés par le [lot 635](raids-percee-fin-635-20261219.md) :
- une colonie enfermée dans la roche ne recevait aucun raid à pied, parce que l’accès à la colonie n’était pas calculé comme `CanReachColony` de Core ;
- le tireur mécanoïde ordinaire d’un raid de percée restait en escorte au lieu de tirer sur le mur.

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

En chemin, le lot ajoute la sape de Core (`JobGiver_AISapper`) à travers la roche : sans elle, le raid arrivé devant une colonie scellée restait planté au bord de la carte. Ce qui reste est dans la dernière section.

## Ce que le joueur voit changer

- **Une base creusée dans la montagne, sans aucune issue, reçoit ses raids.**
  - Les raids à pied arrivent au bord de la carte, comme dans Core, au lieu de ne jamais venir.
  - Cela vaut pour tous les raids, pour les quêtes, pour les renforts amis et pour le tutoriel.
- **Les assaillants creusent la roche pour l’atteindre.**
  - Un raid ordinaire qui ne trouve aucun chemin jusqu’aux colons, même en abattant murs et portes, sape.
  - Le pillard prend le chemin le moins coûteux à travers tout ce qui se détruit, roche comprise.
  - Il creuse à la pioche le premier rocher de ce chemin, depuis la case qui le précède.
  - Quand le rocher tombe, il continue vers le suivant ou rejoint les colons.
  - Un raid de percée faisait déjà tomber la roche depuis le lot 635 : il arrive maintenant devant une colonie scellée.
- **Les cases d’entrée sont choisies comme dans Core.** Un raid à pied n’entre jamais par une case du bord sous un toit, ni par une case dans le brouillard.
- **Les machines d’un raid de percée tirent sur le mur.** Quand aucun briseur ne peut abattre le mur, par exemple quand la termite est morte, ses lanciers, piquiers et mille-pattes tirent sur le mur avec leurs armes ordinaires :
  - par rafales : 24 décharges pour le mille-pattes blaster, 25 balles pour le mille-pattes mitrailleur ;
  - le lance-flammes du mille-pattes incendiaire ne vise qu’une cible inflammable ;
  - la termite et les autres machines ne tirent plus à travers un camarade.

  Avant, elles restaient toutes en escorte et le raid n’avançait plus.

## Ce que fait Core (1.6.4871)

Classes lues : `Reachability` (`CanReachColony`, `CanReachFactionBase`, `CanReachBiggestMapEdgeDistrict`), `RCellFinder` (`TryFindRandomPawnEntryCell`, `IsGoodDestination`), `CellFinder.TryFindRandomEdgeCellWith`, `PawnsArrivalModeWorker_EdgeWalkIn`, `Tile.AllowRoofedEdgeWalkIn`, `DropCellFinder.FindRaidDropCenterDistant`, `RaidStrategyWorker` (`CanUseWith`, `SelectionWeightForFaction`), `IncidentWorker_RaidEnemy.ResolveRaidStrategy`, `RaidStrategyWorker_ImmediateAttackSappers`, `Duties_Misc.xml` (devoir `AssaultColony`), `JobGiver_AISapper`, `DigUtility.PassBlockerJob`, `JobDriver_Mine`, `PathFinderCostTuning`, `LordToil_AssaultColonyBreaching` (`UpdateAllDuties`, `BalanceAndSetDuties`), `BreachingUtility.FindVerbToUseForBreaching`, `JobGiver_AIBreaching`.

**Accès à la colonie.** `CanReachColony(c)` vaut vrai pour une case praticable si l’une de ces conditions tient :
- un pion de la faction du joueur peut l’atteindre ;
- elle peut toucher un bâtiment de la colonie (`PathEndMode.Touch`, `TraverseMode.PassDoors`) ;
- elle atteint, portes franchies, le plus grand district qui touche le bord de la carte (le plus de régions).

La dernière clause rend « atteignable » tout le pourtour ouvert de la carte, même quand la colonie est scellée.

**Case d’entrée.** `TryFindRandomPawnEntryCell` exige une case :
- où l’on peut se tenir, sur un terrain sans danger ;
- sans toit (aucun modificateur de tuile de Core n’autorise `allowRoofedEdgeWalkIn`) ;
- reliée à la colonie par `CanReachColony`, dans un district qui touche le bord ;
- hors du brouillard.

**Stratégie.** Le choix de la stratégie (`ResolveRaidStrategy`) ne regarde jamais l’accès : il tire au poids parmi les stratégies dont `CanUseWith` et un mode d’arrivée conviennent. Une colonie sans chemin ne change donc pas la stratégie tirée. C’est la conduite du raid qui s’adapte :
- un raid de percée trace son chemin à travers la roche (lot 635) ;
- un assaut ordinaire sape.

**Sape.** Le devoir `AssaultColony` finit par `JobGiver_AISapper` avec `canMineNonMineables` faux (`canMineMineables` reste vrai). Celui-ci :
- cherche un chemin `PassAllDestroyableThings` vers sa destination ;
- en prend le premier obstacle (`FirstBlockingBuilding`) et la case qui le précède ;
- appelle `DigUtility.PassBlockerJob` : un `Mineable` est miné (`MineOrWaitJob`) si le pion peut miner, sinon frappé ; un autre bâtiment est visé par une arme de destruction ou frappé au corps à corps.

Les coûts du chemin viennent de `PathFinderCostTuning.DefaultTuning` :
- un mur coûte 70 plus 0,2 par point de vie ;
- un rocher autant, plus 0 (`costBlockedWallExtraForNaturalWalls`) ;
- une porte 50 plus 0,2 par point de vie.

`JobDriver_Mine` frappe toutes les `Round(100 / MiningSpeed)` tics, avec une vitesse d’au moins 0,6 pour un pion qui n’est pas au joueur, et 80 dégâts à la roche naturelle. Le travail expire après 450 à 550 tics (`ExpiryInterval_ShooterSucceeded`), puis le devoir est repensé. Le rocher est réservé à un seul mineur.

**Tir des machines.** `FindVerbToUseForBreaching` donne à une machine son arme principale :
- si elle blesse et n’est pas une arme de destruction, la machine entre dans `pawnsRangedGeneral` ;
- sans aucune arme de destruction dans le groupe, ce sont eux qui percent (`BalanceAndSetDuties`) ;
- avec une termite, ils l’escortent.

`JobGiver_AIBreaching` pose `preventFriendlyFire` sur le tir de tout briseur, machines comprises.

## Ce que fait le code

- `src/sim/raid-colony-reach-638.ts` (nouveau) : `colonyReach638`, `CanReachColony` pour toutes les cases à la fois, sur les régions existantes (`regions.ts`, en cache). Trois sources : les colons, le contact des bâtiments de la colonie, le plus grand district du bord. Il est calculé une fois par décision d’arrivée.
- `src/sim/raid-space.ts` :
  - `raidColonyReach` passe par `colonyReach638` ;
  - `raidEdgeCandidates` refuse les cases sous un toit ou dans le brouillard ;
  - `raidRoute` reçoit l’option `sapper` : quand le graphe stratégique (murs et portes ôtés) ne trouve rien, le chemin de sape donne le premier obstacle.
- `src/sim/raid-sapper-638.ts` (nouveau) :
  - `sapperBlocker638` : Dijkstra aux coûts de Core, pas droits ;
  - `advanceSap638` : marche jusqu’à la case avant le rocher, réservation, coups de pioche par `strikeMineable` ;
  - `validSap638` : validation du travail.
- `src/sim/raid-behavior.ts` : le travail de sape est tenu jusqu’à sa fin, son expiration, une blessure ou un devoir de percée ; un pillard qui le marche n’est pas revu par la revue de route.
- `src/sim/raid-breach-behavior-614.ts` :
  - les machines sans arme de destruction tirent sur le mur (`mechGunBreach638`) ;
  - rafales, `preventFriendlyFire` ;
  - le mille-pattes incendiaire porte une arme à flamme.
- `src/sim/raid-arrival-638.ts` (nouveau) : constante du schéma et garde du tir des machines.
- `src/sim/raid-breach-614.ts`, `src/sim/raid-breach-save-614.ts`, `src/sim/raid-save.ts`, `src/sim/raid-state.ts` : types et validations.
- `src/sim/fire.ts`, `src/sim/health.ts`, `src/sim/needs.ts` : le travail de sape tombe avec le travail de saccage (en feu, à terre, effondrement).
- Page des règles : nouvelle règle « Arrivée des raids et sape », règle « Raids de percée » mise à jour (`src/rules/domains/danger.ts`).

Coût : l’accès est un étiquetage des régions en cache, fait une fois par arrivée. Le chemin de sape n’est cherché que quand le graphe stratégique ne trouve rien, au plus une fois par décision et sous le budget de recherche, et le travail tient ensuite 450 à 550 tics sans nouvelle recherche.

## Format de sauvegarde

Le schéma 638 **ajoute deux formes** :
- `RaiderState.sap638` : le travail de sape d’un pillard (`x`, `z`, `post`, `startCore`, `interval`, `hitAt` facultatif) ;
- `BreachDuty614.shot.shots` : les tirs restants de la rafale d’une machine (1 à 24, jamais avec `cast`).

Les deux sont refusées sous 638. `asOldSchema` (`tests/scenarios/old-schema.ts`) les retire sous 638 : le pillard repense son devoir, la machine reprend sa visée.

L’accès à la colonie, les cases d’entrée, la sape et le tir des machines sont des comportements. Ils valent aussi pour les anciennes parties, qui passent au schéma 638 au chargement.

## Tests

`tests/raid-arrivee-638.test.ts` :
- **accès comme `CanReachColony`** :
  - une arête de roche coupe la carte : l’ouest, plus grand, est atteint, l’est non ;
  - des colons scellés dans la roche laissent l’ouest atteint ;
  - un mur de la colonie à l’est rend l’est atteint, un bâtiment sans faction non ;
  - une case du bord sous un toit est refusée ;
  - sans colon debout, aucun accès ;
- **premier raid de Cassandra** devant une colonie scellée :
  - il arrive à pied au bord ;
  - ses pillards creusent la roche depuis la case qui précède le rocher, 80 points par coup ;
  - sauvegarde, rechargement et rejeu identiques pendant la sape ;
  - le travail est refusé par un monde 637, et la projection vers 637 se charge ;
- **chemin de sape** : constantes de Core, rocher puis mur de bois en premier obstacle, même résultat quand on le refait ;
- **raid tribal de percée** devant la colonie scellée : la cible est la roche, la roche perd des points de vie, rejeu identique ;
- **raid mécanoïde de percée sans termite** :
  - les mille-pattes blasters et les lanciers prennent le devoir de percée et tirent sur la roche, par rafales ;
  - sauvegarde et rejeu pendant une rafale ;
  - la rafale est refusée par un monde 637, et la projection se charge.

Fichiers existants relancés, tous verts :
- `raid-breach-614`, `raid-breach-fin-635`, `raid-breach-restes-622`, `raid-arrival-333`, `raid-trash-581`, `raid-trash-582`, `mechanical-breach-continuity`, `raid-staging-330`, `raider-route-review-570`, `raids`, `raid-spawn-v183` et `rules-page` (88 tests) ;
- `raid-colony` : il a dépassé son minuteur de 6 minutes quand il tournait avec les tests des autres agents ; relancé seul, il passe en 154 s ;
- `migration-final-validation`, seul.

Mesure : sur une carte de 250 × 250, `colonyReach638` prend 10 ms la première fois (les régions sont construites), puis 0,5 ms ; `raidEntries` prend 1,2 ms.

## Écarts et restes

- **Chemin de sape en pas droits**, cherché seulement quand aucun chemin à travers murs et portes n’existe. Core cherche toujours un chemin `PassAllDestroyableThings` à huit directions. Le chemin stratégique des murs (largeur d’abord, sans coûts) reste celui d’avant.
- **Pas de frappe sur la roche** pour un pillard incapable de miner ni pour une machine : Core la frapperait au corps à corps (`MeleeOrWaitJob`). Un raid mécanoïde ordinaire devant une colonie scellée reste donc au bord. Un raid mécanoïde de percée, lui, abat la roche.
- **Mineur en attente** : le deuxième pillard sur un même rocher attend sur place, au lieu d’errer à 10 cases (`WaitNearJob`).
- **Vitesse de minage** lue sans la lumière ni l’apprentissage du minage du pillard ; les blocs tirés par un pillard ne sont pas interdits (Core les interdit).
- **Accès** : les bêtes et les machines de la colonie ne comptent pas parmi ses pions ; le contact en diagonale suit une règle de coin simplifiée.
- **Arrivée** : la case d’entrée garde le tirage d’Elsewhere (bord trié par distance au premier point), pas les cent tirages au hasard puis le mélange de `TryFindRandomEdgeCellWith` ; le terrain dangereux n’existe pas dans Core sans extension.
