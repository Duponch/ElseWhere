# Audit des travaux de Core et bonhomme de neige (schéma 623)

15 décembre 2026, agent des travaux. Référence : RimWorld 1.6.4871 (code décompilé de `tmp/reference-core-1.6-decompiled/`, `Data/Core/Defs/JobDefs/Jobs_*.xml`, `JoyGivers.xml`, `ThingDefs_Buildings/Buildings_Misc.xml`, `Things_Natural`). Le lot vérifie, une par une, les définitions de travaux (`JobDef`) du jeu de base que le relevé de couverture cite comme absentes, cherche sous quel identifiant elles existent déjà dans Elsewhere (qui n’a pas de `JobDef` : un travail y est un état du colon, `pawn.state`, plus une tâche propre à son domaine, `pawn.recreation.task`, `pawn.rescue`, `pawn.firefighting`, `pawn.flee`…), écrit ce qui manque vraiment et en livre une partie : le bonhomme de neige, entièrement, et la suite de l’ordre « éteindre les feux ».

Le script `core-coverage.py` compte les noms cités dans le code : comme Elsewhere ne nomme presque aucun `JobDef`, sa liste d’absents surestime fortement ce qui manque. Le tableau ci-dessous est le vrai relevé.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Bonhomme de neige (`BuildSnowman`), jouable comme Core.** Un colon qui s’ennuie, a ses mains, ne refuse pas la construction et trouve l’extérieur agréable (pas de pluie ni de froid ou de chaleur extrêmes), peut partir faire un bonhomme de neige quand la neige couvre assez de terrain (profondeur totale de 200 sur la carte, au moins 0,5 sur la case) : il marche jusqu’à une case voisine d’un emplacement libre de 3 × 3 cases dégagées, sans autre bonhomme à moins de 12 cases, puis travaille jusqu’à ce que les 2 300 points de travail soient épuisés (vitesse de construction × 1,7, comme le jeu de base), gagnant du loisir méditatif à chaque tic et la passion de construction. Le bonhomme (50 points de vie, beauté 4, traversable lentement, fond au dégel) apparaît ; le récit « a construit un bonhomme de neige » est écrit (y compris si le colon a fini son loisir avant, comme Core). Le colon s’arrête si le temps devient désagréable, si l’emplacement est pris ou si l’ordre ou le besoin change ; le travail restant est perdu, comme Core.
- **Le bonhomme fond.** Tous les 250 tics du jeu de base (25 tics locaux, décalés par l’identifiant du bonhomme), s’il fait au moins 0 °C à son emplacement, il subit un dégât de pourrissement de 0,15 × température ÷ 10 (arrondi au hasard). Il disparaît à 0 point de vie. Par temps froid il dure indéfiniment ; la colonie peut aussi le démonter (travail de 1 000, sans remboursement).
- **Ordre « éteindre les feux » enchaîné.** Un colon à qui l’on désigne un feu passe, quand il est éteint, au feu atteignable le plus proche (distance au carré) que personne d’autre n’est en train de combattre, comme `JobDriver_ExtinguishFiresNearby`, jusqu’à 600 secondes (36 000 tics du jeu de base) de combat. Avant, il s’arrêtait à la fin du premier feu. S’applique à toutes les parties : aucun champ ajouté.
- **Page des règles.** « Bonhomme de neige » (page « Besoins ») et « Ordre d’éteindre les feux » (page « Température, météo et feu »).
- **Sauvegarde.** Le genre de bâtiment `snowman` et la tâche de loisir `snowman623` sont acceptés à partir du schéma 623 et refusés avant ; une partie ancienne n’en contient pas et ne propose pas ce loisir (un bonhomme importé d’une partie RimWorld est converti par `map-buildings.ts`, non testé faute de bonhomme dans la partie Yes).

## Règle de Core

### `JoyGiver_BuildSnowman`

- `baseChance` 0,75, genre méditatif, `CanBeGivenTo` : manipulation. `TryGiveJob` : refus si la construction est désactivée pour le colon, si l’extérieur n’est pas agréable (`EnjoyableOutsideNow`) ou si la profondeur de neige totale de la carte est sous 200 (`snowGrid.TotalDepth`, somme des profondeurs de la carte ; ici la somme s’arrête dès que la limite est atteinte, `snowTotalDepthReaches623`).
- `TryFindSnowmanBuildCell` : case de profondeur de neige au moins 0,5, sans brouillard, sans « édifice » (mur, bâtiment plein), dont les neuf cases 3 × 3 sont praticables et non réservées, sans autre bonhomme à moins de 12 cases. Les cases candidates viennent de régions extérieures proches (parcours en largeur) ; le colon se place sur une case voisine.

### `JobDriver_BuildSnowman`

`workLeft` 2 300 ; à chaque tic du jeu de base (10 par tic local) : `workLeft -= vitesse de construction × 1,7`. À 0 le bonhomme est posé (pas de contrôle du loisir ce tic-là), sinon `JoyTickCheckEnd`. Échec si l’extérieur cesse d’être agréable, seulement pendant le travail (pas pendant la marche). Compétence active : construction. Récit `BuiltSnowman` quand le travail se termine, y compris loisir plein.

### Définition du bonhomme (`ThingDef Snowman`)

50 points de vie, beauté 4 (pièces comprises), coût de chemin 30, remplissage 0,35, `PassThroughOnly`, réparation impossible, travail de démontage 1 000. `CompMelter` : tous les 250 tics du jeu de base (intervalle rare), si la température ambiante est d’au moins 0, dégât de pourrissement `RoundRandom(0,15 × température ÷ 10)`.

### `JobDriver_ExtinguishFiresNearby` et `FloatMenuOptionProvider_ExtinguishFires`

L’option du menu met en file tous les feux autour de la case cliquée ; le travail trie sa file par distance au carré, atteint chaque feu au toucher, le bat, cherche toutes les 13 régions le feu atteignable et réservable le plus proche s’il en reste, et se termine avec succès après 600 secondes (`maxDurationTicks`) ou quand la file est vide.

## Ce qui a été fait

- `src/sim/snowman-623.ts` : constantes (`SNOWMAN_623`), choix de l’emplacement (`planSnowman623`, `isGoodSnowmanCell623`), avancement du travail (`advanceSnowmanWork623`, vitesse = lumière × construction × douleur et capacités × inspiration × réglage global), pose du bonhomme, récit, fonte (`advanceSnowmen623`, appelé par `engine.ts` à partir du schéma 623), validation de sauvegarde (`validateSnowmen623`).
- Branchement dans le loisir : `recreation.ts` (ordre des loisirs : après « observer une œuvre », poids 0,75 × facteur de tolérance du genre solitaire, `enjoyable618` déjà employé pour la promenade), `recreation-save.ts` (tâche et réservations), `recreation-space.ts`, `allowed-area-services.ts`, `passionate-work-345.ts` (compétence construction), étiquettes de `diagnostics.ts` et de l’inspecteur.
- Bâtiment `snowman` : types, tables de rendu et de dégâts (50 points, `rot`), beauté de pièce, valeur marchande, matériau (aucun ingrédient, démontage 1 000), modèle 3D original en trois sphères, carotte, charbon et bras de brindilles (`created-models.ts`, `catalog.ts`), import RimWorld, parties de départ.
- `src/sim/firefighting.ts` : la tâche d’un ordre passe au feu le plus proche quand le sien s’éteint (`nextForcedFire623`, limite `FIREFIGHT_ORDER_LIMIT_CORE` dans `fire-rules.ts`).

## Audit des travaux de Core (jeu de base)

Colonne « Où » : fichier d’Elsewhere où le travail est joué. « Interne » : état du colon sans nom de travail, sans effet visible à reproduire. Les travaux des extensions (Royalty, Ideology, Biotech, Anomaly, Odyssey) sont hors périmètre jusqu’après G5.

| Travail de Core | Statut | Où ou raison |
|---|---|---|
| BuildSnowman | livré (623) | `snowman-623.ts`, `recreation.ts` |
| BeatFire, ExtinguishSelf | existe | `firefighting.ts` (`processFirefighting`, `processBurning` : coups de 32 toutes les 66 tics de Core, battre ses flammes 150 tics de Core) |
| ExtinguishFiresNearby | partiel, complété (623) | ordre `order-extinguish` ; enchaînement ajouté ; la file entière autour de la case cliquée n’est pas construite d’avance (voir limites) |
| FleeAndCower | existe | `threats.ts` (`beginFleeCowering`, `FleeState`) |
| TakeWoundedPrisonerToBed, DeliverToBed, Rescue, Capture, Arrest | existe | `rescue.ts`, `capture.ts`, donneurs `DoctorRescue` et `TakePrisonerToBed` (`work-givers-rimworld.ts`) |
| DeliverFood | existe | `warden.ts` (`WardFoodTask`, repas porté au prisonnier) |
| RearmTurret, RearmTurretAtomic, RefuelAtomic | existe | `mini-turret-reload.ts`, `utility-reload-417.ts` |
| RemoveRoof, CutPlantDesignated, HarvestDesignated | existe | genres de travail `remove-roof`, `cut`, `harvest` (`types.ts`, `designation.ts`) |
| Resurrect | existe | `resurrection-job-417.ts`, `resurrection-effects-417.ts` |
| UseNeurotrainer, UseArtifact, RemoveApparel | existe | actions d’équipement `use-neurotrainer`, `use-artifact411`, `remove` (`equipment-rules.ts`) |
| EmptyThingContainer, LayEgg | existe | `egg-box-374.ts`, `animal-egg-local-v256.ts` |
| PredatorHunt, ExitMapFlying | existe | `wildlife-predation.ts`, `duck-flyer-runtime-256.ts` |
| Lovin, MarryAdjacentPawn | existe | `couple-runtime-285.ts`, `marriage-412.ts` |
| OfferHelp, PrisonerExecution, GuiltyColonistExecution, PrisonerAttemptRecruit | existe | `offer-help-447.ts`, `execute-release-364.ts`, `guilty-execution-616.ts`, `prisoners.ts` |
| HaulCorpseToPublicPlace | existe | `corpse-obsession.ts` (lot 608) |
| CarryToCryptosleepCasket (et version mobilisée), EnterCryptosleepCasket | existe | `cryptosleep-task-271.ts`, `cryptosleep-state-271.ts` |
| UseTelescope | existe | `telescope-396.ts` |
| UseCommsConsole | existe | `faction-comms-298.ts`, `console-service-298.ts` |
| ManTurret | existe | `mortar-404.ts` |
| EnterTransporter, HaulToTransporter | existe | `transport-flight-409.ts`, `transport-pods-409.ts` |
| Kidnap, CarryDownedPawnToExit | existe | `caravan-kidnap-261.ts` |
| StandAndBeSociallyActive | existe | fête : les invités se tiennent à leur place et gagnent du loisir social (`party-runtime-292.ts`) |
| Wait_Asleep, Wait_AsleepDormancy, Wait_Downed, IdleWhileDespawned, PickupToHold, PlaceNoCostFrame, LayDownAwake, LayDownResting | interne | états `sleeping`, `downed`, `resting`, `idle` du colon ; transport par `haul` ; cadre sans coût créé dans la construction |
| UseVerbOnThingStatic, UseVerbOnThingStaticReserve, InteractThing | interne | verbes de tir et bâtiments à interaction gérés par leurs modules (mortier, tourelle, console) ; aucune définition de Core à tracer |
| EscortPrisonerToBed | absent | le prisonnier debout va seul à son lit, sans escorte d’un geôlier quand un lit lui est refusé dans sa pièce |
| CarryDownedPawnDrafted, TakeDownedPawnToBedDrafted, CarryToPrisonerBedDrafted, DeliverToCell | absent | `FloatMenuOptionProvider_CarryPawn` et `CarryingPawn` : porter un blessé quelconque sans destination, puis le déposer dans un lit, une cellule ou une capsule ; Elsewhere ne porte un blessé que vers un lit choisi d’avance (`order-rescue`) |
| ForceTargetWear | absent | habiller un autre colon, un blessé ou un prisonnier avec un vêtement ou un équipement utilitaire (délai de port, retrait préalable) |
| RopeToPen, RopeRoamerToUnenclosedPen, RopeRoamerToHitchingPost, Unrope | divergent | « conduite » à l’enclos de 377 (`animal-leading-377.ts`) : le colon mène l’animal en marchant, corde de 8 cases ; pas de piquet d’attache, pas de désattache d’un animal inutilement attaché |
| GiveToPackAnimal, UnloadInventory, UnloadYourInventory, TakeCountToInventory, TakeFromOtherInventory, PrepareCaravan_CollectAnimals, PrepareCaravan_GatherAnimals, PrepareCaravan_GatherDownedPawns, PrepareCaravan_GatherItems, ReturnedCaravan_PenAnimals, TradeWithPawn, DismissTrader | agent du lot 624 | caravanes et commerce des personnes |
| AnalyzeItem, StudyItem, StudyInteract | hors périmètre | Anomaly |
| ApplyTechprint, CastAbility*, CastJump, GiveSpeech, Play_MusicalInstrument, GotoMindControlled, InstallImplant, UseItem (objets à effet sur autrui des extensions) | hors périmètre | Royalty, Biotech et Ideology ; les objets à effet du jeu de base (artefacts, neurotrainers, pulseurs) passent par `use-artifact411`, `use-neurotrainer`, `use-pulser` |
| SpectateCeremony | hors périmètre | Ideology |
| EnterPortal, CarryDownedPawnToPortal | hors périmètre | Odyssey |

## Écarts connus et limites

- **Bonhomme de neige : recherche de l’emplacement.** Le jeu n’a pas les régions de Core : les cases candidates sont tirées dans des blocs de 12 × 12 cases autour du colon (anneaux de 0 à 2, cinq cases tirées par bloc) avec la même condition par case. Un bonhomme peut donc être proposé un peu plus près que dans Core.
- **Fonte visible.** Core n’affiche pas de modèle fondu : le bonhomme perd ses points de vie, sans variante d’apparence.
- **Import.** `Snowman` est converti en `snowman` ; la conversion n’est pas testée avec une vraie partie, la partie Yes de référence n’en contenant pas.
- **Ordre d’éteindre.** La file de Core est construite d’avance avec tous les feux de la case cliquée et ceux qui l’entourent ; ici le colon cherche le suivant quand le feu en cours s’éteint (même ordre au final, mais un feu né après l’ordre est aussi pris).
- **Portage libre, habillage d’autrui, escorte d’un prisonnier debout, piquets d’attache, désattache** : non faits (voir le tableau). Méthode de contrôle de chacun : lire `JobDriver_CarryDownedPawn`, `JobDriver_TakeToBed` (variantes mobilisées et escorte), `JobDriver_ForceTargetWear` et `JobDriver_RopeToDestination`, comparer au module d’Elsewhere cité, puis écrire le test dans le domaine (portage : `rescue.ts` ; habillage : `equipment.ts`).

## Tests

- `tests/snowman-623.test.ts` (13 tests) : constantes de Core, profondeur totale, conditions de la case, construction en tics réels (travail par tic borné, loisir qui monte, bonhomme, récit, passion), deuxième bonhomme au-delà de 12 cases, refus (neige 0,49, neige clairsemée, pluie, fond de colon marchand), arrêt à la pluie, fonte (température injectée, mondes jumeaux, vrai moteur sur 1 500 tics, sauvegarde et rechargement), démontage, sauvegarde au milieu du travail et de la marche, sauvegardes corrompues refusées, migration 622 (jamais proposé avant, renumérotation refusée).
- `tests/fire-nearby-623.test.ts` (3 tests) : enchaînement au feu le plus proche, hors zone domestique, limite de 600 secondes, feu déjà tenu par un autre, sauvegarde au milieu de l’enchaînement.
- Existants relancés : loisirs (`recreation`, `joy-outdoors-618`, `core-recreation-394`, `joy-tables-354`, `view-art-366`, `telescope-396`, parties de jeux et de télévision), `furniture-travel`, `skills-passions-372`, `crater-fill-v439`, `starting-hive-flags-v256`, `fire`, `pyromaniac-368`, page des règles, importations de bâtiments RimWorld (`rws-building-state-import`, `rws-natural-buildings-import`, `core-royal-bed-552`, `core-stuff-buildings-553`, `mortar-404`), catalogues, `migration-final-validation`.

## Fichiers

`src/sim/snowman-623.ts`, `tests/snowman-623.test.ts`, `tests/fire-nearby-623.test.ts`, ainsi que `types.ts`, `engine.ts`, `serialization.ts`, `recreation*.ts`, `firefighting.ts`, `fire-rules.ts`, les tables de bâtiments (`definitions.ts`, `occupancy.ts`, `furniture-*.ts`, `construction-materials.ts`, `thing-damage*.ts`, `room-beauty.ts`, `room-market-value.ts`, `bridge-rules.ts`, `combat-content.ts`), le rendu (`created-models.ts`, `catalog.ts`), l’import (`map-buildings.ts`, `local-coordinates.ts`), `tests/scenarios/old-schema.ts` et les règles (`rules/domains/people.ts`, `danger.ts`).
