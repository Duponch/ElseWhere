# Schéma 620 — audit et complément des pensées de Core (15 décembre 2026)

Lot de l’agent des pensées. Il compare les pensées de Core 1.6 (`ThoughtDef`, `ThoughtWorker_*`, `Thought_*`) à celles d’Elsewhere par le code et non par le seul nom : le relevé de couverture compte les définitions citées par leur nom de Core et se trompe quand Elsewhere les écrit sous un identifiant français ou interne (« Affair », « DeadMansApparel », « Joywire » existent sous un autre nom ou dans une famille). Il écrit ensuite celles qui manquent vraiment, avec leurs conditions, valeurs, durées, empilement et traits.

Les définitions de Core ont été extraites de `Data/Core/Defs/ThoughtDefs/*.xml` (286 lignes, dont les familles abstraites), les travailleurs et classes lus dans la décompilation de Core 1.6 (`tmp/reference-core-1.6-decompiled/`). Les indices de position de chaque pensée dans la base de Core (pour l’oubli dû à la maladie d’Alzheimer) viennent du tri des fichiers XML plus 15 pensées de drogue chargées avant ; la méthode a été revérifiée sur la table existante.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce que fait Core (1.6.4871)

Pensées de situation (calculées à chaque lecture, jamais enregistrées) :

- **Ivresse de l’anesthésique** (`AnestheticHigh`, `ThoughtWorker_Hediff`, valable hors de la carte). Les trois étages de la pensée sont invisible, +10 « étourdissement de l’anesthésique », invisible : +10 seulement au stade étourdi du hediff (sévérité de 0,6 à 0,8 exclu), rien pendant le sommeil profond ni pendant la sortie.
- **Langue manquante** (`MissingTongue`, −8, `ThoughtWorker_MissingTongue`). Vrai quand la langue est absente du corps et qu’aucune pièce ajoutée ne se trouve sur elle ni sur un de ses ancêtres (mâchoire, tête, cou). Valable sur la carte seulement.
- **Lit partagé** (`SharedBed`, `Thought_SharedBed`). Valeur `min(0,05 × opinion − 5, 0)` envers le propriétaire de son lit qu’on apprécie le moins parmi ceux qui ne sont ni amant, ni fiancé, ni conjoint ; inactif quand la valeur tombe à zéro. Valable sur la carte seulement.
- **Pyromane armé de feu** (`PyromaniacHappy`, +2, `ThoughtWorker_IsCarryingIncendiaryWeapon`, valable hors de la carte). L’arme principale est un projectile incendiaire (cocktail Molotov, lance-flammes incendiaire).
- **Impatient de voyager** (`TravelAnticipation`, +5 de 8 à 15 heures, +10 de 16 heures). `ThoughtWorker_TravelAnticipation` lit `lord.forming caravan tick` du colon : une caravane qui se forme depuis 8 heures lui donne la première étape. Mobiliser le colon efface ce relevé.
- **Abstinent contre dépendant** (`TeetotalerVsAddict`, −25) et **ivre** (`Drunk`, −10), pensées d’opinion de situation : un abstinent (désir de drogue négatif) juge ainsi une personne qu’il connaît, dépendante de n’importe quelle drogue, ou sous l’effet visible de l’alcool.
- **Vêtement abîmé** (`ApparelDamaged`, −3 et −5). Core ignore les vêtements dont `careIfDamaged` est faux (la ceinture bouclier).

Souvenirs (gagnés par un événement, enregistrés) :

- **A usé d’une arme incendiaire** (`PyroUsed`, +8, 0,333 jour, un seul exemplaire, pyromane seulement, valable hors de la carte). Gagné quand un pyromane tire un projectile incendiaire (`Verb_LaunchProjectile`, `ai_IsIncendiary`) sur une cible ennemie ou près d’une personne ennemie.
- **Lune de miel** (`HoneymoonPhase`, opinion +40, 30 jours). Donnée à chacun des deux époux (`MarriageCeremonyUtility.Married`), qui efface aussi « a divorcé de moi » du couple (jamais son humeur).
- **A divorcé de moi** (`DivorcedMe`, opinion −70, 180 jours) et son humeur (`DivorcedMeMood`, −20, 30 jours, deux au plus, ×0,75). Gagnés par la personne quittée (`SpouseRelationUtility`, divorce) ; l’initiateur ne reçoit rien.
- **Demande refusée** : `RejectedMyProposal` (opinion −30, 60 jours, ×0,5) et `RejectedMyProposalMood` (−18, 25 jours, cinq au plus, ×0,5) pour celui dont la demande est refusée ; `IRejectedTheirProposal` (opinion −15, 60 jours, ×0,9) pour celui qui refuse (`InteractionWorker_MarriageProposal`). Une demande acceptée efface les trois du couple, des deux côtés.
- La mort, l’enlèvement ou la vente d’un époux (`Pawn_RelationsTracker.RemoveMySpouseMarriageRelatedThoughts`) retire au survivant tous ses souvenirs de mariage (`GotMarried`) et la lune de miel du couple ; le divorce (`RemoveGotMarriedThoughts`) le fait aux deux.

## Tableau d’audit

« Présent » : même effet, valeurs relues dans Core, aucune correction. Les identifiants d’Elsewhere sont ceux des pensées affichées.

| Pensée de Core | Elsewhere |
| --- | --- |
| AnestheticHigh | **nouveau** : `anesthetic-high`, `src/sim/thoughts-audit-620.ts` |
| MissingTongue | **nouveau** : `missing-tongue`, `src/sim/thoughts-audit-620.ts` |
| SharedBed | **nouveau** : `shared-bed`, `src/sim/thoughts-audit-620.ts` |
| PyromaniacHappy | **nouveau** : `pyromaniac-happy`, `src/sim/trait-thoughts-361.ts` |
| PyroUsed | **nouveau** : souvenir `pyro-used` (`mood350-pyro-used`), `src/sim/pyro-used-620.ts`, `mood-pool-memories-350.ts` |
| TravelAnticipation | **nouveau** : `travel-anticipation-0` et `-1`, `src/sim/thoughts-audit-620.ts` |
| Drunk | **nouveau** : cause d’opinion `trait-drunk`, `src/sim/trait-opinions-361.ts` |
| TeetotalerVsAddict | **nouveau** : cause d’opinion `trait-teetotaler-vs-addict`, `src/sim/trait-opinions-361.ts` |
| HoneymoonPhase | **nouveau** : souvenir `honeymoon-opinion`, `romance-memories.ts`, `romance-thoughts-620.ts` |
| DivorcedMe, DivorcedMeMood | **nouveau** : `divorced-opinion`, `divorced-mood` |
| RejectedMyProposal(+Mood), IRejectedTheirProposal | **nouveau** : `rejected-proposal-opinion`, `rejected-proposal-mood`, `refused-proposal-opinion` |
| GotMarried (retrait à la mort et au divorce) | **corrigé** : `newlywed` existait mais n’était jamais retiré ; `spouseDeathThoughts620`, `divorceThoughts620` |
| ApparelDamaged | **corrigé** : la ceinture bouclier ne compte plus (`mood.ts`) |
| AteRottenFood | inatteignable comme Core : la nourriture périmée est refusée avant le repas (`consuming.ts`), comme `IngestibleNow` |
| RotStink, RotStinkLingering | absent : demande la grille de gaz de Core (`GasGrid`) |
| ForcedMeToTakeDrugs(+Mood), ForcedMeToTakeLuciferium(+Mood) | absent : pas d’opération « administrer une drogue » |
| CheatedOnMe(+Mood), Affair | absent en pratique : l’infidélité vient d’Ideology et la pondération romantique d’Elsewhere écarte les personnes déjà en couple |
| DefeatedMechCluster | absent : pas de grappe mécanoïde |
| DefeatedHostileFactionLeader(+Opinion) | absent : le chef d’une faction ennemie ne vient jamais sur la carte |
| WrongApparelGender | absent : aucun vêtement de Core ne porte de sexe |
| AttendedConcert, HeldConcert, discours (4) | absent : concerts et discours viennent de Royalty et d’Ideology |
| FreedFromSlavery, SkillBookPassion, OnDuty | absent : Ideology, Royalty ou aucun utilisateur dans le jeu de base |
| Drogues (alcool, ambroisie, go-juice, psychite, feuille de fumée, éveil), manque et dépendance | présent, valeurs relues |
| NeedFood, NeedRest, NeedJoy, NeedComfort, NeedBeauty, NeedRoomSize, NeedOutdoors, NeedIndoors | présent (`mood.ts`) |
| EnvironmentCold, EnvironmentHot, EnvironmentDark, Sick, Pain, Naked, ToxicFallout, Aurora, Joywire, DoingPassionateWork, LoveReading | présent (`mood.ts`) |
| MasochistPain, Prosthophile (2), Prosthophobe, BrawlerUnhappy, PyromaniacNearFire, ClothedNudist, HappyNude, Undergrounder (3), NightOwl (2), Greedy, Jealous, Ascetic | présent (`trait-thoughts-361.ts`) |
| MoodOffset (5 traits), DrugDesire (4) | présent |
| Pretty, Ugly, Disfigured, AnnoyingVoice, CreepyBreathing, HardWorkerVsLazy, TeetotalerVsChemicalInterest, ChemicalInterestVsTeetotaler, Man, Woman, OpinionOfMyLover, HoldingMePrisoner, Incestuous | présent (`trait-opinions-361.ts`, lots 361, 601, 617) |
| WantToSleepWithSpouseOrLover, BondedAnimalMaster, NotBondedAnimalMaster, ColonistLeftUnburied, HumanLeatherApparel (2), DeadMansApparel | présent |
| Famille de la mort et de la perte (`MyXDied`, `MyXLost`, `KnowColonistDied`, `PawnWith…Opinion…`, `KilledMyX`) | présent (lots 274, 583, 617) |
| Repas (lavish à kibble, viande humaine, insecte, cadavre), repas sans table | présent (`food-ingestion-thoughts.ts`, `feeding.ts`) |
| Sommeil et chambres (SleptOutside, OnGround, InCold, InHeat, SleepDisturbed, SleptInBedroom, SleptInBarracks), SoakingWet, NewColony(Optimism, Hope) | présent (lots 343, 350, 367) |
| Prison et évasions (WasImprisoned, ColonyPrisonerEscaped, KnowPrisonerSold, ReleasedHealthyPrisoner, Banished×6), Rescued(+RelativeX), RecruitedMe, CrashedTogether | présent (lots 610, 613, 615, 616, 617) |
| Humeurs sociales (Chitchat, DeepTalk, Slighted, Insulted(+Mood), KindWords(+Mood), RapportBuilt, fights, GotSomeLovin, rebuffs, BrokeUp, HarmedMe, BotchedMySurgery) | présent |
| ArtifactMoodBoost, PsychicEmanatorSoothe, PsychicDrone, Nuzzled, KnowBuriedInSarcophagus, Catharsis, HarvestedOrgan×4 | présent |

Les pensées « présent » ont été relues par famille (valeurs de Core, conditions, traits annulants) ; celles qui divergeaient ont été corrigées (une seule : le vêtement abîmé de la ceinture bouclier). Le relevé n’a pas rouvert une à une les valeurs de chambres de prison, d’hôpital et de salle à manger, vérifiées aux lots précédents.

## Ce qui change pour le joueur

- Un patient réveillé trop tôt de l’anesthésie ressent un bref bien-être (+10) ; un colon sans langue le sent à chaque instant (−8), sauf s’il en reçoit une prothèse ou une mâchoire artificielle.
- Deux colons qui n’ont pas choisi de dormir ensemble dans un lit double, mal assortis, s’en plaignent (jusqu’à −10 pour une opinion de −100), mais pas un couple.
- Un pyromane armé d’un cocktail Molotov est content de l’être (+2) et gagne +8 pour un tiers de jour quand il lance du feu contre un ennemi.
- Un colon qui prépare une caravane depuis plus de 8 heures s’impatiente (+5), plus de 16 heures s’enthousiasme (+10), jusqu’à ce qu’on le mobilise.
- Les abstinents jugent plus durement les ivrognes (−10) et les dépendants (−25).
- Le mariage donne désormais une lune de miel (+40 d’opinion pendant 30 jours) et le divorce laisse le conjoint quitté amer (−70 d’opinion pendant 180 jours, −20 d’humeur pendant 30 jours), sans plus donner le souvenir de rupture d’un simple couple. Une demande en mariage refusée laisse sa rancune des deux côtés ; la mort d’un époux efface la joie de la noce du survivant, comme dans RimWorld.
- Une ceinture bouclier abîmée ne rend plus le colon triste de ses vêtements.

## Fichiers

- `src/sim/thoughts-audit-620.ts` (nouveau) : les pensées de situation (ivresse de l’anesthésique, langue manquante, lit partagé, caravane, pyromane), les valeurs `THOUGHTS_620` et les tests d’ivresse et de dépendance pour l’opinion.
- `src/sim/pyro-used-620.ts` (nouveau) : le souvenir `PyroUsed` au tir ; `src/sim/shooting.ts` l’appelle à la fin de `emitShot`.
- `src/sim/romance-thoughts-620.ts` (nouveau) : lune de miel, divorce, demande refusée ou acceptée, mort d’un époux ; appelé par `romance.ts`, `marriage-412.ts` et `bereavement.ts`.
- `src/sim/mood.ts` : lecture des pensées de situation (et ceinture bouclier) ; `src/sim/mood-pool-memories-350.ts` : le souvenir `pyro-used` ; `src/sim/romance-memories.ts` : six nouvelles sortes, limites, validation stricte ; `src/sim/trait-thoughts-361.ts`, `src/sim/trait-opinions-361.ts` : pyromane armé de feu, ivre et abstinent contre dépendant ; `src/sim/core-thought-indices-382.ts` : positions des nouvelles pensées pour l’oubli d’Alzheimer.
- `src/rules/domains/people.ts` : règle « Pensées complétées d’après les définitions du jeu de base » (valeurs lues dans le code).
- `tests/scenarios/old-schema.ts` : retrait des nouveaux souvenirs sous le schéma 620.

## Sauvegarde

Le schéma 620 ajoute des champs persistants : une sorte de souvenir de pièce (`pyro-used`, dans `roomMemories`) et six sortes de souvenirs romantiques (`honeymoon-opinion`, `divorced-opinion`, `divorced-mood`, `rejected-proposal-opinion`, `rejected-proposal-mood`, `refused-proposal-opinion`, dans `romanceMemories`). Elles sont refusées sous 619 par la validation stricte (`moodPoolKindInVersion`, `validRomanceMemoryShape`) ; l’ancienne sauvegarde migre sans les gagner rétroactivement. `asOldSchema` les retire. Les pensées de situation ne sont pas enregistrées et s’appliquent à toutes les parties, comme une mise à jour de Core ; l’ancien comportement du divorce (souvenir de rupture) est remplacé pour toutes les parties.

La borne de `romanceMemories` passe à `923 + 4 × 300 + 2 + 5` entrées pour les nouvelles limites.

## Écarts restants

- La vente ou l’enlèvement d’un époux ne retire pas encore ses souvenirs de mariage au survivant ; seule la mort le fait (Core retire aussi ceux-ci).
- Les pondérations romantiques d’Elsewhere diffèrent de celles de Core (facteurs de sexe et de partenaire, personne déjà en couple jamais approchée), ce qui laisse sans effet l’infidélité (`CheatedOnMe`, `Affair`).
- Les pensées absentes du tableau demandent chacune une mécanique propre : gaz de pourriture, drogue administrée par chirurgie, grappe mécanoïde, chef ennemi sur la carte, vêtement sexué, concerts et discours.
- La pensée de lit partagé suppose les lits doubles d’Elsewhere : Core la calcule pour tout lit à plusieurs propriétaires (seul le lit double en a ici).
- `AteRottenFood` reste inatteignable, comme dans Core.

## Méthode de contrôle de ce qui reste

1. Extraire les `ThoughtDef` du dossier `Data/Core/Defs/ThoughtDefs` (nom, `workerClass`, `durationDays`, `stackLimit`, étages) ; croiser avec `src/sim/core-thought-indices-382.ts` pour les pensées de situation et `src/sim/romance-memories.ts`, `mood-pool-memories-350.ts`, `death-thoughts-rules.ts`, `grudge-rules.ts` pour les souvenirs.
2. Pour chaque pensée, lire son travailleur dans la décompilation (`tmp/reference-core-1.6-decompiled/`) et chercher dans `src/sim` par l’effet, jamais par le seul nom de Core.
3. Une pensée à relever : lui donner un test par condition, valeur, durée, empilement, sauvegarde et refus sous son schéma.

## Tests

- `tests/thoughts-audit-620.test.ts` : ivresse de l’anesthésique (stades, hors de la carte), langue manquante (pièces ajoutées), lit partagé (formule, couples, un seul occupant), vêtement abîmé et ceinture bouclier, pyromane armé de feu, souvenir `PyroUsed` (tir réel, cibles, rejeu identique, refus sous 619), caravane qui se forme (réelle, seuils de 8 et 16 heures, mobilisation), opinion d’un abstinent.
- `tests/romance-thoughts-620.test.ts` : demande refusée (trois souvenirs, valeurs, durées, un seul par personne, sauvegarde, rejeu, refus sous 619), demande acceptée, divorce, vrai mariage de la fête (lune de miel), mort d’un époux, formes strictes des nouvelles sortes.
- `tests/romance-v214.test.ts` : l’ancien test du divorce suit le nouveau comportement.
