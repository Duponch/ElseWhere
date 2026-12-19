# Raids de percée, fin des restes (schéma 635)

Lot du 19 décembre, confié à l’agent des raids. Il reprend les restes de la [note 622](raids-percee-restes-622-20261215.md) : percée à travers la roche naturelle, coût du terrain sur le chemin de percée, pièces piégées, mécanoïde « récemment blessé » et scorie sous un cadavre de mille-pattes. Ce qui reste est dans la dernière section.

Publié le 19 décembre 2026 avec les lots 632 à 637 : commit `b49b55308`, déploiement Cloudflare `b1d925d8`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit, avec quatre paires (la première passe à deux paires était brouillée par la charge de la machine) : ×1 −4,3 %, ×6 −13,4 %, verdict « ok » aux deux vitesses.

## Ce que le joueur voit changer

- **Une base creusée dans la montagne ne protège plus d’un raid de percée.** Le chemin de percée traverse la roche naturelle comme un mur : une case de roche coûte autant qu’un bâtiment de mêmes points de vie, plus 20. Les briseurs l’attaquent comme un mur : le briseur tribal à la hache, le grenadier à la grenade, le tireur ordinaire à balles, la termite à l’obus de percussion.
- **Les explosions et les balles abîment la roche partout**, pas seulement dans un raid :
  - une explosion frappe aussi les cases de roche qui bordent sa zone, avec le facteur des bâtiments infranchissables (bombe ×4, percussion ×15) ;
  - une balle arrêtée par la roche lui retire ses dégâts.

  Une roche détruite ainsi devient un sol miné, comme sous la pioche, avec la même chance de laisser un bloc.
- **Le chemin de percée lit le terrain.** Une case libre coûte son coût de déplacement :
  - le plus élevé du sol, des meubles franchissables, des tas et des plantes, ainsi que de la neige ;
  - +1 000 pour une case en feu, +150 pour chaque feu voisin.

  Le tracé contourne donc l’eau peu profonde, la boue et les incendies quand le détour coûte moins.
- **Les pièces piégées sont évitées.** Le chemin évite une pièce encore dans le brouillard qui abrite ou touche :
  - une ruche ;
  - un caisson cryogénique ancien ;
  - une machine endormie.

  Chaque case de cette pièce et de son bord coûte 600 : le groupe n’ouvre plus un complexe ancien en passant.
- **Une machine briseuse blessée riposte.** Une termite touchée par une violence extérieure, même un coup arrêté par son blindage, s’occupe d’abord pendant 600 tics de Core (10 s) de tout ennemi à 65 cases, au lieu de continuer à pilonner le mur. Avant, elle ne réagissait qu’aux ennemis à 12 cases.
- **La scorie d’un mille-pattes tombe comme dans Core.** La case est tirée comme le fait le jeu de base. Si cette case est celle du cadavre ou porte déjà une pile, la scorie va à la case libre la plus proche (voir les écarts). Ce comportement vaut aussi pour les anciennes parties.

## Ce que fait Core (1.6.4871)

Classes lues : `BreachingGrid` (`CreateBreachPath`, `CustomTuning.SetupOffsetGrid`, `DangerousRoomCost`), `PathGridJob.CostForCell`, `PathGrid.CalculatedCostAt`, `PathUtility.IsDestroyable`, `BreachingUtility` (`ShouldBreachBuilding`, `IsWorthBreachingBuilding`, `CanDamageTarget`, `CanSoloAttackTargetBuilding`), `Duties_Misc.xml` (arbre `Breaching`), `ThinkNode_HarmedRecently`, `Pawn.PostApplyDamage`, `Pawn_MindState.Notify_DamageTaken`, `DamageDef` (`buildingDamageFactorImpassable` et `buildingDamageFactorPassable`), `Mineable`, `GenLeaving.DoLeavingsFor`, `CellFinder.TryFindRandomCellNear`, `GenList.Shuffle`.

Valeurs reprises :

- **Coût d’une case sur le chemin de percée** (`PassAllDestroyableThings`).
  - Un bâtiment destructible coûte `costBlockedWallBase` 20 plus `RoundToInt(points de vie × 0,015)`, arrondi au pair. Le réglage personnalisé ajoute encore `(ushort)(20 + points de vie × 0,015)`, et 20 de plus (`tweakNaturalWallExtraCost`) quand le bâtiment n’est pas artificiel.
  - La roche naturelle (un `Mineable`, `useHitPoints` et `destroyable`) entre dans ce cas. Granit 900 points de vie : 87 ; marbre 450 : 73 ; grès 400 : 72.
  - Une case libre coûte la valeur `pathGridDirect` : le plus grand du coût du terrain, des objets et de la neige, avec +1 000 sur une case en feu et +150 par feu voisin.
  - Le bruit de Perlin ajoute 30.
- **Pièce dangereuse.** Une pièce dans le brouillard (`Room.Fogged`, lu sur la première case) contient ou touche un pion inactif (`mindState` non `Active`), une ruche ou un caisson cryogénique ancien. Ses cases et ses cases de bord valent 600 avant le bruit et les murs.
- **Briseur.** `ShouldBreachBuilding` est toujours vrai pour un `Mineable`. `CanSoloAttackTargetBuilding` exige un bâtiment du joueur, ce qui exclut la roche. Une arme à flamme n’attaque que l’inflammable, ce qui exclut aussi la roche.
- **Dégâts aux bâtiments infranchissables** : bombe ×4, percussion ×15, démolition ×10 × 0,75, balle ×1. La roche ne donne de minerai qu’aux dégâts de minage ; détruite autrement, elle suit `KillFinalize`.
- **Machine blessée.** L’arbre `Breaching` lit `ThinkNode_HarmedRecently` (`thresholdTicks` 600) avant `AIFightEnemies` (`targetAcquireRadius` 65), puis le combat à 12/15 et `AIBreaching`. `Pawn.PostApplyDamage` appelle `Notify_DamageTaken` pour tout pion encore vivant. `lastHarmTick` y est posé pour toute violence extérieure, même sans dégât reçu.
- **Scorie.** `GenLeaving.DoLeavingsFor` fait le cadavre, puis tire `detritusLeavings.RandomElement()` et `Rand.Chance(0,5)`. La case vient de `TryFindRandomCellNear(position, 1, Standable)`, en trois temps :
  - vingt tirages `RangeInclusive`, x puis z, la borne haute bornée à la taille de la carte ;
  - sinon les lignes et colonnes mélangées par `GenList.Shuffle` ;
  - sinon la case d’origine.

## Ce que fait le code

- `src/sim/raid-breach-635.ts` (nouveau) :
  - les cibles de roche : identifiant négatif `-(case + 1)`, `breachThingById635`, `rockBreach635` ;
  - `naturalRockPathCost635` ;
  - `breachDirectCosts635` (le coût direct des cases libres, capturé une fois par chemin) ;
  - `dangerousRoomCosts635` (topologie des pièces existante, rien quand aucune case n’est dans le brouillard) ;
  - la mémoire des blessures : `noteMechHarm635` et `mechHarmedRecently635` ;
  - `randomCellNear635`.
- `src/sim/raid-breach-614.ts` : la carte de percée connaît la roche (`rock`). `breachPath614` lit le coût de la roche, le coût direct et les pièces dangereuses. `findBuildingToBreach614` propose une case de roche. Le champ `harmed635` du Lord est ajouté.
- `src/sim/raid-breach-behavior-614.ts` :
  - cibles de roche pour tous les briseurs ;
  - le tir « seul » est réservé aux bâtiments du joueur ;
  - la mémoire des blessures est lue par `mechHarmedBreach635`, et `mechFightsFirst614` prend le rayon de 65.
- `src/sim/raid-trash-581.ts` : une tâche de percée peut viser la roche. La frappe de hache sur la roche a sa propre posture (`advanceRockStrike635`) : marche à la position de mêlée, coup de l’outil de démolition (dégâts tirés comme un coup de mêlée, ×10 × 0,75), puis récupération de l’outil.
- `src/sim/grenade-trash-582.ts` : grenades et tirs visent la clé `rock:<case>`.
- `src/sim/bomb-cells.ts` et `src/sim/bomb-system.ts` : la roche qui borde une explosion est frappée, avec les facteurs ×4 et ×15.
- `src/sim/core-projectile-system-297.ts` : une balle arrêtée par la roche l’abîme.
- `src/sim/mechanoid-health.ts` : toute violence extérieure non mortelle est notée sur le Lord de percée du raid de la machine.
- `src/sim/mechanoid-combat.ts` : la règle de la machine blessée est branchée.
- `src/sim/mechanoid-corpse.ts` : la case de la scorie est tirée comme dans Core.
- `src/sim/raid-breach-save-614.ts` et `src/sim/raid-trash-save-581.ts` : validations.

Coût : le coût direct et les pièces dangereuses ne sont calculés qu’au moment où un chemin de percée est tracé, au plus une fois par révision du plan, jamais à chaque tic. La recherche des pièces est sautée quand aucune case n’est dans le brouillard.

## Format de sauvegarde

Le schéma 635 **ajoute deux formes** :
- **Cible de roche.** L’identifiant négatif `-(case + 1)` dans :
  - `BreachLord614.targetId` ;
  - la cible d’un devoir (`duty.target.id`) ;
  - `RaidTrash581.targetId`, seulement pour une tâche de percée à la grenade, au tir ou à la hache. Une frappe de hache sur la roche garde alors sa posture et sa position.
- **Mémoire des blessures.** `BreachLord614.harmed635` : liste triée `{id, core}` des membres du raid, jamais dans le futur.

Ces deux formes sont strictement refusées sous 635. `asOldSchema` (`tests/scenarios/old-schema.ts`) les retire sous 635 : il remet à zéro une cible de roche du Lord, ôte la cible de roche d’un devoir et la tâche qui vise la roche.

Les autres changements sont des comportements et valent aussi pour les anciennes parties :
- le coût du terrain et des pièces ;
- les dégâts des explosions et des balles à la roche ;
- la case de la scorie.

## Tests

`tests/raid-breach-fin-635.test.ts` :
- **valeurs de Core** : coût de la roche (granit, grès, marbre, arrondi au pair), 600, 65, 600 tics, coût de l’eau peu profonde, identifiant de roche ;
- **chemin à travers la roche** : une arête de roche sur toute la carte est franchie une fois, et le calcul refait donne le même chemin. Un gué d’eau peu profonde est contourné par l’ouverture avec le coût du terrain, traversé sans lui ;
- **pièce piégée** : une pièce dans le brouillard avec une ruche est contournée ; sans brouillard, elle est traversée. Le coût de 600 est posé sur la pièce et sur son bord ;
- **briseurs tribaux sur une pièce de roche** : partie réelle. Le Lord vise la roche, la hache frappe et la roche perd des points de vie. Sauvegarde, rechargement et rejeu identique pendant la frappe. Tâche et cible refusées par un monde 634, et projection vers 634 chargée ;
- **raid extérieur** : grenades et balles visent la clé `rock:` et abîment la roche ;
- **termite** :
  - une blessure est notée sur le Lord et survit à la sauvegarde ;
  - un ennemi à 40 cases est combattu d’abord seulement si la machine est blessée, et pas un ennemi à 70 cases ;
  - la mémoire expire après 600 tics ;
  - le Lord est refusé sous 635 et la projection est chargée ;
  - sans blessure, la termite pilonne la roche, avec un rejeu identique ;
- **case de la scorie** : tirages de `TryFindRandomCellNear`, bord de carte, mélange et case d’origine.

Fichier existant adapté : `tests/raid-breach-614.test.ts`, où le chemin recalculé lit les mêmes coûts et la cible est typée.

## Écarts et restes

- **Scorie sur la case même du cadavre** : Core la pose sur le cadavre. Ici une case ne porte qu’une pile au sol, donc la scorie tirée sur une case occupée va à la case libre la plus proche. Le tirage de la case est celui de Core.
- **Coup de hache sur la roche** : il n’a pas d’animation de mêlée propre. C’est une posture de la tâche de percée, avec les mêmes dégâts et le même délai que l’outil.
- **Rien n’empêche encore un raid d’arriver devant une colonie entièrement enfermée dans la roche** : `raidColonyReach` ignore les bâtiments franchissables, pas la roche. Une colonie sans aucune issue, même murée, ne reçoit donc aucun raid à pied, alors que Core passe par `CanReachColony`, qui compte aussi les bâtiments du joueur. Cet écart d’arrivée dépasse ce lot.
- **Pions inactifs** : ici, seules les machines endormies (temple ancien, vaisseau) comptent. Les autres pions dormants de Core (personnes en sommeil cryogénique sans caisson, par exemple) n’ont pas d’équivalent qui dorme dans le brouillard.
- **`costOffLordWalkGrid`** ne fait rien dans Core 1.6 : il n’y a rien à reprendre.
- Restent de la note 622 : la « même pièce » exacte pour l’arrivée, et un tireur mécanoïde ordinaire qui reste en escorte au lieu de tirer sur un mur.
