# Poste d’attache de caravane, porter un animal, caisson et capsule depuis les bras (schéma 643)

Lot livré le 19 décembre par l’agent des travaux. Il reprend les restes de la [note 633](gestes-autrui-633-20261217.md) et la ligne « cordes » du tableau de la [note 623](travaux-audit-623-20261215.md). Le schéma 643 était réservé en tête ; le lot ajoute trois champs de sauvegarde, tous gardés par `schemaVersion >= 643`, refusés en dessous et retirés par `asOldSchema`.

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

## Ce qui change pour le joueur

- **Poste d’attache de caravane.** Le poste (déjà constructible depuis le schéma 409, `caravan-packing-spot`, où il servait de lieu de rendez-vous des caravanes) sert maintenant aussi de poste d’attache. Un animal d’enclos apprivoisé qui n’est dans aucun enclos fermé et pour qui aucun enclos ne convient est mené par un dresseur au poste le plus proche de lui ; l’enclos passe toujours avant. Le dresseur l’attache (30 tics), emmène au passage d’autres animaux proches qui vont au même poste (jusqu’à dix, à moins de dix cases), marche jusqu’au poste et les y laisse attachés dès qu’il en est à deux cases.
- **Animal attaché.** Il erre autour de son point d’attache (rayon 6, pauses de 125 à 200 tics), ne mange qu’à moins de huit cases et ne cherche pas de lit. Il reste attaché jusqu’à ce qu’un dresseur le reprenne (vers un enclos devenu disponible), qu’une caravane le rassemble, qu’il meure, tombe, brûle ou devienne enragé, ou que le poste soit retiré.
- **Détacher.** Une formation de caravane annulée laisse attachés au lieu de rendez-vous les animaux d’enclos qui y attendaient (au poste quand le rendez-vous en est un). Un animal attaché ailleurs qu’à un poste, sans enclos ni poste pour lui, est détaché par un dresseur (30 tics) ; l’ordre « détache un animal » s’affiche dans l’inspection.
- **Depuis les bras, caisson de cryptosommeil.** Un colon mobilisé qui porte une personne (lot 633) peut, sur un caisson vide, choisir « Placer X dans le caisson de cryptosommeil » : il y marche avec elle, travaille 500 tics en restant mobilisé, puis elle est en cryptosommeil. Un nouvel ordre de déplacement pendant ce service pose la personne sur sa case.
- **Depuis les bras, capsule de transport.** Sur une capsule reliée à un lanceur, « Charger X dans la capsule de transport » : le colon marche jusqu’à la capsule et y charge la personne telle qu’elle est ; une personne à terre reste à terre dans la capsule et à l’atterrissage. La charge reste limitée à 150 kg. Un nouvel ordre de déplacement pendant la marche garde la personne dans les bras et oublie la capsule.

## Références de Core 1.6.4871

- `WorkGiver_TakeToPen.JobOnThing` : enclos d’abord (`AnimalPenUtility.GetPenAnimalShouldBeTakenTo`), sinon poste (`GetHitchingPostAnimalShouldBeTakenTo` : animal errant de la faction, pas déjà attaché à un poste, hors de tout enclos, poste le plus proche à distance de Manhattan, atteignable par le dresseur et par l’animal sans franchir de clôture), sinon `IsUnnecessarilyRoped` → `MakeUnropeJob`.
- `JobDriver_RopeRoamerToHitchingPost` (sur `JobDriver_RopeToDestination` : au plus 10 animaux, recherche à 10 cases, `Goto` du poste) : `HasRopeeArrived` = dresseur à 2 cases du poste ; `ProcessArrivedRopee` = `Pawn_RopeTracker.RopeToSpot` ; `ShouldOpportunisticallyRopeAnimal` = même poste et aucun enclos.
- `JobDriver_Unrope` : `GotoRopeAttachmentInteractionCell`, `Toils_Rope.UnropeFromSpot` (30 tics, l’animal attend 30 tics, `ForceWait`).
- `Pawn_RopeTracker` (`RopingTick` : la corde casse pour un animal mort, à terre, mobilisé, en état mental non errant ou en feu ; retrait du poste → détaché ; `CreateRope` détache de son point).
- Sous-arbre `RopedPawn` : `JobGiver_WanderRoped` (rayon 6, 125 à 200 tics), `ThinkNode_ForbidOutsideFlagRadius` 8 pour manger et dormir ; `FoodUtility` et `JobGiver_GetRest` (pas de lit quand l’animal est attaché).
- `JobDriver_PrepareCaravan_GatherAnimals.ProcessArrivedRopee` (attache au point de rendez-vous) ; la fin de la formation ne détache pas.
- `FloatMenuOptionProvider_CarryingPawn` : `CarryToCasket` (refus si le caisson est occupé) → `JobDriver_CarryToCryptosleepCasket` (500 tics, `TryAcceptThing`) ; `CarryToTransporter` → `HaulToTransporter`.
- XML : `CaravanPackingSpot` (`CompProperties_HitchingSpot`, sans travail ni points de vie).

## Code

- `src/sim/hitching-state-643.ts` : constantes, `rope643` lu sur un animal, validation des champs.
- `src/sim/hitching-643.ts` : choix du poste, tâche de corde vers le poste (`processHitching643`, qui réutilise l’approche, la corde et la marche du schéma 377), détache (`processUnrope643`), cassure des cordes (`reconcileRopes643`, une boucle sur les animaux attachés, sans recherche), attache après une formation annulée.
- `src/sim/animal-leading.ts` et `animal-leading-377.ts` : le travail « mener à l’enclos » propose le poste puis le détache quand aucun enclos ne convient ; l’arrivée de la corde est généralisée (enclos ou poste).
- `src/sim/carried-casket-643.ts` et `carried-pod-643.ts` : les deux ordres depuis les bras ; `transport-pods-409.ts` charge une personne portée.
- Champs de sauvegarde : `domestic.rope643` (case et poste), `animalHandling.hitch643` et la tâche `unrope643`, `cryptosleepTask.drafted643`, `rescue.pod643`, et une personne à terre dans une capsule.

## Écarts restants

- **Porter un animal mobilisé** (`CarryDownedPawnDrafted` sur un animal) : absent. Le sauvetage d’un animal reste le travail de secours ou l’ordre de capsule du schéma 421 ; il faudrait une prise dans les bras propre aux animaux (secours animal, mobilisation, sauvegarde), trop grosse pour ce lot.
- Le caisson d’Elsewhere n’accepte qu’un colon adulte libre (schéma 271) ; Core y met aussi un prisonnier ou un animal.
- L’arrivée au poste ne vérifie pas le district (Core compare le district du poste, du dresseur et de l’animal).
- Le poste n’affiche ni l’épingle ni la corde d’un animal attaché ; l’ordre « former une caravane » du poste (`CompHitchingSpot`) n’existe pas.
- Pendant la mise en caisson mobilisée, un nouvel ordre pose la personne au lieu de la garder dans les bras.
- Un animal attaché n’entre pas dans les états mentaux errants de Core (Elsewhere n’en a pas).

## Tests

`tests/hitching-643.test.ts`, `tests/carried-casket-643.test.ts`, `tests/carried-pod-643.test.ts` (valeurs, vraies transitions, sauvegarde et reprise identique, refus strict sous 643), plus les tests du domaine et `tests/migration-final-validation.test.ts` seul. Aucune garde de performance : la seule boucle ajoutée par tic (`reconcileRopes643`) ne parcourt que les animaux et sort aussitôt sans corde.
