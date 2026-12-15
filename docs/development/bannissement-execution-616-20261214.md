# Bannir depuis une caravane et exécuter un colon coupable comme Core (schéma 616)

14 décembre 2026, agent des pensées. Référence : RimWorld 1.6.4871 (code décompilé, `Data/Core/Defs/ThoughtDefs`, `WorkGiverDefs`). Ce lot reprend trois écarts laissés par [la culpabilité](culpabilite-ventes-613-20261214.md) : l’exécution d’un colon coupable, la capture d’un colon coupable à terre et le bannissement depuis une caravane.

## Ce qui change pour le joueur

- **Exécuter un colon coupable.** La fiche Bio d’un colon coupable (qui a frappé un colon, attaqué la colonie, s’est révolté ou est en crise agressive) a un bouton « Exécuter ». Un geôlier (travail « Geôlier », comme l’exécution d’un prisonnier) va le trouver où qu’il soit dans sa zone autorisée et l’égorge. Les témoins gardent « exécution justifiée d’un colon » (−2, six jours), sauf un psychopathe ; le geôlier non plus. « Ne plus exécuter » retire la désignation, et elle s’efface d’elle-même quand la culpabilité expire. La fiche montre « Coupable : … · exécution ordonnée ». Un geôlier pacifiste ne le fait pas ; un colon en crise agressive (donc coupable) n’est pas une cible tant que dure la crise.
- **Capturer un colon coupable à terre.** Un colon coupable à terre peut être capturé par n’importe quel colon, mobilisé ou non : l’option « Arrêter » devient « Capturer … », sans chance de résistance. Il devient prisonnier.
- **Bannir depuis une caravane.** Dans la fenêtre d’une caravane sur la carte du monde, chaque colon, prisonnier de la colonie et animal apprivoisé a un bouton « Bannir » (refusé pour le dernier colon). Une confirmation dit si le membre est abandonné à une mort probable et ce que les colons en penseront.
  - Abandon à la mort : à terre, saignement de plus de 0,4 par jour, maladie ou blessure mortelle, ou température moyenne de cette période de l’année sur la case de la caravane hors de sa plage de confort élargie de 10 °C (vêtements portés comptés pour une personne, plage de l’espèce pour un animal).
  - Pensées : colon banni (−3) ou banni vers la mort (−6, sa famille et ses amis le pleurent) ; prisonnier banni vers la mort (−4, six jours, jusqu’à cinq, cumul aux trois quarts) pour tous les colons ; « compagnon lié banni » (−6, six jours) pour le maître lié d’un animal, ou la mort de son compagnon si l’animal est abandonné à la mort. Rien de cela pour une personne coupable ni pour un psychopathe.
  - Son inventaire reste à la caravane ; ses vêtements et son équipement partent avec lui.
  - Abandonné à la mort, il meurt quatre fois sur cinq (sans cause enregistrée ; les colons apprennent la mort d’un colon, et celle d’un prisonnier innocent), sinon ses blessures non permanentes guérissent et il devient immunisé contre ses maladies.
  - Le colon banni rejoint une faction humaine tirée au hasard (pondérée comme Core), le prisonnier retrouve la sienne ; l’un comme l’autre restent des personnes du monde. L’animal devient un animal du monde.

## Règle de Core

- `Pawn_GuiltTracker.awaitingExecution`, sauvegardé ; `Pawn_GuiltTracker.GuiltTrackerTick` l’efface quand la personne n’est plus coupable. Bouton de `Pawn.GetGizmos` (`Command_Toggle`, « Exécuter ») pour un colon coupable du joueur.
- `WorkGiver_ExecuteGuiltyColonist` (travail Geôlier, `priorityInType` 110 comme l’exécution d’un prisonnier) : colon du joueur, coupable, marqué, pas en état agressif, joignable, non réservé ; le geôlier doit pouvoir faire de la violence. `JobDriver_ExecuteGuiltyColonist` : aller au contact, puis `ExecutionUtility.DoExecutionByCut` et `ThoughtUtility.GiveThoughtsForPawnExecuted` (stade 0 « justifiée » de `KnowColonistExecuted`, −2, six jours, cumul 5, annulé par Psychopathe).
- `GenAI.CanBeCaptured` : un colon du joueur à terre et coupable peut être capturé ; `FloatMenuOptionProvider_Arrest` cède alors la place à la capture, mobilisé ou non.
- `CaravanAbandonOrBanishUtility.TryAbandonOrBanishViaInterface` : colon (`Caravan.IsOwner`), prisonnier de la colonie ou animal ; refus du dernier colon (`MessageCantBanishLastColonist`) ; confirmation `PawnBanishUtility.GetBanishPawnDialogText`.
- `PawnBanishUtility.Banish(pawn, tile)` : `WouldBeLeftToDie` (à terre, `BleedRateTotal` > 0,4, `GenTemperature.AverageTemperatureAtTileForTwelfth` pour le douzième local hors de `SafeTemperatureRange`, stade mortel) ; `PawnDiedOrDownedThoughtsUtility.TryGiveThoughts` avec `Banished` ou `BanishedToDie` ; `CaravanInventoryUtility.MoveAllInventoryToSomeoneElse` ; `Caravan.RemovePawn` ; s’il serait laissé pour mort, `Rand.Value < 0,8` (`DeathChanceForCaravanPawnBanishedToDie`) le tue (`Kill(null)`), sinon `HealIfPossible` ; `SetGuestStatus(null)` ; une personne de la faction du joueur hors carte rejoint `TryGetRandomNonColonyHumanlikeFaction` (pondération 0,1 des factions sous l’époque médiévale quand la colonie est médiévale ou plus).
- `AppendThoughts_ForHumanlike` : `ColonistBanished` ou `ColonistBanishedToDie` pour un colon, `PrisonerBanishedToDie` (−4, six jours, cumul 5, Psychopathe) pour un prisonnier banni vers la mort, rien pour une victime coupable ; `AppendThoughts_Relations` garde le chagrin des proches. Animal : `BondedAnimalBanished` (−6, six jours, cumul 5, Psychopathe) pour le maître lié, ou `BondedAnimalDied` par la relation de lien s’il est banni vers la mort.

## Ce qui est fait

- `src/sim/guilty-execution-616.ts` : commande `pawn-execute-guilty616`, marque `guilt613.awaitingExecution616` (effacée avec la culpabilité), cible du geôlier (`guiltyExecutionProposal616`, la plus proche ; à distance égale l’exécution d’un prisonnier passe d’abord), capture d’un colon coupable à terre (`downedGuiltyCapture616`), validation de la tâche en cours.
- `src/sim/execute-release-364.ts` : le travail d’exécution choisit aussi un colon coupable marqué, et l’exécution d’un colon donne « exécution justifiée d’un colon » (Psychopathe seul l’annule). `src/sim/prisoner-save.ts` accepte la tâche d’exécution d’un colon coupable.
- `src/sim/arrest.ts`, `src/sim/player-orders.ts` : capture d’un colon coupable à terre sans mobilisation, libellé « Capturer ».
- `src/sim/caravan-banish-616.ts` : commande `caravan-banish616`, aperçu pour l’interface, température du douzième de la case (`banishTileTemperature616`), abandon à la mort, pensées, inventaire rendu aux autres (`draftSplitInventory`), tirage de la mort sur le flux de santé, guérison, faction tirée au hasard, ligne de personne du monde (`caravan-exit`), ordre natif des personnes du monde.
- `src/sim/banish-risk-378.ts` : la partie clinique de `WouldBeLeftToDie` est partagée (`clinicallyLeftToDie378`). `src/sim/pawn-identity-378.ts` : `giveBanishThoughts378` est partagé.
- Deux souvenirs de mort (`prisoner-banished-to-die616`, `bonded-animal-banished616`) dans `death-thoughts-rules.ts`, acceptés à partir du schéma 616.
- Interface : bouton « Exécuter » / « Ne plus exécuter » de la fiche Bio (`native-inspector.ts`, icône épée), bouton « Bannir » par personne et par animal dans la fenêtre de la caravane avec confirmation (`native-world.ts`).
- Sauvegarde : `awaitingExecution616` et les deux souvenirs refusés sous 616 ; `asOldSchema` les retire.
- Page des règles : règle « Culpabilité » complétée, nouvelle règle « Bannir depuis une caravane ».
- Tests : `tests/guilty-execution-616.test.ts` (désignation, sauvegarde, geôlier qui exécute, pensées, annulation, expiration, pacifiste, crise, psychopathe, capture à terre), `tests/caravan-banish-616.test.ts` (sur la colonie publique Les Éclaircies, migrée une fois : colon, animal lié et prisonnier bannis, inventaire, faction, pensées, dernier colon, colon coupable, colon à terre abandonné à la mort rejoué jusqu’à voir les deux issues du tirage, sauvegarde et refus sous 616) ; oracle historique de `tests/death-thoughts-save-v274.test.ts` étendu aux deux souvenirs.

## Ce qui reste différent

- **Bannir depuis une capsule de transport** : Core le propose quand une capsule ne peut pas atterrir ; dans Elsewhere une capsule réessaie toutes les 30 tics, ce cas n’existe donc pas.
- **Animal banni** : Core le donne à la faction tirée au hasard ; Elsewhere n’a pas d’animal du monde appartenant à une autre faction, il devient un animal du monde sans faction. Dans les deux cas on ne le revoit pas.
- **Mort après bannissement** : les colons apprennent la mort d’un colon ou d’un prisonnier innocent, mais le chagrin des proches n’est pas redonné une seconde fois (il a déjà été donné par « banni vers la mort »).
- **Souvenirs groupés** : « compagnon lié banni » se cumule par genre de souvenir comme les autres souvenirs de mort d’Elsewhere, pas par animal.
- **Ancienne sauvegarde** : `asOldSchema` retire la marque d’exécution mais pas une tâche de geôlier déjà en route vers un colon coupable ; les tests ne fabriquent pas cet état.

Publié le 15 décembre 2026 avec les lots 611 à 616 : commit `698738d7d`, déploiement Cloudflare `07f9b08d`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −2,9 %, ×6 +2,4 %, verdict « ok » aux deux vitesses avec deux paires.
