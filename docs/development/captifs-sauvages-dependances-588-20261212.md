# Schéma 588 : dépendances chimiques des captifs et des sauvages, comme Core (13 décembre 2026)

Ce lot traite le reste « dépendances chimiques des captifs et sauvages » signalé au [lot 580](lot-580-20261211.md). Core fait naître le captif qui veut rejoindre la colonie (PawnKind `Slave`) avec une dépendance dans 5 % des cas, et la personne sauvage (`WildMan`) dans 3 %. Elsewhere ne le faisait pas : ces personnes ne savaient pas encore satisfaire un besoin chimique, et une dépendance les aurait laissées en manque avec leurs doses en poche.

## Règle de Core (1.6.4871)

- **Satisfaire le besoin.** `JobGiver_SatisfyChemicalNeed` figure dans le trieur de besoins du prisonnier (`Humanlike`, branche `ThinkNode_ConditionalPrisoner` : repas, sommeil, besoin chimique, détente) et dans `MainWildManBehaviorCore`. Un besoin chimique au niveau Désir ou Manque (0,1 ou moins) est servi, le plus bas d'abord (à égalité, dans l'ordre des définitions). `FindDrugFor` cherche d'abord dans l'inventaire de la personne, dans l'ordre du contenant, puis la dose atteignable la plus proche sur la carte (`ClosestThingReachable`, contact, `TraverseParms.For(pawn)`). Le validateur demande une dose réservable, de la bonne substance, non pourrie et socialement acceptable. La politique de drogues ne s'applique qu'à une personne qui en a une : `Pawn_DrugPolicyTracker` n'existe que pour la faction du joueur, donc ni le prisonnier ni la personne sauvage n'en ont. La tâche (`IngestAndTakeToInventoryJob`) prend une seule unité quand il n'y a pas de politique.
- **Marques d'interdiction.** `ForbidUtility.CaresAboutForbidden` est faux pour un prisonnier détenu sur une carte du joueur, et une personne sans faction ne lit aucune marque de faction.
- **Naissance.** `GenerateInitialHediffs` (implants, puis `PawnAddictionHediffsGenerator` pour un adulte) précède `GenerateGearFor` (vêtements, puis inventaire : nourriture, `GiveDrugsIfAddicted`, drogues de combat). Les dépendances sont tirées pour la faction de la demande : le geôlier pour le captif (`PrisonerWillingToJoinQuestUtility.GeneratePrisoner`), l'ancienne faction pour la personne sauvage (`TryFindFormerFaction`, puis `SetFaction(null)` après la génération). `GiveDrugsIfAddicted` donne, pour chaque dépendance, de 2 à 5 doses d'une drogue de cette substance, pas plus avancée que cette faction.

## Ce qui change dans Elsewhere, à partir de 588

- **Les prisonniers et les personnes sauvages prennent leur dose** (`src/sim/captive-chemical-need-588.ts`). Après le repas et le sommeil, une personne dont un besoin chimique est à 0,1 ou moins cherche une dose de cette substance : d'abord dans sa poche, puis sur la carte, la plus proche par un vrai chemin. La pile est réservée, la personne y va, la ramasse (une unité) et la consomme avec la tâche d'ingestion habituelle (bière, ambroisie ou drogue de Core). Le prisonnier reste dans sa pièce ; ni lui ni la personne sauvage ne tiennent compte des marques d'interdiction ; aucune politique de drogues ne leur est appliquée (un colon arrêté garde la sienne). Le brouillard cache toujours les doses.
- **Naissances.** Le captif de la quête « prisonnier qui veut rejoindre » tire ses dépendances (5 %, technologie du geôlier) sur un flux privé à lui, avant ses vêtements ; ses doses suivent le pemmican dans son inventaire, gelées avec lui tant que le site le retient (`src/sim/prisoner-joiner-gear-580.ts`). La personne sauvage tire les siennes (3 %, technologie de son ancienne faction) à la suite de ses implants, sur le même flux privé, et arrive avec ses doses en poche (`src/sim/wild-man-470.ts`, `src/sim/captive-addictions-588.ts`). Les tirages, sévérités, tolérances, complications et la luciférine sont ceux du générateur de départ (`starting-addictions-447.ts`) ; les flux de l'incident et de la quête ne bougent pas.
- **Écart corrigé au passage.** Une personne sauvage en train de manger rendait la partie impossible à sauvegarder (« Non-colonist owns a colony activity ») depuis le lot 470. À partir de 588, son repas et sa dose sont admis.
- **Sauvegarde.** Migration 587 → 588 par le seul numéro, aucun nouveau champ. Sous 587, une tâche de dose pour dépendance tenue par un prisonnier ou une personne non colon est refusée, de même qu'une personne sauvage en plein repas.

## Écarts avec Core et restes

- **Ordre des besoins.** Comme pour les colons, Elsewhere sert la faim et le sommeil avant le besoin chimique ; le trieur de Core met le besoin chimique (9,25) avant le sommeil (8).
- **Nourriture des prisonniers.** La recherche de nourriture du prisonnier respecte encore les marques d'interdiction, alors que Core les ignore pour lui ; seule la dose les ignore dans ce lot.
- **Occupants des caissons anciens.** Leurs dépendances restent différées avec ces occupants.
- **Âge.** Comme Core, une personne de moins de 13 ans naît sans dépendance ; les âges de naissance par type de personne restent le reste déjà signalé.

## Vérification

`tests/captive-chemical-need-588.test.ts` : un prisonnier prend une dose de yayo dans sa poche, sauvegarde en pleine tâche, et son besoin remonte ; il atteint une dose interdite dans sa pièce mais pas une dose dehors ; à 587 la dose reste en poche et la même tâche est refusée ; une personne sauvage boit la bière qu'elle porte, sauvegarde comprise ; une personne sauvage en plein repas se sauvegarde à 588 et est refusée à 587 ; naissances de personnes sauvages dépendantes avec leurs doses, identiques à 587 hors santé et inventaire ; taux de Core sur 20 000 tirages (5 % et 3 %), pas de go-juice ni de wake-up chez un geôlier tribal, pas d'enfant dépendant ; le captif de la quête garde ses vêtements et son pemmican de 587, plus ses doses, aux identifiants suivants. Contrôles touchés relancés : personnes sauvages (470, 580), captif équipé (580), dépendances de départ, manque, drogues de Core, ambroisie, bière, prisonniers, et la validation des migrations.

## Publication

Publié le 13 décembre avec les lots 586 à 589 et le correctif des départs refusés (commit `bf10d672c`, déploiement Cloudflare `613a2d04`) ; garde de performance dans [la note 589](caravanes-depart-betes-589-20261213.md#garde-de-performance).
