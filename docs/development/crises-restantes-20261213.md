# Schéma 608 — dernières crises de Core : obsession des cadavres, abandon de la colonie et retour à l’état sauvage (13 décembre 2026)

Trois crises du tirage de Core manquaient encore après les lots 599 à 602 : la crise majeure d’obsession des cadavres (`CorpseObsession`) et les deux crises extrêmes d’abandon (`GiveUpExit`) et de retour à l’état sauvage (`RunWild`). Avec elles, toutes les crises dues à l’humeur de `MentalBreaks_Mood.xml` (Core, sans extension) existent dans Elsewhere.

## Ce qui change pour le joueur

- Un colon en crise majeure peut déterrer un mort : il va à la tombe ou au sarcophage le plus proche, l’ouvre, emporte le corps et l’expose au milieu de la colonie, le plus souvent sur une table, sinon juste à l’extérieur ; le corps est laissé interdit. Il erre ensuite dans la colonie jusqu’à la fin de la crise. Il faut ré-enterrer le corps.
- Dans une colonie d’au moins huit colons, un colon en crise extrême peut abandonner la colonie : il marche jusqu’au bord de la carte et s’en va pour toujours avec ses affaires, sauf s’il change d’avis en route ou si on l’arrête avant.
- Un colon en crise extrême peut retourner à l’état sauvage quand la saison n’est ni trop chaude ni trop froide : il quitte la faction sur-le-champ et vit comme une personne sauvage. On peut l’apprivoiser à nouveau ou l’arrêter.
- Les trois crises ont leur lettre (menace mineure), leurs lignes dans l’inspection, les alertes et le menu des crises du mode développeur.

## Règle de Core (1.6.4871)

Classes et données lues : `MentalBreaks_Mood.xml`, `MentalStates_Mood.xml`, `MentalBreakDef`, `MentalBreakWorker`, `MentalBreakWorker_RunWild`, `MentalStateWorker`, `MentalStateWorker_CorpseObsession`, `MentalState_CorpseObsession`, `CorpseObsessionMentalStateUtility`, `JobGiver_HaulCorpseToPublicPlace`, `JobDriver_HaulCorpseToPublicPlace` (`FindCellToDropCorpseToil`), `Building_Casket.OpenTicks`, `RCellFinder.TryFindRandomSpotJustOutsideColony`, `CellFinder.TryRandomClosewalkCellNear`, `MentalState_GiveUpExit`, `JobGiver_ExitMapRandom`, `RCellFinder.TryFindRandomExitSpot`, `Pawn.ExitMap`, `WorldPawns.Notify_PassedToWorld`, `MapTemperature.SeasonAcceptableFor`, `Pawn.ChangeKind`, `Pawn.SetFaction`, `MentalBreaker.CurrentPossibleMoodBreaks`, `SubTrees_Misc.xml`.

- **Obsession des cadavres** (majeure, fréquence 0,4 ; colons seulement, ni prisonniers ni esclaves ; manipulation requise ; 50 000 à 70 000 ticks, guérison moyenne 0,166 jour, le sommeil y met fin, catharsis). Elle ne peut commencer que s’il existe un corps humain à déterrer : la tombe ou le sarcophage le plus proche, accessible et réservable, qui contient un cadavre humain. Sa tâche, première de son arbre, va à la tombe, attend 300 ticks avec la barre de progression, l’ouvre (le corps tombe à côté), prend le corps, puis choisit où le déposer : avec une chance de 0,8 une case libre d’une table de la colonie, sinon une place juste à l’extérieur de la colonie et une case libre à 5 cases d’elle, sinon une case libre à 10 cases du colon. Le corps y est posé et interdit. Ensuite viennent la faim extrême (5 %), la fatigue extrême (15 %), puis l’errance dans la colonie. Tous les 500 ticks avant d’avoir déposé le corps, un corps devenu invalide est remplacé par le plus proche ; s’il n’en reste aucun, la crise prend fin.
- **Abandon** (extrême, fréquence 1 × la courbe (7 colons, 0), (12, 1) ; pas pour les pensionnaires de quête, les prisonniers ni les esclaves ; en surface ; au moins 10 000 ticks, guérison moyenne 0,3 jour, pas de durée maximale, le sommeil n’y met pas fin, catharsis). L’arbre de la crise marche jusqu’à un point de sortie tiré au hasard sur le bord de la carte (40 essais : une case au hasard projetée sur l’un des quatre bords, debout, sûre, permise et atteignable), sinon erre n’importe où. Il n’a ni repas ni sommeil. Au bord, `Pawn.ExitMap` vide son esprit, sans catharsis, et le passe au monde, qui lui donne une autre faction. Lettre « a abandonné » ; à la guérison : « change d’avis et revient à la colonie ». Les évadés l’ignorent.
- **Retour à l’état sauvage** (extrême, fréquence 0,5 × la courbe de la colère meurtrière (2, 0,1), (7, 1) ; sans état mental). Conditions : colon contrôlé par le joueur, présent sur la carte, ni à terre, ni en crise, ni pensionnaire de quête ; pas de retombées toxiques ; une température de saison à moins de 7 °C de la plage de confort humaine (16 à 26 °C), donc strictement entre 9 et 33 °C. Elle envoie la lettre avec sa cause, change le colon en personne sauvage, le sort de sa faction (ce qui vide son esprit, prévient les ordres de fabrication et retire ses opérations) et lui donne toujours la catharsis.
- `CurrentPossibleMoodBreaks` garde la plus haute intensité qui a une crise possible, même de poids nul ; `TryRandomElementByWeight` ne rend rien quand le total est nul.

## Dans Elsewhere

- Les trois crises prennent leur place de Core dans le tirage : l’obsession après la rage sadique, le retour à l’état sauvage puis l’abandon après la colère meurtrière. Une colonie de sept colons ou moins ne tire jamais l’abandon. Comme dans Core, une intensité dont toutes les crises possibles pèsent zéro ne donne aucune crise. Avant ce lot, aucune crise d’Elsewhere ne pesait zéro ; le tirage retombait sur la dernière option.
- **Obsession.** La tâche de Core est rejouée par phases gardées dans la crise : marche jusqu’à la tombe, ouverture de 300 ticks de Core, corps éjecté à côté de la tombe avec son identité, puis prise en main, transport et dépôt. Message « X déterre le corps de Y » puis « X expose le corps de Y à la vue de tous ». Le choix de la table, la place juste à l’extérieur de la colonie (quatre passes de Core : bâtiments de détente, tous les bâtiments, colons et prisonniers, puis toute la carte, avec les mêmes rayons, essais et seuils de visibilité) et la case proche suivent Core sur le flux mental. Une interruption (crise finie, mise à terre, effondrement) lâche le corps comme toute charge.
- **Abandon.** Le point de sortie est tiré comme Core sur le flux mental (40 essais, 3 tirages chacun). Le colon y marche au pas ; arrivé et immobile, il quitte la faction par le même chemin que l’exil (lot 378) et sort de la carte à la fin du même tick, avec ses affaires. Sans point de sortie, il erre. Une fatigue de collapsus passe d’abord ; aucun repas ni repos sinon.
- **Retour à l’état sauvage.** Le colon quitte sa faction par le même chemin que l’exil, puis prend tout l’état d’une personne sauvage du lot 470 : sans lit, première politique alimentaire, priorités à zéro, sans affiliation de faction dans le monde. Les ordres de fabrication qu’il tenait sont libérés. S’il était mobilisé, il est démobilisé, et ses animaux dressés à suivre leur maître mobilisé cessent de le suivre. Il reçoit la catharsis. La lettre « Retour à l’état sauvage : X » porte la cause de la crise. L’apprivoisement (lot 470) ou l’arrestation le ramènent.
- **Exil.** Le départ d’un colon de la faction libère aussi la tombe qui lui était assignée de son vivant. Sans cela, l’exil (et désormais l’abandon et le retour à l’état sauvage) rendait la sauvegarde invalide. Cette correction vaut pour toutes les parties.

## Sauvegarde

- Deux nouvelles sortes de crise, refusées sous le schéma 608 :
  - `corpse-obsession` : identifiant du corps, corps déjà déposé, phase de la tâche, tombe, fin de l’ouverture, case de dépôt, avec leurs cohérences ;
  - `give-up-exit` : marche vers le point de sortie, avec sa cible.
- Le corps porté par un colon obsédé est accepté sans tâche de transport.
- Le retour à l’état sauvage n’ajoute aucun champ : c’est l’état de personne sauvage du lot 470.
- Une partie plus ancienne migre par le seul numéro, sans crise rétroactive.

## Ce qui reste différent

- Elsewhere n’a pas de régions. Pour la place juste à l’extérieur de la colonie, un espace de pièce tient lieu de district, ses toits décident s’il est dehors, et la ligne de vue est celle de la grille de tir ; la recherche des bâtiments visibles ignore la limite de douze régions de Core.
- La tombe la plus proche est choisie à vol d’oiseau parmi les tombes atteignables. Core cherche d’abord par régions puis à vol d’oiseau.
- Le point de sortie de l’abandon ne vérifie ni le danger ni les zones permises (`IsGoodDestinationFor`). Une personne qui sort rejoint le monde sans la préférence de Core pour une faction médiévale ou plus avancée. Le récit `MentalStateGaveUp` et le blocage des pensées ordinaires (`blockNormalThoughts`) sont absents.
- Un membre d’une caravane en formation, d’une expédition d’éclaireurs ou d’une mission commerciale ne tire ni l’abandon ni le retour à l’état sauvage ; Core ne les exclut pas.
- Le retour à l’état sauvage n’a pas lieu si la charge du colon ne peut pas être lâchée.
- Restes connus d’autres lots, non touchés ici : l’errance de la crise de 602 avance à l’allure de la tâche ; l’exil prévient les ordres de fabrication seulement à la sortie.

## Vérification

- `tests/remaining-breaks-608.test.ts` (8 tests) :
  - catalogue et courbes de population ;
  - obsession jouée de bout en bout (tombe, ouverture, corps porté, dépôt interdit, messages, sauvegarde exacte à chaque phase, ancien schéma refusé puis ramené par `asOldSchema`) ;
  - préférence pour la table ;
  - place juste à l’extérieur d’une salle fermée ;
  - tombe inaccessible : pas de crise, ou fin au contrôle suivant avec la catharsis ;
  - abandon joué jusqu’à la sortie de la carte ;
  - changement d’avis en route ;
  - retour à l’état sauvage (conditions, état sauvage, lettre, catharsis, sauvegarde).
- Tests existants rejoués un par un : `mental-crises-presentation-v211` (adapté aux nouvelles sortes), `drug-binges-catatonia` (le tirage extrême compte désormais le retour à l’état sauvage), `malicious-breaks`, `pawn-identity-378`, `mental-break`, `mental-crises-entry-v211`, `mental-crises-drivers-v211`, `mental-crises-threats-v211`, `tantrum-variants`, `grudges`.
- À lancer par la session principale : `npm run test:smoke`, puis les suites des crises (`mental-*`, `burial`, `death-thoughts-burial-v274`, `wild-man-*`, `native-pawn-identity-378`) et la validation des migrations.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
