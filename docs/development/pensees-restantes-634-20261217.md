# Pensées restantes de Core : récits, cellule, nudité et lecture (schéma 634)

Lot du 17 décembre (agent des pensées). Il part du relevé `python scripts/core-coverage.py --missing ThoughtDef`, vérifie chaque nom dans les XML de Core et dans `src/`, et écrit les pensées dont la mécanique existait déjà sans elles.

Publié le 19 décembre 2026 avec les lots 632 à 637 : commit `b49b55308`, déploiement Cloudflare `b1d925d8`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit, avec quatre paires (la première passe à deux paires était brouillée par la charge de la machine) : ×1 −4,3 %, ×6 −13,4 %, verdict « ok » aux deux vitesses.

## Ce qui change pour le joueur

Ces règles de situation s’appliquent aussi aux anciennes parties.

- **Nu** (−6) : une personne sans pantalon, ou sans haut pour une femme, hors de la carte comprise. Les nudistes et les personnes sauvages n’en ont pas ; sans jambes, le pantalon n’est plus exigé. Une partie dont des colons vont peu vêtus verra leur humeur baisser.
- **Cellule et dortoir carcéral** : un prisonnier non ascète juge sa pièce selon son impression (cellule de −2 à +8, dortoir de −4 à +6). Un lit non carcéral qui touche la pièce annule l’effet.
- **Lecture** : une passion pour l’intellectuel donne « J’aime lire » (+4, +6 si dévorante) pendant toute lecture ; un manuel qui enseigne une compétence passionnante donne en plus « Manuel intéressant » (+6) ou « Manuel passionnant » (+10).
- **Récits jugés** : « A exécuté un prisonnier » (−8, 20 jours), « A tué un colon » (−10, 50 jours), « A tué un animal de la colonie » (−5, 25 jours), « A vendu un prisonnier » (−15, 30 jours, sans effet sur un psychopathe). Pleine force pendant 70 % de la durée, puis décroissance jusqu’à zéro.
- **Chair humaine crue** : en manger laisse aux autres colons et aux prisonniers −5 d’opinion pendant 5 jours, sauf aux cannibales et à qui a dépecé un humain ou mangé de sa chair crue dans les 20 jours. Le repas en caravane et le corps mordu par désespoir comptent.

## Format de sauvegarde

Le schéma 634 porte une seule valeur nouvelle : le souvenir social `ate-raw-human-opinion` (une par personne jugée, −5, 5 jours, au plus 300). Il est refusé strictement sous 634 et retiré par `asOldSchema`. Les récits utilisent le journal `history407` déjà sauvegardé. Tout le reste est dérivé.

## Références de Core 1.6

- `ThoughtWorker_PsychologicallyNude`, `Pawn_ApparelTracker.PsychologicallyNude` ; ThoughtDef `Naked` (−6, valide hors carte, annulé par `Nudist`).
- `ThoughtWorker_PrisonCellImpressiveness`, `ThoughtWorker_PrisonBarracksImpressiveness` (base `ThoughtWorker_RoomImpressiveness`, annulées par `Ascetic`), `RoomRoleWorker_PrisonCell` (170 000 pour un seul lit ordinaire, 100 000 pour un seul lit médical), `RoomRoleWorker_PrisonBarracks` (ordinaires × 100 100 + médicaux × 50 001 à partir de deux lits).
- `ThoughtWorker_LoveReading` (+4, +6) et `ThoughtWorker_SkillBookPassion` (+6, +10).
- `ThoughtWorker_Tale`, `Thought_Tale` (`lerpOpinionToZeroAfterDurationPct` 0,7), `RelationsUtility.PawnsKnowEachOther`, `TaleUtility.Notify_PawnDied` (l’auteur d’une exécution n’est pas compté comme tueur), `JobDriver_Execute`, `Pawn.PreTraded`, `Thing.Ingested`. TaleDefs : `ExecutedPrisoner` 20 jours, `SoldPrisoner` 30, `KilledColonist` 50, `KilledColonyAnimal` 25, `ButcheredHumanlikeCorpse` 20, `AteRawHumanlikeMeat` 20 ; un seul récit par auteur.
- `Cannibalism_Classic` (`PreceptComp_KnowsMemoryThought` sur `AteHumanMeatDirect`) ; ThoughtDef `AteRawHumanlikeMeat` (−5, 5 jours, annulé par `Cannibal` et par les récits propres de dépeçage ou de chair crue).

## Relevé des pensées citées comme absentes

| Nom de Core | État | Où, ou pourquoi |
| --- | --- | --- |
| `Naked` | écrit dans ce lot | `thoughts-634.ts` |
| `PrisonCell`, `PrisonBarracks` | écrit dans ce lot | `thoughts-634.ts` |
| `LoveReading`, `SkillBookPassion` | écrit dans ce lot | `thoughts-634.ts` |
| `ExecutedPrisoner`, `KilledColonist`, `KilledColonyAnimal`, `SoldPrisoner` | écrit dans ce lot | `tale-opinions-634.ts` |
| `AteRawHumanlikeMeat` (opinion) | écrit dans ce lot | `thoughts-634.ts`, `social-state.ts` |
| `AlcoholWithdrawal`, `AmbrosiaWithdrawal`, `GoJuiceWithdrawal`, `PsychiteWithdrawal`, `SmokeleafWithdrawal`, `WakeUpWithdrawal`, `Hungover`, `Inebriated` | déjà là | sevrages, gueule de bois et ivresse (`alcohol-*`, `*-withdrawal`) |
| `DrugDesireInterest`, `DrugDesireFascination` et leurs « Satisfied » | déjà là | `chemical-desire-*` |
| `ApparelDamaged`, `HumanLeatherApparelHappy`, `HumanLeatherApparelSad`, `ClothedNudist`, `HappyNude` | déjà là | vêtements abîmés, cuir humain, `nudist-*` |
| `AteNutrientPasteMeal`, `NeedFood`, `NeedRest`, `NeedJoy`, `NeedBeauty`, `NeedComfort` | déjà là | pensées de repas et de besoins |
| `EnvironmentCold`, `EnvironmentHot`, `Sick` | déjà là | pensées thermiques, « Malade » |
| `BrawlerUnhappy`, `MasochistPain`, `NightOwlDuringTheDay`, `NightOwlDuringTheNight`, `Prosthophile*`, `ProsthophobeUnhappy`, `MoodOffset*` | déjà là | pensées de traits |
| `ArtifactMoodBoost` | déjà là | pulseur d’apaisement psychique |
| `AttendedWedding` | déjà là | `wedding-guest` |
| `BrokeUpWithMe(Mood)`, `RebuffedMyRomanceAttempt(Mood)`, `FailedRomanceAttemptOnMe(LowOpinionMood)`, `WantToSleepWithSpouseOrLover`, `Incestuous` | déjà là | romance, logement des couples, relations incestueuses (lot 617) |
| `BondedAnimalMaster` | déjà là | liens avec les animaux |
| `WitnessedDeath*`, `ObservedLayingCorpse`, `ObservedLayingRottingCorpse`, `ColonistLeftUnburied` | déjà là | pensées de mort et de cadavres |
| `KnowColonistOrganHarvested`, `KnowGuestOrganHarvested`, `MyOrganHarvested`, `HarvestedOrgan_Bloodlust` | déjà là | prélèvements |
| `My…Died`, `My…Lost`, `PawnWithGoodOpinion*`, `PawnWithBadOpinion*` | déjà là | deuils de la famille et des proches |
| `AteRottenFood` | écarté | inaccessible comme dans Core : un aliment pourri disparaît avant d’être mangé |
| `ForcedMeToTakeDrugs*`, `ForcedMeToTakeLuciferium*` | écarté | aucune opération « administrer une drogue » dans Elsewhere (écart signalé) |
| `PsychicEmanatorSoothe` | écarté | le bâtiment `PsychicEmanator` (récompense de quête, commerce exotique) n’existe pas (écart signalé) |
| `DefeatedHostileFactionLeader` et son opinion | écarté | un chef de faction n’apparaît jamais sur une carte |
| `DefeatedMechCluster` | écarté | pas de grappes mécaniques |
| `WrongApparelGender` | écarté | aucun vêtement sexué |
| `AttendedConcert`, `HeldConcert`, discours, `OnDuty` | écarté | sans déclencheur dans le jeu de base (extensions ou inutilisé) |
| `DebugGood`, `DebugBad` | écarté | outils de développement |
| `RotStink` | autre lot | schéma 632 |

La note du [lot 620](pensees-audit-620-20261215.md) donnait `Naked` et la pensée de cellule comme présentes : elles ne l’étaient pas, elles le sont depuis ce lot.

## Écarts restants

- Drogues forcées et `PsychicEmanator` : la mécanique manque.
- Le souvenir de la chair crue est donné aux colons et aux prisonniers de la colonie ; Core le donne à toutes les personnes de l’idéologie sur la carte ou dans la caravane.
- Les récits expirés sont ignorés par leur âge ; Core garde en plus les récits déjà utilisés par une œuvre.

## Tests

`tests/thoughts-634.test.ts` : valeurs de Core, habillage par de vrais ordres, cellule réelle, lecture jouée, exécution, vente, dépeçage et repas réels, sauvegarde, rejeu identique et refus sous 634.
