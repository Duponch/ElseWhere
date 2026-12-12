# Schéma 581 — les pillards saccagent la colonie, comme RimWorld (12 décembre 2026)

Jusqu’au schéma 580, un pillard d’Elsewhere n’attaquait que des colons ou, pour les atteindre, les murs et portes sur sa route. Dans Core, le devoir d’assaut (`AssaultColony`, `Duties_Misc.xml`) intercale entre ces deux gestes le saccage des bâtiments de la colonie : c’est ce qui menace le vaisseau pendant le siège de Yes (défaut D5 du lot 580). Ce lot le reprend, lu dans le code de RimWorld 1.6 (`TrashUtility`, `JobGiver_AITrashColonyClose`, `JobGiver_AITrashBuildingsDistant`, `JobGiver_AIGotoNearestHostile`, `JobDriver_Ignite`, `Pawn_NativeVerbs`, `Verb.IsStillUsableBy`).

## Ce que fait un pillard à l’assaut, à partir de 581

Dans l’ordre du devoir de Core, à chaque fois qu’il réfléchit :

1. drogue de combat (lot 574) ;
2. combat (`JobGiver_AIFightEnemies`) : une cible vue à **65 cases** au plus, gardée jusqu’à **72** (rayons du devoir d’assaut ; 56 et 65 restent ceux des autres devoirs) ;
3. **saccage proche** : 35 cases tirées au hasard dans le carré de 11 × 11 centré sur lui ; un bâtiment de la colonie qu’il voit, ou une culture semée qu’il voit et peut enflammer ;
4. **saccage lointain** : 75 bâtiments tirés au hasard parmi tous ceux de la colonie, sans vue ni distance ;
5. marche vers le colon le plus proche qu’il peut atteindre ;
6. saccage lointain qui accepte tous les bâtiments inertes (murs, portes, conduits…) ;
7. sape : brèche dans le premier mur ou la première porte qui le sépare des colons.

Un bâtiment est saccageable s’il appartient à la colonie, a des points de vie, n’est ni un piège, ni un enclos (clôture, poteau), ni un conduit caché. Un bâtiment **inerte** (mur, porte, clôture, colonne, sacs de sable, barricade, conduit, tombe) n’est retenu aux étapes 3 et 4 qu’avec la chance graine de Core (0,8 %, mélange de l’identifiant du bâtiment, du pillard et du créneau de trois heures), qui ne consomme aucun tirage. Il faut pouvoir le toucher et qu’il ne brûle pas.

Le geste, tiré comme `TrashUtility.TrashJob` : une culture est enflammée ; sinon, avec la hache de brèche (verbe `Demolish`, `ai_IsBuildingDestroyer`) dans 70 % des cas un coup de démolition (une frappe, puis il réfléchit de nouveau) ; sinon dans 35 % des cas il **met le feu** au bâtiment s’il est inflammable, ne brûle pas et n’est pas une porte (approche au contact, 3 s de visée multipliées par son facteur de visée, départ de feu 0,3, 1,3 s de récupération ; le travail échoue si la cible prend feu avant, `FailOnBurningImmobile`) ; sinon il le frappe au corps à corps jusqu’à sa destruction, un bâtiment inerte refusé à l’étape 3 ou 4.

Le travail expire au bout de 450 à 500 ticks de Core si des ennemis sont proches. Une blessure le fait aussi réfléchir, au plus une fois par 180 ticks. Ces deux contrôles valent aussi pendant la récupération d’un coup et pendant la marche : l’ordre de mêlée tombe, le coup en cours s’achève sans être suivi d’un autre, puis le pillard réfléchit. S’il retrouve le même travail, il le garde ; s’il manque de budget de recherche, la réflexion attend sans perdre le travail. Un repli du raid, une sortie, un enlèvement ou une crise mentale mettent fin au travail sur-le-champ, comme un changement d’étape du Lord dans Core. Un bâtiment désinstallé ou une capsule lancée met fin aux travaux qui le visaient, comme sa disparition (`DeSpawn`).

« Ennemis proches » est le test de Core (`PawnUtility.EnemiesAreNearby(pawn, 25)`) : un parcours en largeur des **régions** où le pillard peut entrer (ses propres verdicts de portes), au plus 25 régions hors portes, qui trouve une cible d’attaque hostile — personne, bête ou mécanoïde, même à terre, ou tourelle du joueur. Elsewhere avait déjà les régions de Core (blocs de 12 × 12, portes en portail) et leur parcours : le brouillon de ce lot reprenait l’adaptation du lot 570 (un hostile à 34 cases), qui faisait expirer le travail toutes les 8 secondes devant une colonie murée. Corrigé dans le lot : des colons enfermés dans une pièce où le pillard ne peut pas entrer ne sont jamais « proches », et il s’acharne sur sa cible comme dans RimWorld.

Le même test de Core remplace aussi, à partir de 581, l’approximation de 34 cases du réexamen de route du lot 570 (`JobGiver_AIGotoNearestHostile` expire de la même façon), testé après la cadence de l’expiration comme dans `Pawn_JobTracker`.

## Écart corrigé au passage : pas de culture dans un champ en feu

Les pillards de Core incendient les cultures semées qu’ils voient. Dans la campagne « Atterrissage » (graine 42), un pillard seul a mis le feu près des rizières au jour 22 ; les colons ont continué de semer dans les champs qui brûlaient, ont pris feu à répétition, deux sont tombés à terre et Ada est morte de ses blessures faute de soignant. Dans Core, `WorkGiver_Grower.PotentialWorkCellsGlobal` (base des semis et des récoltes) n’offre aucune case d’une zone de culture qui contient un feu (`Zone.ContainsStaticFire`, réexaminé à chaque appel) ni d’un bac en feu. Elsewhere n’avait pas cette règle : à partir de 581, aucun semis, récolte ou dégagement n’est planifié dans une zone de culture où brûle un feu au sol, ni dans un pot de fleurs en feu ; un ordre forcé du joueur n’est pas concerné, comme dans Core.

Cette correction en a révélé une autre dans les oracles de la campagne. Un colon en errance psychotique ou caché dans sa chambre (`Wander_Psychotic`, `Wander_OwnRoom`) mange normalement dans Core, par le `JobGiver_GetFood` de l’arbre `MentalStateNonCritical`. L’oracle de conservation des repas refusait ces deux états ; il les accepte désormais.

Deuxième effet : quand le feu d’un pillard brûle tout le stock de repas cuisinés, les colons mangent les rations de survie de réserve avant les récoltes crues, comme dans RimWorld. La préférence d’un repas de survie (`MealSimple`) dépasse celle du riz ou des pommes de terre crus (`RawBad`). L’oracle « plus aucune ration ordinaire après le jour 17 » admet donc une ration mangée tard, à une condition : aucun repas cuisiné ne doit rester au sol à ce moment-là. Une ration mangée à côté de repas cuisinés échoue toujours.

## Exemple observé

Nouvelle partie « Atterrissage » de 64 × 64, colons enfermés dans une pièce d’acier sans porte, un pillard sans arme qui entre par le bord opposé :

- avec des capteurs de vaisseau dehors, il choisit les capteurs dès son entrée (saccage lointain), marche jusqu’à eux et les détruit au corps à corps au tick 188, sans lâcher sa cible ;
- avec une table en bois, il y met le feu, puis un mur de la pièce (l’acier a une inflammabilité de 0,4 dans Core), puis, ne pouvant atteindre personne, frappe un mur de la pièce (saccage lointain des bâtiments inertes, avant la sape) ; la table brûle.

## Sauvegarde

`RaiderState.trash581` (cible, culture, étape, geste, début, intervalle, dernière vérification après blessure, posture du feu, réflexion due). Une réflexion due exclut l’ordre de mêlée du travail. L’ordre de mêlée sur structure accepte `auto:'trash581'` à partir de 581. Validation stricte des formes ; la cible peut avoir disparu depuis la dernière décision. Migration 580 → 581 par le seul numéro.

## Adaptations déclarées

- Tirages sur le flux du monde (`w.rng`) dans l’ordre de Core.
- Le délai de 180 ticks entre deux réflexions après blessure est tenu par travail ; dans Core il est tenu par personne (`lastDamageCheckTick`), y compris pour les travaux qui ne sont pas un saccage, que le pillard d’Elsewhere n’a pas.
- Après un départ de feu réussi, le pillard attend la fin de sa récupération avant de réfléchir. Dans Core, la cible qui brûle fait échouer le travail dès le tick suivant, mais la récupération l’empêche aussi d’agir : même geste visible, tirages un peu plus tôt dans Core. C’est le modèle de la folie pyromane du lot 368.
- Les verbes destructeurs **à distance** (grenades à fragmentation, lance-roquettes, désignateur de bombardement) ne peuvent pas viser un bâtiment dans Elsewhere : le tirage de 70 % est consommé, le pillard passe au feu ou à la mêlée. **Signalé à Saf.**
- Les cadres de construction ne figurent pas dans la liste (ils ne sont pas des structures dans Elsewhere).
- Les mécanoïdes ne saccagent pas encore (même devoir dans Core, contrôleur distinct ici) : **lot suivant**.

## Contrôles

- Typage complet sans erreur.
- `raid-trash-581.test.ts` (11 cas) : bâtiments saccageables, chance graine des bâtiments inertes, tirages du geste dans l’ordre de Core (feu, démolition à la hache, mêlée, culture), saccage lointain avant la marche, rien au schéma 580, capteurs du vaisseau détruits, expiration par les régions (colons murés, mur ouvert, plus de 25 régions, tourelle du joueur), sauvegarde et reprise exactes en cours de travail, refus de `trash581` et de `auto:'trash581'` au schéma 580, repli du raid, blessure en pleine mêlée (réflexion due, sauvegarde et reprise exactes) et désinstallation de la cible. `grower-fire-581.test.ts` : un feu hors de la zone ne compte pas ; un feu sur une case ferme toute la zone ; aucune réservation tant qu’elle brûle ; rien ne change au schéma 580. Verts.
- Régression des domaines touchés, en trois passes regroupées : raids, combat et mêlée (62 fichiers), raids et tactiques (38 fichiers, 278 cas), culture, feu et planificateur (52 fichiers, 341 cas, 1 sauté). Un seul rouge, dans `raids.test.ts` : l’oracle disait qu’un pillard à 63 cases n’acquiert pas de cible, alors que le rayon d’assaut de Core est de 65 cases. Oracle corrigé.
- Après les corrections de la relecture, une quatrième passe : raids, mêlée, crises mentales, meubles, capsules, enlèvements, cartes temporaires, sièges et tactiques (50 fichiers, 290 cas), verts.
- Schéma et migrations (`schema-range`, `migration-final-validation`, `migration-v101`, `rws-world-quests-import`, `interactions-rimworld-20261122`, `ship-end-game-565`) : 78 cas verts.
- Sauvegardes réelles, chacune lancée seule : assauts humains (`rws-human-assaults-480`) vert, raid aquatique des mécanoïdes (`mechanoid-water-raid-481`, 5 cas) vert.
- Campagnes (« Atterrissage », prison, défense, joueurs ordinaires des graines 42, 93 et 2048), relancées depuis le début après toutes les corrections : 12 cas verts, 1 sauté (1 857 s).
  - Avant les corrections, « Atterrissage » (24 jours, graine 42) avait échoué deux fois : Ada était morte en semant dans un champ en feu, puis l’oracle des rations avait cédé.
  - Après les corrections de la relecture, deux échecs de plus ont été diagnostiqués. Dans « Atterrissage », un pillard en marche gardait un chemin sans destination quand sa réflexion était reportée : défaut du lot, corrigé, la marche s’arrête après son pas en cours. Dans la campagne de la prison, un pillard a incendié un lit, ce qui est conforme à RimWorld. Le joueur scripté, qui repère son camp d’après le premier lit de la rangée, décalait alors tout son plan d’une case. Désormais, quand un lit manque à la rangée, il s’oriente sur le mur ouest de la chambre. C’est vérifié sur le point de reprise de cet échec, qui donne de nouveau le bon repère. Dans la campagne rejouée après la correction du pillard en marche, aucun lit n’a brûlé : la reconstruction du lit n’y est donc pas observée.
- Non rejoués dans ce lot : la régression complète et la campagne « Énergie » (ancien échec nommé au lot 580 : le joueur scripté ne se défend pas).
- Relecture indépendante du lot (format de sauvegarde et code partagé), avant le commit. Elle a trouvé trois défauts réels, corrigés et couverts par trois tests qui échouent sans la correction :
  - un repli du raid laissait le travail de saccage au pillard qui s’en va : la sauvegarde était refusée ;
  - un saccage au corps à corps n’expirait jamais et ne réagissait pas aux blessures une fois le pillard au contact, car un nouveau coup partait dès la fin du précédent ;
  - la désinstallation d’un bâtiment visé laissait un ordre de mêlée pendu, ce qui refusait aussi la sauvegarde.

  Les petits écarts relevés sont corrigés dans le même lot : la crise mentale, la cible qui prend feu pendant la visée, la forme stricte de l’ordre `trash581`, la capsule lancée, la réflexion perdue faute de budget, la grille de régions lue seulement quand l’intervalle tombe et l’oracle des rations qui ne compte plus les repas interdits.

## Performance

La garde du lot (`node scripts/perf-guard.mjs`) a été passée deux fois : Yes sous le vrai Worker, référence fixe, paires alternées. Rythme tenu à 100 % aux deux vitesses, sous le seuil de 7 % les deux fois.

| Passage | ×1 (ms par macro-tick) | ×6 (ms par macro-tick) |
|---|---|---|
| Avant la relecture | +3,0 % (40,37 et 40,88 → 41,92 et 41,79) | +1,7 % (23,74 et 23,73 → 24,22 et 24,08) |
| Après la relecture | −1,8 % (41,31 et 41,18 → 41,67 et 39,33) | +2,5 % (23,33 et 23,29 → 23,90 et 23,87) |

Yes n’a ni pillard ni feu : les nouvelles règles n’y coûtent que leurs gardes. L’écart d’un passage à l’autre est celui des mesures elles-mêmes. Le coût propre du saccage est borné :

- une réflexion n’a lieu qu’à la cadence existante des décisions de raid (20 ticks au plus souvent par pillard) et lit au plus 35 cases proches et 75 bâtiments tirés au hasard ;
- le parcours des régions de l’expiration ne se fait qu’au tick de l’intervalle (450 à 500 ticks de Core), avec la grille de régions déjà partagée ;
- le contrôle des champs en feu est mis en cache par tick et par état des feux, et sort tout de suite quand rien ne brûle.

## Publication

Publié le 12 décembre : commit `74227eec2`, déploiement Cloudflare `6f91c9a8` à la place de `73845b24` (copie propre par `git archive`, typage et build Pages verts), 80 contrôles d’octets identiques.
