# Loisirs de plein air et états mentaux restants comme Core (schéma 618)

15 décembre 2026, agent des loisirs. Référence : RimWorld 1.6.4871 (code décompilé de `tmp/reference-core-1.6-decompiled/`, `Data/Core/Defs/Joy/JoyGivers.xml`, `JobDefs/Jobs_Joy.xml`, `MentalStateDefs`). Le lot vérifie dans le code ce qui manque vraiment parmi les `JoyGiverDef` et les états mentaux de Core, puis ajoute la promenade, le recueillement sur une tombe et la correction du regard vers le ciel. Le bonhomme de neige reste absent (voir « Restes »).

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Promenade (`GoForWalk`).** Un colon qui s’ennuie, dehors par beau temps, peut partir se promener. Il tire un point de départ à découvert, puis fait le tour de huit points reliés par des pas de 2 à 14 cases, sans demi-tour brutal, et revient à son point de départ. Il gagne du loisir à chaque tic de marche (genre méditatif, avec tolérance), sans que la jauge baisse en chemin. La promenade dure au plus 8 000 tics du jeu de base (800 tics locaux) et s’arrête plus tôt si la jauge est pleine ou si l’extérieur cesse d’être agréable (pluie, retombées toxiques, hiver volcanique, température hors de la plage de confort). Elle n’est jamais proposée à un colon qui va bientôt avoir sommeil ou faim. La fiche du colon et le journal disent « se promener ». La promenade respecte la zone autorisée du colon et évite toits, eau, boue, marais et pièges.
- **Recueillement sur une tombe (`VisitGrave`).** Un colon qui s’ennuie peut aller se recueillir sur une tombe ou un sarcophage de la colonie qui abrite l’un des siens (jamais un étranger, un prisonnier ou un ennemi). Une seule personne à la fois par tombe. Le colon se tient à côté, 4 000 tics du jeu de base (400 tics locaux), et gagne du loisir méditatif multiplié par l’impression de la pièce de la tombe (de ×1 à ×1,4 de 0 à 150 d’impression) et par la qualité du sarcophage (de ×0,76 à ×1,8). À la fin d’une visite menée jusqu’au bout, le récit « a rendu visite à une tombe » est noté dans l’histoire de la colonie, avec le visiteur puis le mort. À découvert, la visite exige un extérieur agréable ; dans une pièce couverte elle est possible par tous les temps.
- **Regarder le ciel, corrigé pour toutes les parties.** Il exige la vue et le goût du plein air (un habitant des profondeurs, trait « habitant des profondeurs », n’y va plus), n’est tiré que si l’extérieur est agréable et que la pluie ne dépasse pas 0,1, et s’arrête dès que l’extérieur cesse d’être agréable. Sous une aurore, son poids est multiplié par 8 et son gain par 5, comme dans Core.
- **États mentaux : rien de plus à ajouter.** Le contrôle des états de Core montre que tous ceux qui ont un déclencheur sans extension existent déjà (table ci-dessous). Trois n’en ont aucun hors extensions et ne sont donc pas créés : fureur des mécanoïdes, cocon dérangé et errance psychotique courte.
- **Page des règles.** La page « Besoins » gagne la règle « Promenade, recueillement sur une tombe et ciel » (poids, durées, seuils, courbes) et la page « Humeur » la règle « États mentaux du jeu de base ».
- **Sauvegarde.** Les tâches de promenade et de visite d’une tombe, leur enregistrement et le récit sont acceptés à partir du schéma 618 et refusés avant ; une partie ancienne ne change pas, sauf pour le regard vers le ciel.

## Règle de Core

### Les ordres des `JoyGiverDef`

`JoyGiver_GetJoy` tire un générateur parmi tous ceux qui peuvent être donnés, au poids `baseChance` × facteur de tolérance du genre (`(1 − tolérance / 100)^5`, au moins 0,001) × `GetChance`, et enlève celui dont `TryGiveJob` renvoie rien avant de retirer. L’ordre de Core est : Meditate, Pray, Skygaze, GoForWalk, VisitGrave, ViewArt, BuildSnowman, SocialRelax, VisitSickPawn, Horseshoes, Hoopstone, Billiards, GameOfUr, Chess, Poker, WatchTelevision, UseTelescope, TakeDrug, EatChocolate, Reading. Le jeu garde cet ordre : la promenade et la visite d’une tombe se glissent après le regard vers le ciel.

### `JoyGiver_GoForWalk` et `JobDriver_GoForWalk`

- `baseChance` 1, genre méditatif, `joyDuration` 8 000 (800 tics locaux). Aucune condition sur le colon (`CanBeGivenTo`).
- `TryGiveJob` : refus si `!JoyUtility.EnjoyableOutsideNow` ou si `PawnUtility.WillSoonHaveBasicNeed` (repos sous 0,28 + 0,05 ou nourriture sous 0,3 + 0,05, soit 33 et 35 sur 100). Il prend la région extérieure la plus proche (parcours en largeur, 100 régions au plus), y tire une case (`TryFindRandomCellInRegion` : dix cases au hasard, puis un parcours mélangé), puis `WalkPathFinder.TryFindWalkPath`.
- `WalkPathFinder.TryFindWalkPath` : huit points, pour chacun les cases de la table radiale de 14 à plus de 2 cases, par pas de 3 ; score 10 000 + somme des distances de Manhattan entre points ; ×`InverseLerp(70, 40, distance de Manhattan au départ)` au-delà de 40 ; ×0,01 si le virage dans le sens horaire dépasse 110° ; ×1e-5 si, à partir de quatre points, le colon s’éloigne du départ ; le départ est ajouté une seconde fois à la fin. Chaque case doit être sûre (`!avoidWander`, hors danger connu, pas de toit, atteignable et en vue du point précédent).
- `JobDriver_GoForWalk` : `FailOn(!EnjoyableOutsideNow)` ; à chaque tic `JoyTickCheckEnd` (gain `joyGainRate × 0,36 / 2 500` par tic du jeu de base, fin à 0,9999) ; fin après `joyDuration` tics.

### `JoyGiver_VisitGrave` et `JobDriver_VisitJoyThing`

- `baseChance` 1, genre méditatif, `joyDuration` 4 000 (400 tics locaux).
- Tombes de la faction du joueur (`ThingRequestGroup.Grave`, sarcophages compris) avec un cadavre dont le mort est de la faction du joueur, non cachées par le brouillard, à découvert seulement si l’extérieur est agréable, non interdites, atteignables au toucher, réservables. Poids `max(150 − distance horizontale, 5)`.
- Le gain est multiplié par `GraveVisitingJoyGainFactor` de la pièce (courbe sur l’impression : (−150 ; 1), (0 ; 1), (150 ; 1,4), 1 sans pièce) et par le `JoyGainFactor` du sarcophage (qualité : 0,76 ; 0,88 ; 1 ; 1,12 ; 1,24 ; 1,4 ; 1,8 ; une tombe simple vaut 1). À la fin, `TryGainRecRoomThought` et le récit `VisitedGrave` (deux personnes : le visiteur puis le mort).

### `JoyGiver_Skygaze`

`GetChance` × `AggregateSkyGazeChanceFactor` (aurore ×8) ; `CanBeGivenTo` : vue (`Sight`) et `PrefersOutdoors` (pas de besoin d’intérieur, donc pas un habitant des profondeurs) ; `TryGiveJob` : `EnjoyableOutsideNow`, pluie ≤ 0,1, météo qui n’interdit pas de regarder le ciel. `JobDriver_Skygaze` : échec si couvert ou `!EnjoyableOutsideNow`, gain ×`AggregateSkyGazeJoyGainFactor` (aurore ×5).

## Adaptations et limites

- **Régions.** Le jeu n’a pas les régions de Core. Le point de départ de la promenade vient des blocs de 12 × 12 cases autour du colon (anneaux de 0 à 4, dix cases tirées par bloc, pas de second passage exhaustif). Le chemin, lui, est l’algorithme exact de Core, en arithmétique flottante simple.
- **Danger connu.** `KnownDangerAt` est lu comme « case occupée par un piège ».
- **Vue.** La ligne de vue entre deux points passe par la même fonction que les lancers (roche, murs, portes fermées).
- **Marche.** Le moteur n’appelle un colon que posé sur une case ; la promenade paie donc d’un coup les tics écoulés depuis son dernier appel, pour garder le gain de Core par tic.
- **Vérifications périodiques.** Le caractère agréable de l’extérieur est relu tous les dix tics (promenade et ciel), pas à chaque tic.
- **Tombe.** Le facteur de pièce est lu une seule fois, à l’arrivée, et sauvegardé (`graveFactor618`) pour que la reprise continue à l’identique ; une tombe devenue inaccessible est écartée et une autre tirée (adaptation déjà en vigueur pour les œuvres d’art) ; le récit n’est noté que si la visite se termine.
- **Zone autorisée.** Les cases de la promenade et de la tombe doivent être permises ; la libération d’une tâche de promenade suit le même contrôle que le ciel.

## Audit des états mentaux de Core

| État de Core | Dans le jeu | Déclencheur de Core |
|---|---|---|
| `Wander_Sad` | Errance triste | rupture mineure, mort d’un proche (`Pawn_RelationsTracker`) |
| `Wander_Psychotic` | Errance psychotique | rupture majeure, sevrage de go-juice, psychite, réveil |
| `Wander_OwnRoom` | Retraite dans sa chambre | rupture mineure |
| `Wander_Psychotic_Short` | absent | aucun appel dans le code de Core (défini seulement dans le XML) |
| `BerserkPermanent` | fureur permanente de la scaria | `Hediff_Scaria` sur un humain |
| `ManhunterPermanent` | enragé permanent | `IncidentWorker_AggressiveAnimals`, `GenStep_ManhunterPack`, embuscades, `ManhunterStateFor` (scaria) ; déjà posé par la meute à domicile, les embuscades de caravane, les cartes temporaires et les sites de chasseurs |
| `BerserkMechanoid` | absent | `Building_MechCharger` (Biotech), `CompAbilityEffect_Neuroquake` (Royauté) |
| `CocoonDisturbed` | absent | `CompPawnSpawnOnWakeup` (cocons des extensions) |

Les autres états de Core (frénésies, destructions, rage, fureur, colère meurtrière, séries d’insultes, incendie, chasseur, évasion, abattage, obsession des cadavres, abandon, état sauvage, catatonie, errance confuse) existent depuis les lots 350, 362, 368 et 599 à 608.

## Autres loisirs de la liste de départ

- `EatChocolate` et `TakeDrug` : présents depuis le lot 394 (`recreation-ingestion-394.ts`, poids de la gourmandise et des drogues de loisir).
- `UseTelescope` : présent depuis le lot 396 (`telescope-396.ts`).
- `ViewArt` : lot 366. `Meditate` et `Pray` ne se jouent qu’avec les extensions Royauté et Idéologie (méditation, prière) ; ils ne sont pas créés.

## Fichiers

- Nouveau : `src/sim/joy-outdoors-618.ts` (tout le lot : constantes de Core, chemin de promenade, tombes, récit), `tests/joy-outdoors-618.test.ts`.
- Modifiés : `recreation.ts` (offre, tâche, fin, ciel corrigé), `recreation-rules.ts`, `recreation-save.ts`, `recreation-space.ts`, `view-art-366.ts` (choix d’une œuvre ou d’une tombe), `allowed-area-services.ts`, `service-reservations.ts`, `television-save.ts`, `work-release.ts`, `group-reform-departure-260.ts`, `world-pawn-map-removed-259.ts`, `animal-area-human-admission-287.ts`, `diagnostics.ts`, `render/actor-idle-gestures.ts`, `render/animation-catalogue.ts`, `ui3d/native-inspector.ts`, `rules/domains/people.ts`, `tests/scenarios/old-schema.ts` et `tests/recreation.test.ts` (oracle de l’heure de la nuit : à 15,3 °C la promenade et le ciel ne sont plus proposés).

## Sauvegarde et migration

- Nouveaux champs : `walk618` (`since`, `last`, `rest` : neuf cases au plus) sur la tâche `go-for-walk`, `graveFactor618` sur la tâche `visit-grave` en phase active, et le récit `VisitedGrave` dans l’histoire. Tout est accepté à partir du schéma 618 et refusé avant ; `asOldSchema` retire les deux tâches et le récit sous 618.
- Validation stricte : la promenade n’a ni bâtiment, ni siège, ni patient, la phase « voyage », `since ≤ last ≤ tic courant`, au plus 1 000 tics d’âge, `elapsed = min(799, last − since)`, des cases dans la carte ; la visite exige une tombe ou un sarcophage existant, une case dans l’anneau de toucher, un seul visiteur par tombe, et un facteur entre 1 et 2,52 exactement quand la phase est active.

## Tests

- `tests/joy-outdoors-618.test.ts` (13 tests) : valeurs de Core (poids, durées, seuils, courbe de pièce, qualité), `WalkPathFinder` (dix points, pas, virages, départ ré-ajouté, rejet quand rien n’est valide), terrain à éviter, promenade jouée en vrais tics (neuf étapes, gain à chaque tic, pas de baisse en route, fin), pluie, faim, zone autorisée, toits et pièges, ciel (×5 sous aurore, arrêt à la pluie), visite d’une tombe jouée de bout en bout (facteur, récit, mémoire de la pièce), sarcophage légendaire ×1,8, filtres de la tombe, sauvegarde en cours de promenade ou de visite et reprise identique, enregistrements corrompus refusés, migration 617 et refus en dessous de 618.
- Les fichiers de loisirs existants (`recreation`, `core-recreation-394`, `joy-tables-354`, `view-art-366`, `telescope-396`, `recreation-chess`, `recreation-demo-v122`, `rws-recreation-jobs`, `social-recreation-v124`, `television-recreation-v208`, `foundations300-projection-and-idlejoy300`) et `rules-page` passent.

## Restes signalés

- **Bonhomme de neige (`BuildSnowman`)** : absent. Il demande une structure « bonhomme de neige » (fonte par `CompMelter`, tuiles de neige, modèle 3D, bâtiment démolissable, sauvegarde) trop grosse pour ce lot ; Core ne l’offre qu’avec au moins 200 de profondeur de neige cumulée sur la carte (`snowGrid.TotalDepth`), à un colon capable de construire, en plein air agréable, sur une case de plus de 0,5 de neige à 12 cases d’un autre bonhomme. Le jeu a déjà la neige (`snow-rules.ts`, `snow-clearing.ts`), mais pas ce bâtiment éphémère. À reprendre dans un lot à part.
- **Régions** : la promenade tire son départ dans un bloc de 12 cases, pas dans la région de Core ; un colon enfermé dans une grande cour peut ne rien trouver et tirer un autre loisir.
- **Méditation et prière** : propres à Royauté et Idéologie.
- **Fureur des mécanoïdes, cocon dérangé, errance psychotique courte** : sans déclencheur sans extension.
