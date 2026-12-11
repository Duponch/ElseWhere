# Schéma 577 — ce que lâche une personne à terre ou morte, comme RimWorld (11 décembre 2026)

Suite du [lot 576](naissances-equipees-576-20261211.md), qui signalait que l’inventaire d’une personne tuée restait dans son cadavre.

## Ce qui change

Dans Core, `Pawn.Kill` et `Pawn_HealthTracker.MakeDowned` appellent `Pawn.DropAndForbidEverything` : la personne lâche ce qu’elle porte, son équipement (interdit) et **tout son inventaire** près d’elle (`Pawn_InventoryTracker.DropAllNearPawn`, `ThingPlaceMode.Near`), chaque objet étant interdit s’il tombe hors de la zone domestique (`SetForbiddenIfOutsideHomeArea`). À terre, une personne couchée dans un lit garde son inventaire et son équipement (`keepInventoryAndEquipmentIfInBed`) ; une mort les fait toujours lâcher.

Elsewhere lâchait déjà l’arme (interdite) dans ces deux cas, mais l’inventaire restait sur la personne : les repas, médicaments et drogues de combat d’un pillard tombé, les rations d’un allié ou la nourriture d’un visiteur restaient inaccessibles sans dépouiller le corps, et disparaissaient avec un cadavre entièrement mangé. À partir du schéma 577 :

- une personne présente sur la carte qui tombe hors d’un lit, ou qui meurt, lâche chaque objet de son inventaire (et chaque meuble emballé qu’elle porte) sur la case libre la plus proche, dans l’ordre de Core (l’arme d’abord) ;
- en mourant, la case de la mort reste au corps (schéma 575) : les objets tombent autour ;
- chaque objet tombé hors de la zone domestique est interdit ; dans la zone, il reste autorisé ;
- un objet sans place libre reste dans l’inventaire, comme un `TryDrop` qui échoue ;
- une personne portée par une autre, ou hors carte (caravane en route), ne lâche rien (`SpawnedOrAnyParentSpawned`).

Conséquences tenues au même moment : la nourriture personnelle d’un visiteur ne compte plus ce qu’il a lâché ; la liste de déchargement d’une caravane qui arrive ne compte plus que ce que ses membres portent encore, et la caravane se termine comme son conducteur la terminerait quand il n’y a plus rien à décharger ; le stock dérivé de bois et de nourriture au sol est recalculé.

## Corrigé au passage : visiteur blessé qui s’en va

La campagne « Atterrissage » rejouée pour ce lot est devenue impossible à sauvegarder au jour 22 : un villageois de passage, frappé pendant sa visite, était parti avec la date de sa dernière blessure (`harmAt574`, la date de `Pawn_MindState.Notify_DamageTaken` que lisent les drogues de combat depuis le schéma 574), et l’archive des visiteurs partis ne connaissait pas ce champ. Défaut présent depuis le schéma 574 : toute partie dont un visiteur blessé quittait la carte devenait invalide. Comme Core garde l’état d’esprit d’un pion du monde, la date de blessure et celle de la dernière drogue de combat restent maintenant sur l’archive du visiteur, et aussi sur les membres d’une caravane et les personnes d’une carte abandonnée, où le même champ aurait eu le même effet ; seule la prise de drogue en cours s’arrête au départ (c’était déjà le cas). La campagne rejouée a ensuite trouvé un second défaut du même départ, présent depuis le schéma 575 (visiteurs armés) : un visiteur tombé, qui avait lâché son arme, puis emporté par les siens partait avec le lien vers cette arme (`droppedWeaponId`), refusé par l’archive. L’arme reste sur la carte (comme dans Core), le lien est retiré au départ.

## Reste signalé

- Le cadavre humain n’est pas encore interdit hors de la zone domestique (`corpse.SetForbiddenIfOutsideHomeArea` dans `Pawn.Kill`) : l’inhumation, le transport et la crémation ne lisent pas encore l’interdiction d’un cadavre, et Elsewhere n’a pas l’**extension automatique de la zone domestique** de Core (`AutoHomeAreaMaker` : chaque cadre de construction et chaque bâtiment du joueur ajoutent un carré de 4 cases autour d’eux, chaque case de zone de stockage ou de culture un carré de 9 × 9, réglage actif par défaut). Sans elle, une nouvelle partie n’a pas de zone domestique tant que le joueur ne la peint pas, et tout ce qui tombe y serait interdit. C’est le lot suivant.

## Compatibilité

Migration du schéma 576 par le seul numéro : rien n’est lâché rétroactivement ; une personne déjà à terre ou morte garde son inventaire, la règle vaut pour les chutes et les morts suivantes.

## Contrôles

- `tests/incapacitation-drop-577.test.ts` (6 cas) : personne à terre hors lit (objets autour d’elle, autorisés sur la case domestique, interdits ailleurs, sauvegarde valide et rechargement identique), personne à terre dans un lit (inventaire gardé), mort (corps sur la case de la mort, objets autour, tous interdits sans zone domestique), visiteur à terre ou tué par la chance de mort à terre de Core (nourriture personnelle vidée, sauvegarde valide), schéma 576 (inventaire gardé), visiteur blessé qui part au terme de sa visite (date de blessure gardée dans l’archive, sauvegarde valide et rechargée).
- Régression ciblée (pillards, alliés, visiteurs, caravanes, cadavres, dépouillement, soins, archives) : 894 cas, 883 réussis, 7 en attente, 4 échecs traités. Deux oracles alignés sur Core : le dépouillement d’un pillard mort ne déplace plus que ses vêtements (« 2 objets au sol »), ses repas étant tombés à sa mort ; la scène des soins aux visiteurs (`tests/scenarios/visitor-care-v360.ts`) garde les marchandises que le marchand blessé a lâchées en tombant, les compte à part, et une visite d’un schéma antérieur tombe aussi selon les règles de ce schéma. Seconde passe sur les visiteurs, caravanes, archives et cartes abandonnées : 194 cas, deux oracles de la même scène alignés.
- Campagne « Atterrissage » : elle s’arrêtait au jour 22 sur la sauvegarde invalide décrite plus haut (défaut des schémas 574 et 575, déjà présent avant ce lot). Elle passe maintenant ce cap et reste rouge plus loin, sur une issue de jeu : un mufalo pris de folie (incident de Core) met à terre les trois colons l’un après l’autre malgré la mobilisation du joueur scripté, et Noé meurt de ses saignements faute de médecin debout. Ce n’est pas une règle fausse ; la stratégie du joueur scripté face à un animal enragé reste à renforcer.
- Siège du vaisseau de Yes rejoué deux fois avec ce lot (outil privé, joueur scripté corrigé : priorité de construction mal nommée, armes des pillards ramassées après un raid) : sauvegardes valides à chaque contrôle, mais le premier raid (neuf gardes d’outlanders) est perdu par l’équipe de six colons armés d’arcs, de massues et de quelques fusils. La suite du siège demande une équipe mieux armée.
- Garde de performance (`node scripts/perf-guard.mjs`, machine au repos) : ×1 −1,6 %, ×6 +3,3 %, verdict « ok » aux deux vitesses (dans l’écart des mesures de référence).

## Publication

Publié le 11 décembre : commit `b9a06fefd`, déploiement Cloudflare `19b528f6` à la place de `0d261b74`, 80 contrôles d’octets identiques.
