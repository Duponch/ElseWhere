# Restes des raids de percée et des mécanoïdes défenseurs (schéma 622)

Lot du 15 décembre, confié à l’agent des raids. Il reprend les restes des lots [612](mecanoides-defenseurs-612-20261214.md) et [614](raids-percee-614-20261214.md) : les armes à feu ordinaires tirent sur les murs, le briseur tribal à hache de percée et sa composition, le grenadier destructeur des civilisations extérieures, le rôle « tireur seul » et le tir sans fratricide. Ce qui reste est dans la dernière section.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce que le joueur voit changer

- **Tout tireur peut ouvrir un mur.** Un raid de percée sans grenadier (armes à feu ordinaires, fusil à verrou, lance-roquettes) ne passe plus à l’assaut ordinaire : chaque tireur vise le bâtiment à abattre depuis une position sûre, une rafale à la fois, et les balles abîment le mur comme les grenades. Un porteur d’arme qui ne blesse pas (brouillage, fumée) reste en escorte ; une arme à flamme n’attaque qu’une cible inflammable.
- **Le tireur « seul ».** Le lance-roquettes à trois charges et le lance-roquettes de l’apocalypse (zone dangereuse de 5 et 8 cases) tirent seuls : quand une nouvelle cible de la colonie est choisie, un coup sur cinq elle est confiée à ce tireur, et tous les autres cessent de tirer et de chercher une position tant qu’il n’a pas fini.
- **Pas de tir à travers un camarade** pour un briseur qui lance une grenade ou tire sur un mur.
- **Les tribus percent aussi.** Un raid tribal de plus de 700 points peut tirer la percée : le briseur tribal (55 points, hache de percée en acier, voile de guerre) ouvre le chemin à la hache, au corps à corps, et les autres membres l’escortent. Le groupe de combat « percée » des tribus (poids 5) existe, avec les neuf genres de Core.
- **Les civilisations extérieures aussi.** Leur groupe de combat compte maintenant les sept genres de Core (villageois, garde urbain, grenadier destructeur, mercenaire à lame, mercenaire à fusil, mercenaire d’élite, conseiller) ; un raid de percée extérieur est mené par des grenadiers destructeurs.
- **Les poids de choix suivent Core** pour les tribus et les civilisations extérieures : la part du genre le plus cher déjà tiré pèse sur les tirages suivants (`PawnWeightFactorByMostExpensivePawnCostFractionCurve`), comme chez les pirates depuis le lot 571. Une tribu ou une civilisation extérieure tire donc ses groupes différemment à graine égale.
- **Une escorte garde la cible de son ancien rôle de briseur** et continue de peindre sa position de tir dans la grille de danger, comme Core.

## Ce que fait Core (1.6.4871)

Classes lues : `BreachingUtility` (`FindVerbToUseForBreaching`, `UsableVerb`, `CanDamageTarget`, `IsSoloAttackVerb`, `EscortRadius`, `BreachRangedCastPositionFinder`), `LordToil_AssaultColonyBreaching` (`UpdateAllDuties`, `BalanceAndSetDuties`, `UpdateCurrentBreachTarget`), `JobGiver_AIBreaching` (tir avec `preventFriendlyFire`, cible lâchée si un autre tire seul), `PawnGroupMakerUtility.ChoosePawnGenOptionsByPoints`, `RaidStrategyWorker_WithRequiredPawnKinds`, `PawnKindDef` `Tribal_Breacher` et `Grenadier_Destructive`, `PawnGroupMaker` des tribus et des civilisations extérieures.

Valeurs reprises :

- **Choix du briseur.** Le verbe principal s’il est utilisable et destructeur, sinon tout autre verbe utilisable et destructeur, sinon le verbe principal utilisable, sinon rien. Un verbe est utilisable s’il blesse (brouillage et fumée ne comptent pas). Une arme à flamme n’attaque qu’une cible inflammable.
- **Tireur seul.** `ai_AvoidFriendlyFireRadius > 0` : lance-roquettes triple 5, lance-roquettes de l’apocalypse 8. Il est testé avant le rôle de destructeur, jamais pour un mécanoïde. `UpdateCurrentBreachTarget` : une chance sur cinq (`Rand.Chance(0.2)`) seulement s’il existe un tireur seul et si la cible est un bâtiment du joueur ; le tireur seul porte `soloAttacker`, les autres membres oublient leur cible et ne cherchent pas de position.
- **Équilibrage.** `BalanceAndSetDuties` : sans escorte, les tireurs seuls deviennent escortes ; sans briseur, un tireur seul garde un rôle de secours. Le rayon d’escorte se lit sur l’arme principale (`IsRangedWeapon`), non sur l’utilisabilité du verbe.
- **Position de tir.** Portée efficace du verbe, plafonnée par la portée du Lord seulement quand personne ne tire seul.
- **Briseur tribal.** Puissance de combat 55, qualité médiocre, santé de l’équipement 0,5 à 1,8, vêtements 200 à 300 avec le voile de guerre obligatoire, arme 150 à 150 de l’étiquette `NeolithicMeleeDestructive` (la seule hache de percée, 50 unités de métal, 5 000 de travail : seul l’acier tient dans 150), résistance initiale de prisonnier 12 à 19. Poids de la tribu : mixte 100, à distance 60, mêlée 60, percée 5 (briseur 5, pénitent 5, guerrier 5, archer 10, chasseur 10, archer lourd 10, berserker 5, chef à distance 3, chef de mêlée 1,5).
- **Civilisation extérieure.** Villageois 5, garde urbain 10, grenadier destructeur 1,5, mercenaire à lame 7, mercenaire à fusil 10, mercenaire d’élite 10, conseiller 10 ; courbe de coût maximal (0, 35) (70, 50) (700, 100) (1 300, 150) (100 000, 10 000) ; tribu : (0, 35) (70, 50) (800, 100) (1 300, 150) (100 000, 10 000).
- **Points d’un raid de percée.** 1,05 fois le plus petit des minimums de la faction et du briseur le moins cher (55 pour les tribus, 70 pour les pirates et les civilisations extérieures) ; coût maximal d’un membre au moins 1,2 fois ce briseur ; les premiers membres tirés sont les briseurs requis (`isGoodBreacher` : briseur tribal, grenadier destructeur, termite) ; poids de chaque option selon la part du genre le plus cher déjà vu ((0,2 ; 0,01), (0,3 ; 0,3), (0,5 ; 1)).

## Ce que fait le code

- `src/sim/grenade-trash-582.ts` : `shootVerb622` (verbe principal de toute arme à distance équipée, mêmes conditions que la grenade), `consumeLauncher622` (lance-roquettes à usage unique), `structureThrow582` et `emitStructureThrow582` émettent aussi les balles, roquettes et projectiles de brouillage, avec `preventFriendlyFire`.
- `src/sim/raid-trash-581.ts` : nouvel acte `shoot` (rafale `shots`, délai entre coups de `burstNextShotDelay340`, rafale perdue au refroidissement, arme à usage unique consommée) ; `advanceThrow582` sert aux deux actes.
- `src/sim/raid-breach-behavior-614.ts` : choix du verbe de percée d’un humain (grenade, hache de percée, arme à distance, mêlée), rôle « seul », tirage d’un coup sur cinq, cible oubliée par les autres, position de tir seulement pour qui a le droit de tirer, `canDamageTarget622`.
- `src/sim/raid-breach-614.ts` : devoir « seul » (`BreachDuty614.solo`), `BreachLord614.soloId`, répartition de Core (`balance`), une escorte garde sa cible.
- `src/sim/raid-factions-331.ts` : genre `tribal-breacher`, groupe `tribe-breach`, sept genres des civilisations extérieures, `spendRaidPoints331` (dépense pondérée par la part de coût, briseurs requis d’abord), `costFractionWeight` déplacée depuis `pirate-raids-571.ts`.
- `src/sim/raid-breach-strategy-614.ts` : poids, points et composition d’un raid de percée pour toute famille humaine (`chooseHumanBreachComposition622`).
- `src/sim/assist-tribal-weapons-491.ts`, `assist-gear-490.ts`, `assist-villager-apparel-53.ts`, `prisoner-resistance-334.ts` : équipement, vêtements et résistance du briseur tribal.
- `src/sim/mechanoid-raid-composition.ts` : le groupe « à distance » des raids mécanoïdes (piquier, lancier) se tire membre par membre comme `ChoosePawnGenOptionsByPoints`, sans tirage quand une seule option tient (le groupe « mêlée » de faucheurs, une seule option répétée tant qu’elle tient, donnait déjà le même résultat).
- `src/sim/raid-spawn.ts`, `raid-save.ts`, `raid-trash-save-581.ts`, `raid-breach-save-614.ts` : arrivée du raid, validations et sauvegarde.

## Format de sauvegarde

Le schéma 622 **ajoute des champs** :
- `BreachLord614.soloId` (le tireur seul en cours) ;
- `solo: true` sur un devoir de percée ;
- `target` sur un devoir d’escorte ou d’assaut (cible gardée d’un ancien briseur) ;
- l’acte `shoot` d’une tâche de saccage (`RaidTrash581`) et son champ `shots` ;
- le groupe `tribe-breach`, le genre `tribal-breacher` (`kind334`), les genres `grenadier-destructive`, `mercenary-slasher` et `mercenary-elite` dans un groupe extérieur, et un coût maximal relevé à 1,2 fois le briseur d’une composition de percée.

Tous sont strictement refusés sous 622 et retirés par `asOldSchema` (`tests/scenarios/old-schema.ts`). Un comportement seul (tirs sur les murs d’un groupe pirate déjà en route, poids des tirages) s’applique aussi aux anciennes parties.

## Tests

`tests/raid-breach-restes-622.test.ts` :
- valeurs de Core (groupes, poids, points minimaux 55 et 70, courbe de part de coût) ;
- compositions valides pour les tribus, les civilisations extérieures et les pirates à tous les budgets, briseurs en tête, refus sous 621 ;
- équipement du briseur tribal (hache de percée en acier, voile de guerre, tirage sans aléa) ;
- un raid tribal qui ouvre le mur à la hache puis entre, sauvegarde et rechargement au milieu de la percée, rejeu identique ;
- un raid extérieur mené par des grenadiers qui lancent sur le mur ;
- des tireurs à fusil qui abattent un mur depuis une position sûre, balles avec `preventFriendlyFire`, sauvegarde et rejeu identique ;
- brouillage et fumée en escorte, flamme et cible inflammable, lance-roquettes tireur seul, tirage d’un coup sur cinq, rafale de trois conservée à la sauvegarde ;
- escorte qui garde sa cible et sa position de tir peinte ;
- champs refusés sous 622 et retirés par la projection vers l’ancien schéma ;
- groupe « à distance » des mécanoïdes : compositions valides, piquiers et lanciers tirés, un piquier seul sans tirage.

Fichiers existants adaptés : `tests/raid-breach-614.test.ts` (le poids des tribus et des civilisations extérieures n’est plus nul), `tests/raid-factions-331.test.ts` (nouveau groupe et nouveaux genres refusés sous 622).

## Écarts et restes

- **Roche naturelle sur le chemin de percée** : encore refusée. Une case de roche naturelle n’a ni bâtiment ni identifiant de tir, et les explosions n’abîment pas la roche ; la percer à la grenade ou à la hache demande un modèle de dégâts de roche (minage par un raid) qui dépasse ce lot. Le chemin la contourne, comme avant.
- **Coût du terrain sur le chemin et `costOffLordWalkGrid`** : le second ne fait rien dans Core 1.6.4871 (`LordJob.GetWalkGrid` n’est jamais surchargée), il n’y a donc rien à reprendre. Le coût du terrain (sable, eau peu profonde, boue) reste absent du chemin de percée.
- **Pièces piégées et obscures** (coût 600 sur le chemin évité), **marques d’un ancien briseur** hors escorte et **« même pièce » exacte** pour l’arrivée : encore remplacés par une ligne dégagée.
- **Mécanoïde « récemment blessé »** pour choisir sa cible : absent (il faudrait un nouveau champ persistant par mécanoïde).
- **Scorie sur la case d’un cadavre de mille-pattes** : absente (une case porte une seule pile au sol). Un tireur mécanoïde ordinaire reste en escorte et ne tire pas sur un mur.
- **Tireur seul à terre** : traité comme perdu au lieu de reproduire l’attente que Core laisse parfois s’installer.
- Les compositions tribales et extérieures changent à graine égale à cause des nouveaux poids, groupe et genres : les parties en cours gardent les leurs.
