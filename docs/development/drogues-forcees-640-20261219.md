# Drogues administrées de force et émetteur psychique (schéma 640)

Lot livré le 19 décembre par l’agent des pensées. Il reprend les restes des notes [620](pensees-audit-620-20261215.md) et [634](pensees-restantes-634-20261217.md) : faire prendre une drogue à un prisonnier ou à un colon, avec ses souvenirs, et l’émetteur psychique avec son apaisement. Références lues dans le code décompilé de Core 1.6.4871 et dans `Data/Core/Defs`.

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

## Ce qui change pour le joueur

- **Faire prendre une drogue à quelqu’un.** Un clic droit d’un colon libre sur une personne couchée dans un lit (un colon endormi, alité ou à terre dans son lit, ou un prisonnier détenu dans le sien) propose « Faire prendre une drogue à X… », puis une entrée par drogue présente sur la carte : bière, joint de fumefeuille, thé de psychite, yayo, flake, go-juice, wake-up, luciférium, pénoxycyline, ambroisie. Le colon doit avoir le travail Médecin actif. Il va chercher une dose dans la pile atteignable la plus proche (le reste de la pile reste au sol), l’apporte au chevet et travaille le temps d’ingestion de la drogue, puis la personne l’ingère avec tous ses effets : euphorie, tolérance, risque de dépendance et de surdose, ivresse pour la bière, guérison du luciférium, nourriture. L’administration ne rate jamais, ne donne pas d’expérience et ne coûte aucune relation de faction.
- **Souvenirs.** Un abstinent forcé à prendre une drogue non médicale garde « m’a forcé à prendre de la drogue » (−30 d’opinion envers le médecin, 60 jours, un seul par médecin, dix au plus) et « forcé à prendre de la drogue » (−20 d’humeur, 6 jours, renouvelé et non cumulé). À défaut, un puriste du corps forcé à prendre du luciférium garde « m’a forcé à prendre du luciférium » (−30, 120 jours) et son humeur (−20, 6 jours). Le menu l’annonce avant l’ordre (« … est abstinent : … »). La pénoxycyline et le luciférium, drogues médicales, ne blessent pas l’abstinent.
- **Refus.** Pas d’ordre sur soi-même, pour un colon mobilisé, sans le travail Médecin, sur une pile interdite ou réservée, sur une personne debout ou à terre hors d’un lit (« Cette personne doit être allongée dans un lit. »), sur une personne déjà prise en charge (soins, repas, opération, habillage, secours) ou en crise violente. Une interruption laisse la dose au sol ; une personne qui quitte son lit annule l’ordre.
- La fiche du colon affiche « Va chercher une drogue », « Apporte une drogue » puis « Fait prendre une drogue », avec le geste de nourrir un patient.
- L’import d’une partie RimWorld reprend `ForcedMeToTakeDrugs`, `ForcedMeToTakeLuciferium` et leurs humeurs.

## Références de Core et adaptation

| Core | Elsewhere |
|---|---|
| `RecipeDefGenerator.DrugAdministerDefs` : une recette `Administer_<drogue>` par `ThingDef` dont `IsDrug`, un ingrédient, `workAmount = ingestible.baseIngestTicks`, `workerClass Recipe_AdministerIngestible`, `anesthetize false`, `surgerySuccessChanceFactor 99999`, sans `workSpeedStat` ni `workSkill` | `administer-drug-640.ts`, `ADMINISTERED_DRUGS_640` : travail = `baseIngestTicks` / 10 tics locaux (bière 500 de `IngestibleProperties`, flake 650, thé 210, yayo 150, go-juice 80, ambroisie 80, pilules 100), vitesse 1, aucune expérience |
| `Toils_Recipe.DoRecipeWork` : `workLeft -= 1 × delta` sans statistique | un tic local de travail = dix tics de Core |
| `Pawn.CurrentlyUsableForBills` : le patient doit être `InBed` ; `WorkGiver_DoBill` exclut le médecin lui-même ; travail Médecin | `administerTargetRefusal640` (`lyingPatient`), `administerReason640` (travail Médecin, manipulation) |
| `Recipe_AdministerIngestible.ApplyOnPawn` : `Thing.Ingested`, `food.CurLevel += nutrition`, puis `ForcedMeToTakeDrugs` si `IsTeetotaler` et `IsNonMedicalDrug`, sinon `ForcedMeToTakeLuciferium` si `IsProsthophobe` et luciférium | `commitAdminister640` : `finishCoreDrug395`, `ingestBeer265`, `ingestAmbrosia383` ou `ingestPenoxycyline337`, faim et horloge d’ingestion, puis `gainGrudge` et `gainMoodPoolMemory350` |
| `Thoughts_Memory_Social.xml` : `ForcedMeToTakeDrugs` (−30, 60 jours, `stackLimit` 10, `stackLimitForSameOtherPawn` 1, `thoughtToMake`), `ForcedMeToTakeLuciferium` (−30, 120 jours) ; humeurs `…Mood` (−20, 6 jours, `stackLimit` 1, même libellé donc renouvelées par `TryMergeWithExistingMemory`) | `GRUDGE_RULES['forced-me-drugs'|'forced-me-luciferium']`, `MOOD_POOL_MEMORIES_350['forced-drugs-mood'|'forced-luciferium-mood']` |
| `IsViolationOnPawn` ne sert qu’à l’avertissement de l’onglet Santé ; ce travailleur n’appelle jamais `ReportViolation` | aucune perte de relation |
| `GetLabelWhenUsedOn` : « (abstinent malheureux) », « (puriste malheureux) » | avertissement de l’entrée du menu |

**Adaptation.** Dans Core, c’est une opération mise en file dans l’onglet Santé ; le patient va se coucher de lui-même et un médecin la fait quand il le peut (`JobGiver_PatientGoToBed`, `WorkGiver_DoBill`). Elsewhere n’a pas de file d’opérations ouverte aux drogues (les opérations existantes portent l’anesthésie et la logistique des médicaments) : c’est donc un ordre direct, mis sur la tâche d’équipement (`equipmentTask`, action `administer640`), refusé tant que la personne n’est pas déjà couchée. La dose reste dans les mains du médecin pendant le travail au lieu d’être posée près du lit. Les événements d’histoire (`AdministeredDrug`…) ne servent qu’à Idéologie.

## Émetteur psychique

`PsychicEmanator` (`Buildings_Special.xml`) est bien du jeu de base : bâtiment 2×2, 200 W (`CompPowerTrader`), pannes, interrupteur, valeur 1 300, `thingSetMakerTags RewardStandardCore` (récompenses de quête) et `tradeTags ExoticBuilding` (marchands exotiques). `ThoughtWorker_PsychicEmanatorSoothe` donne +5 d’humeur (× sensibilité psychique) à toute personne à moins de 15 cases d’un émetteur alimenté, à travers les murs. Il est donc jouable sans extension, mais **il n’est pas fait dans ce lot** : Elsewhere n’a encore aucun de ces bâtiments spéciaux acquis par récompense ou commerce (ni la cellule vanométrique, ni le chimioréacteur infini), et un nouveau genre de bâtiment touche une cinquantaine de fichiers (définitions, énergie, pannes, rendu et modèle 3D, kit d’assets, import, sauvegarde), plus le générateur de récompenses et le stock exotique d’un autre domaine. Écart signalé : à faire comme lot à part, avec les deux autres bâtiments spéciaux de `RewardStandardCore`.

## Format

Schéma 640 : tâche `equipmentTask` d’action `administer640` (`targetId`, `phase` `pickup`|`carry`|`administer`, `duration` égale au travail d’une drogue), souvenirs sociaux `forced-me-drugs` et `forced-me-luciferium`, souvenirs d’humeur `forced-drugs-mood` et `forced-luciferium-mood`. Refusés strictement sous 640, retirés par `asOldSchema`. La migration reste un passage neutre.

## Écarts restants

- Émetteur psychique et son apaisement : absents (ci-dessus).
- Pas de file d’opérations : la personne doit déjà être couchée ; un colon debout ne va pas se coucher pour recevoir sa dose, et un médecin ne reprend pas l’ordre de lui-même.
- Invités, esclaves et animaux ne peuvent pas recevoir de drogue (Core le permet à tout humain ou animal de chair accueilli par le joueur).
- La dose n’est pas posée près du lit pendant le travail.

## Tests

`tests/administer-drug-640.test.ts` (6 cas : valeurs de Core, menu et refus, trajet complet avec partage de la pile, travail au tic près, effets de la drogue, souvenirs et opinion, renouvellement, luciférium d’un puriste, prisonnier, bière sans souvenir, interruption, sortie du lit, sauvegarde et rejeu identique, refus sous 640 et retrait par `asOldSchema`). Fichiers du domaine relancés : `rules-page`, `grudges`, `mood-pool-350`, `gestures-633`, `equipment`, `pawn-trade-615`, `thoughts-634`, `thoughts-audit-620` ; puis `migration-final-validation`.
