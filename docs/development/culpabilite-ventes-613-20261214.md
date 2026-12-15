# Culpabilité, ventes et bannissements comme Core (schéma 613)

14 décembre 2026, agent des pensées. Référence : RimWorld 1.6.4871 (code décompilé, `Data/Core/Defs/ThoughtDefs`). Ce lot reprend les écarts laissés par [les pensées des évasions et des sauvetages](pensees-prison-sauvetage-20261213.md). Seule la culpabilité est livrée : les ventes, le bannissement depuis une caravane et la parenté des réfugiés restent absents (voir plus bas pourquoi).

## Ce qui change pour le joueur

- **Culpabilité.** Une personne devient coupable pendant un jour quand elle frappe, tire ou lance une grenade sur un colon, un colon arrêté ou un animal de la colonie qui n’est pas en crise agressive, sauf si elle était mobilisée ; quand elle tombe à terre pendant un assaut contre la colonie (jamais le garde d’une caravane marchande) ; et à chaque instant d’une révolte de prisonniers, donc encore un jour après la fin de la révolte. Une personne en rage, en frénésie meurtrière, en crise de destruction, en crise d’abattage ou en bagarre est coupable tant que dure la crise. Un nouveau coup remet le compte à un jour, sans l’allonger.
- **Fiche de la personne.** Le panneau d’inspection affiche « Coupable : encore 1 jour » (ou « pendant sa crise »), avec une bulle qui explique les effets.
- **Exécution justifiée** (−2 au lieu de −5, six jours) : exécuter un prisonnier coupable, euthanasier une personne coupable ou la tuer en prélevant ses organes donne « Exécution justifiée » (prisonnier ou invité) ou « Exécution justifiée d’un colon » à la place de l’exécution, de l’euthanasie ou du prélèvement mortel. Un pillard capturé à terre est donc coupable un jour : l’exécuter dans ce délai attriste moins.
- **Mort d’un prisonnier innocent** (−5, six jours, jusqu’à cinq, cumul aux trois quarts) : quand un prisonnier de la colonie qui n’est ni coupable ni en crise meurt autrement que par une exécution (blessure, maladie, faim, prélèvement d’organe), les colons de la carte s’en souviennent, sauf le responsable, un psychopathe et un assoiffé de sang. Si aucun colon n’est sur sa carte, tous les colons s’en souviennent.
- **Bannissement d’un coupable** : bannir une personne coupable ne donne ni « colon banni » ni « banni à une mort certaine » ; le chagrin de sa famille et de ses amis reste. Céder à des ravisseurs un colon coupable de la caravane ne donne pas « colon perdu ».
- **Arrestation** : un colon coupable accepte toujours d’être arrêté (le menu affiche « acceptation 100 % »).

## Règle de Core

- `Pawn_GuiltTracker` : `guiltyTicksLeft`, `DefaultGuiltyDuration` 60 000 tics (un jour) ; `IsGuilty` vrai tant qu’il reste du temps ou que la personne est dans un état mental agressif (`InAggroMentalState`, `allowGuilty` vrai pour tous les états de Core) ; `Notify_Guilty` remet le compte, n’ajoute pas.
- Appels de `Notify_Guilty` : `Pawn_HealthTracker.PreApplyDamage` (victime dont la faction d’origine est celle du joueur, pas en état agressif, dégât non bénéfique, `DamageInfo.InstigatorGuilty` : faux pour une balle ou un coup d’une personne mobilisée, vrai pour une explosion), `Pawn_HealthTracker.MakeDowned` avec un `LordJob.GuiltyOnDowned` (assaut, siège, préparation d’attaque, assaut après sommeil, enlèvement, vol ; pas `LordJob_DefendAttackedTraderCaravan`), `LordToil_PrisonerEscape.LordToilTick` (chaque membre de la révolte, à chaque tic).
- `ThoughtUtility.GiveThoughtsForPawnExecuted` : stade 0 (« justifiée ») de `KnowGuestExecuted` ou `KnowColonistExecuted` quand la victime est coupable, quel que soit le genre d’exécution. Valeurs XML : stades −2 (justifiée), −3 (euthanasie), −5 (exécution), −6 (prélèvement mortel), six jours, cumul 5 ; `KnowGuestExecuted` annulée par Psychopathe, Assoiffé de sang et Cannibale, `KnowColonistExecuted` par Psychopathe.
- `PawnDiedOrDownedThoughtsUtility.TryGiveThoughts` : à la mort d’un prisonnier de la colonie, hors dégât d’exécution, l’événement `InnocentPrisonerDied` si la victime n’est ni coupable ni en état agressif. `FindResponsibleColonist` : l’auteur du coup s’il est colon, sinon le colon libre debout le plus proche sur la carte, sinon le plus proche à terre. Le précepte classique `Execution_Classic` le change en `KnowPrisonerDiedInnocent` (−5, six jours, cumul 5, annulé par Psychopathe et Assoiffé de sang) pour les personnes de la faction du responsable présentes sur sa carte, sauf lui (`IdeoUtility.Notify_HistoryEvent`), ou pour tous les colons libres sans responsable.
- `AppendThoughts_ForHumanlike` s’arrête pour une victime coupable : pas de `ColonistBanished`, `ColonistBanishedToDie`, `PrisonerBanishedToDie`, `DeniedJoining` ni `ColonistLost` ; `AppendThoughts_Relations` (famille, amis) reste.
- `Pawn.GetAcceptArrestChance` vaut 1 pour un colon coupable (hors pensionnaire de quête).
- Interface : `MainTabWindow_Inspect` et `ITab_Pawn_Visitor` affichent la culpabilité et son temps restant (`Pawn_GuiltTracker.Tip`).

## Ce qui est fait

- `src/sim/guilt-613.ts` : l’état (`guilt613.until`, fin de la culpabilité en tics locaux), les déclencheurs (`noteHarmGuilt613` et `noteAnimalHarmGuilt613` appelés dans `bullet-damage.ts`, `bomb-medical.ts`, `living-melee.ts` et `wildlife-health.ts` avant boucliers et armure, `noteDownedGuilt613` dans `health.ts` au passage à terre, `noteEscapeGuilt613` dans `prison-break.ts` à chaque tic), l’expiration avec les autres souvenirs (`mood.ts`), la ligne d’inspection et la validation stricte de la sauvegarde.
- `src/sim/guilt-thoughts-613.ts` : le stade justifié (`execute-release-364.ts`, `common-surgery-458.ts`, `harvest-consequences-405.ts`) et la mort d’un prisonnier innocent (`bereavement.ts`).
- Trois souvenirs de mort de plus (`death-thoughts-rules.ts`) ; bannissement (`pawn-identity-378.ts`), cession en caravane (`caravan-person-lost-261.ts`) et arrestation (`arrest-rules.ts`, `arrest.ts`, `player-orders.ts`) lisent la culpabilité.
- Sauvegarde : `guilt613` est accepté à partir du schéma 613 sur les personnes de la carte, des groupes, des visiteurs, des départs, des chefs de faction et des cartes perdues, refusé avant ; les trois souvenirs de mort aussi. `asOldSchema` les retire sous 613.
- Page des règles : règle « Culpabilité » dans le domaine des personnes ; la note de fidélité des évasions est mise à jour.
- Tests : `tests/guilt-613.test.ts` (déclencheurs et durée, crises, mise à terre et révolte, trois exécutions justifiées, prisonnier innocent, bannissement et arrestation, frontière de sauvegarde) ; oracle historique de `tests/death-thoughts-save-v274.test.ts` étendu aux trois souvenirs.

## Ce qui reste différent

- **Ventes absentes.** Elsewhere ne vend ni prisonnier ni animal aux marchands (le commerce n’achète que des animaux, lot 407) : `KnowPrisonerSold`, `SoldMyLovedOne` et `SoldMyBondedAnimal` n’ont pas de déclencheur. Rien n’a été ajouté.
- **Bannissement depuis une caravane ou une capsule absent** (`PawnBanishUtility` en caravane : 80 % de mort si la personne serait laissée pour morte, `PrisonerBanishedToDie`, `BondedAnimalBanished`) : seul le bannissement d’un colon sur la carte existe (lot 378). Le travail touche les groupes du monde et leurs sauvegardes ; il demande un lot à lui.
- **Parenté des réfugiés absente** (`DownedRefugeeQuestUtility` : facteur 20 des relations avec les colons, `RescuedRelative`, `FailedToRescueRelative`) : Elsewhere ne génère pas encore de relations familiales en cours de partie, seulement au départ (lot 496). À faire avec cette génération.
- **Personne sauvage libérée** : Core la laisse sur la carte (`GenGuest.ShouldStayOnMapOnRelease`). Dans Elsewhere une personne sauvage ne peut pas être capturée (la capture ne vise que les hors-la-loi et les visiteurs), donc jamais libérée ; la branche du lot 610 n’est pas atteinte.
- **Exécuter un colon coupable** (`WorkGiver_ExecuteGuiltyColonist`, bouton de la fiche) absent : il demande une commande et un travail de geôlier propres ; la marque `awaitingExecution` n’est pas sauvegardée.
- **Capture d’un colon coupable à terre** (`GenAI.CanBeCaptured`, menu d’arrestation retiré) non reprise.
- Les pensées d’exécution gardent chacune leur limite de cumul : Core compte une limite par pensée (tous stades confondus) ; les anciennes sauvegardes pourraient dépasser une limite commune.
- La culpabilité d’une personne en cryptosommeil continue de s’écouler, alors que Core ne fait pas vivre les occupants d’un caisson.
- L’import d’une partie RimWorld ne reprend pas encore `guilt.guiltyTicksLeft`.

Publié le 15 décembre 2026 avec les lots 611 à 616 : commit `698738d7d`, déploiement Cloudflare `07f9b08d`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −2,9 %, ×6 +2,4 %, verdict « ok » aux deux vitesses avec deux paires.
