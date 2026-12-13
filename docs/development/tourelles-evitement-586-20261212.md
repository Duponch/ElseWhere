# Schéma 586 — les pillards ordinaires évitent les tourelles comme dans Core (12 décembre 2026)

Ce lot ferme l’écart signalé au lot 582 : les positions de tir des pillards ordinaires (hors raids « intelligents » du lot 477) ne lisaient pas la grille d’évitement des tourelles, alors que Core la lit pour toute faction humaine hostile.

## Ce que fait Core (1.6.4871, code décompilé)

- **La grille** (`Verse.AI.AvoidGrid`, une par carte) : pour chaque bâtiment du joueur qui est un `Building_TurretGun` à `ai_combatDangerous` (mini-tourelle, autocanon, tourelle à uranium, lance-roquettes ; ni le mortier ni la tourelle à mousse), chaque case marchable du motif radial entre la portée minimale et la portée + 4 qui voit la tourelle (`GenSight.LineOfSight`) reçoit +45 (`AvoidGridTuning.CostForTurretLOS`), plafonné à 255. Une case non vide, sans édifice, propage sa valeur aux édifices voisins (`ExpandAvoidGridIntoEdifices`). Elle est marquée à reconstruire quand un bâtiment dangereux, ou un bâtiment qui cache la vue, apparaît ou disparaît, et reconstruite au chargement de la carte.
- **Qui la lit** (`PawnUtility.TryGetAvoidGrid`) : un pawn présent sur la carte, d’une faction qui n’est pas celle du joueur, hostile au joueur, dont le `FactionDef` a `canUseAvoidGrid` (faux seulement pour les mécanoïdes et les insectes).
  - **Position de tir** (`CastPositionFinder`, `onlyIfLordAllows: false`) : toujours, intelligent ou non. Chaque case candidate voit sa préférence multipliée par `max(0,1 ; (37,5 − valeur) / 37,5)`.
  - **Chemin** (`PathFinder`, `onlyIfLordAllows: true`) : seulement si le type de pawn le demande (aucun dans Core) ou si l’étape du Lord a `useAvoidGrid`. Le coût de la case augmente de 8 × la valeur. Raid intelligent : toutes ses étapes. Raid ordinaire : la sortie (`LordToil_ExitMap`, abandon ou colonie assez endommagée), la fuite (`LordToil_PanicFlee`, pertes) et l’enlèvement (`LordJob_Kidnap`), jamais l’assaut ni le regroupement. La défense d’une caravane marchande attaquée sort sans elle.

## Ce qui change dans le jeu, à partir de 586

1. **Positions de tir.** Tout humain d’une faction hostile (pillards ordinaires, défenseurs et embusqués des sites) choisit sa position de tir avec l’algorithme de `CastPositionFinder` déjà porté au lot 477 pour les raids intelligents, grille d’évitement comprise. Face à une tourelle, un pillard se poste hors de sa vue quand une case convenable existe, au lieu de s’arrêter dans son champ de tir.
   - Avant toute recherche, il garde sa case s’il peut tirer de là à couvert ou à moins de 5 cases (`JobGiver_AIFightEnemy`), même dans la zone dangereuse. Les raids intelligents passent désormais aussi par ce contrôle, que leur port de 477 sautait.
   - Côté du tireur d’abord, autre côté seulement si aucune case ne dépasse 0,33 ; cases en feu et pièges connus exclus ; à égalité, la dernière case examinée.
   - Un arbre sur la case pèse 0,4 (`PassThroughOnly`), comme pour le lancer de grenade du lot 582.
2. **Chemin de sortie.** Un pillard ordinaire qui se retire, fuit ou emporte un captif paie 8 × la grille dans sa recherche de chemin : il contourne le champ des tourelles. Une faction redevenue non hostile sort sans elle, raid intelligent compris.

Les colons, alliés et visiteurs gardent leur recherche de position d’avant (ils ne lisent pas la grille dans Core).

## Coût

La grille reste celle du lot 477 : dérivée, jamais sauvegardée, construite à la première décision qui la demande et gardée tant que les bâtiments, les portes, le terrain et les tourelles ne changent pas. Sans tourelle du joueur, aucune construction. Le choix de position parcourt le même carré autour de la cible que la recherche ordinaire d’avant.

## Adaptations et restes

- La grille est reconstruite aussi quand une porte s’ouvre ou se ferme (lot 477) : Core ne le fait qu’à l’apparition ou la disparition d’un bâtiment, mais reconstruit au chargement ; Elsewhere garde ainsi la même grille avant et après une relecture.
- `JobGiver_AIDefendPoint` (défenseurs d’un site, `maxRangeFromTarget` 9999, cercle de défense, couverture au-delà de 7 cases) n’est pas distingué : les défenseurs prennent la requête d’`AIFightEnemies`, comme avant.
- Les colons, alliés et visiteurs gardent l’ancienne recherche de position, proche de `CastPositionFinder` mais sans feu, pièges ni ordre d’examen de Core.
- Non repris : une porte dont la grille vaut 255 (six tourelles superposées) qui ferme sa région au chemin (`Region.Allows`) ; la sortie d’un prisonnier libéré hostile (`LordJob_ExitMapBest`) ; le facteur ×0,4 de `rangeFromCasterToCellSquared`, inactif (lot 582).

## Sauvegarde

Schéma 586, migration par numéro, aucun champ persistant : la règle est gardée par `Number(w.schemaVersion) >= 586` (`cast-position-avoid-586.ts`). Avant 586, les positions et les chemins restent ceux d’avant.

## Contrôles

Passe allégée (consigne du 12 décembre) : typage et tests touchés, sans garde de performance, sur une machine chargée par un long rejeu.

Test ajouté, `turret-avoidance-586` (vrai raid ordinaire tiré d’une colonie Cassandra, mini-tourelle du joueur) :
- à 586, le pillard se poste hors de la vue de la tourelle ; la colonie relue fait le même choix ; une sauvegarde de 585 migre par son seul numéro ; à 585, la recherche ordinaire s’arrêtait dans la zone dangereuse ;
- à moins de 5 cases et capable de tirer, il garde sa case même dans la zone dangereuse ;
- faction non hostile, colon, mécanoïdes, insectes et pawn sans faction ne lisent pas la grille ;
- chemin : +360 (8 × 45) sur la case dangereuse pour un pillard qui se retire, rien pendant l’assaut, rien pour une faction redevenue non hostile, rien à 585.

Passe ciblée, deux processus : 22 fichiers (tactique, poursuite, tourelles, raids ordinaires, intelligents, regroupés, importés, pirates, embuscades, saccage et grenades, évasion, défense de campagne, siège), 112 tests verts sur 114. Les deux échecs sont des dépassements de minuteur :
- `raid-colony` (408 s pour 360 s) : vert seul, en 244 s ;
- `rws-human-assaults-480` (minuteur de 120 s) : 210 s seul ; la même version de `HEAD` sans ce lot, copiée à part, dépasse aussi (177 s). Ses pillards n’ont que des couteaux et la carte aucune tourelle : le lot n’y change rien.

Migrations : `schema-range` vert (34 tests) ; `migration-final-validation` : 8 cas verts, celui des Aulnes v394 dépassait son minuteur de 240 s (270 s seul), comme `aulnes-current` au lot 585 : la double migration complète s’allonge à chaque lot. Son minuteur passe à 600 s, assertions inchangées ; le cas est vert (environ 300 s seul).

Typage (`tsc --noEmit`) propre.

## Publication

Publié le 13 décembre avec les lots 586 à 589 et le correctif des départs refusés (commit `bf10d672c`, déploiement Cloudflare `613a2d04`) ; garde de performance dans [la note 589](caravanes-depart-betes-589-20261213.md#garde-de-performance).
