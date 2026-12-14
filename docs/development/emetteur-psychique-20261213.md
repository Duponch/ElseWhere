# Fragment à émission psychique comme Core (13 décembre 2026, sans schéma)

La chute d’une pièce de vaisseau émettrice psychique (`PsychicEmanatorShipPartCrash`) passait pour absente : `python scripts/core-coverage.py --missing IncidentDef` la cherche par son nom, que le code ne citait pas. L’incident existe en fait depuis le [schéma 462](codex-import42-20261203.md), sous l’identifiant `psychic-ship-part` des grosses menaces, avec sa sœur défoliatrice : chute, mécanoïdes dormants, réveil, destruction, butin, lettres, onde par sexe et par niveau, impulsions sur les animaux, import RimWorld, rendu et fiche. Ce lot relit le tout contre le code de Core, corrige les écarts trouvés et nomme les définitions de Core dans le code (`CRASHED_SHIP_CORE_DEFS_462`), ce qui les compte enfin dans la couverture.

## Ce que fait Core (1.6.4871)

Classes lues : `IncidentWorker_CrashedShipPart`, `IncidentWorker.TryExecute`, `CompCauseGameCondition`, `CompCauseGameCondition_PsychicEmanation`, `CompProperties_CausesGameCondition_PsychicEmanation`, `GameCondition_PsychicEmanation`, `GameConditionManager.GetHighestPsychicDroneLevelFor`, `ThoughtWorker_PsychicDrone`, `CompAnimalInsanityPulser`, `MentalStateHandler.TryStartMentalState`, `MentalState_Manhunter`, `JobGiver_Manhunter`, `LordJob_SleepThenMechanoidsDefend`. Données : `Incidents_Map_Threats.xml`, `Buildings_Exotic.xml` (`CrashedShipPartBase`, `PsychicDronerShipPart`, `PsychicDroner`), `GameConditions_Misc.xml`, `IncidentCategoryDefs.xml`, `Tales_Incident.xml`.

- **Incident.** Grosse menace de poids 2 (sans Royalty), 400 points au moins, 15 jours entre deux chutes de fragment des deux sortes (`refireCheckTags` partagés), refusée si un fragment de la même définition est sur la carte. Points des défenseurs : `max(points × 0,9 ; 300)`. Ordre des tirages : case, groupe de mécanoïdes, sexe de l’émetteur (`Rand.Bool` à la fabrication du bâtiment), cases des capsules. Lettre de menace mineure, puis récit `ShipPartCrash` sur un colon libre présent sur la carte (`RandomElementWithFallback`).
- **Onde.** `CompCauseGameCondition_PsychicEmanation` garde sur la carte, tant que le fragment existe, la condition `PsychicDroner` : niveau initial faible (`droneLevel` 2), +1 cran toutes les 150 000 ticks de Core jusqu’à extrême, avec une lettre à chaque montée. L’humeur suit `ThoughtWorker_PsychicDrone` : le plus haut niveau des conditions psychiques du sexe de la personne sur sa carte (l’onde du fragment l’emporte sur un apaisement).
- **Impulsions.** `CompAnimalInsanityPulser` : premier délai tiré à l’apparition, puis 60 000 à 150 000 ticks ; chaque animal présent sur la carte à 25 cases ou moins, apprivoisé ou non, essaie l’état `Manhunter` ordinaire, ni forcé ni réveillé de force : `TryStartMentalState` refuse un animal endormi. Le manhunter ordinaire chasse les personnes (et les mécanoïdes), pas les autres animaux. Un message si au moins un animal est touché.
- **Fin.** À la destruction, `CompCauseGameCondition.PostDestroy` envoie le message « … a été détruit » ; la condition s’éteint 300 ticks plus tard (`TransitionTicks`).
- **Liste des conditions.** La condition s’affiche « émetteur psychique : niveau (sexe) », avec sa date de début, sa durée et un saut vers sa source.

## Ce qui change pour le joueur

- Une impulsion du fragment rend les animaux proches **fous furieux comme une meute ordinaire** : ils chassent les colons et les visiteurs, au lieu de la rage psychique d’une lance qui attaquait tout ce qui bouge, animaux compris. Les animaux apprivoisés de la colonie sont touchés comme dans Core ; **un animal endormi ne l’est pas**.
- L’onde du fragment apparaît dans la **liste des conditions de la carte** (« Émetteur psychique : faible (hommes) », depuis combien de temps) et dans le libellé de la météo ; un clic sur l’alerte sélectionne le fragment. Le niveau affiché monte avec l’onde et disparaît à la destruction.
- La destruction du fragment est annoncée dans le journal : son émission cesse.
- La chute d’un fragment, défoliateur ou psychique, entre dans l’histoire de la colonie (récit `ShipPartCrash`, utilisable par les œuvres d’art), sur un colon libre tiré au hasard.

## Ce qui est fait

- `src/sim/crashed-ship-effects-462.ts` : impulsion par l’état `Manhunter` ordinaire ; un animal apprivoisé porte la marque `medical417` déjà sauvegardée (manhunter qui ne vient pas d’une blessure, seule forme qu’un animal apprivoisé peut tenir) ; animal endormi ou en cryptosommeil de vaisseau écarté.
- `src/sim/crashed-ship-state-462.ts` : `CRASHED_SHIP_CORE_DEFS_462` (incident, bâtiment et condition de Core de chaque sorte) et `crashedShipDroneConditions462`, la condition de chaque émetteur debout, lue dans l’instantané confirmé (le parcours ne se fait qu’après une première chute, comme le rendu).
- `src/sim/crashed-ship-runtime-462.ts` : récit `ShipPartCrash` après la lettre, tiré du flux de l’incident (à partir du schéma 580, comme l’infestation) ; message de destruction de l’émetteur.
- `src/ui/weather-inspection.ts`, `src/ui3d/native-domain-alerts.ts` : condition `psychic-ship` dans la liste et le libellé de la météo ; alerte ciblant le fragment.
- Aucun format de sauvegarde ne change : pas de schéma. Le changement de comportement vaut aussi pour les parties en cours.

## Ce qui reste différent

- **Défenseurs non représentables.** Elsewhere ne connaît que le scythe, le lancier, le piquier et le mille-pattes lance-flammes. Quand le tirage du groupe de Core choisit un mille-pattes blaster, un mille-pattes mitrailleur ou une termite (fréquent au-delà de quelques centaines de points), la chute est suspendue avec un message, au lieu de changer le type tiré. Gros écart, signalé à Saf : il touche aussi les raids mécanoïdes.
- L’onde cesse à l’instant de la destruction, sans les 300 ticks de transition de Core (sans effet notable sur l’humeur).
- Le choix de la case de chute adapte `FindRaidDropCenterDistant` et `FindSiegePositionFrom` à la navigation locale ; les tirages suivent le flux du conteur et le flux de santé de la carte, pas le flux global de Core.
- Le récit de catégorie `MajorThreat` que Core enregistre pour toute grosse menace n’est enregistré par aucune grosse menace d’Elsewhere (écart commun, hors de ce lot).
- Pas de son (impulsion psychique, ambiance du fragment) ni de secousse de caméra.

## Vérification

- `tests/psychic-ship-emanator.test.ts` : définitions de Core nommées ; impulsion sur un animal sauvage à 25 cases et un animal apprivoisé (manhunter ordinaire, marque `medical417`), animal endormi et animal à plus de 25 cases épargnés, délai suivant entre 60 000 et 150 000 ticks, message ; condition listée avec niveau, sexe et cible, montée de niveau, alerte qui cible le fragment, disparition et message à la destruction ; récit `ShipPartCrash` sur le colon après une vraie chute ; `validateWorld` vide et aller-retour de sauvegarde.
- `tests/crashed-ship-parts-462.test.ts` : douze tests verts ; « migrates a prior empty arena by number only » dépasse son minuteur de 30 s (65 s seul, machine chargée par la régression quotidienne), sans lien avec ce lot qui ne touche ni la sauvegarde ni la migration.
- `tests/native-domain-alerts-v476.test.ts`, `tests/inspection-weather-v265.test.ts` verts ; `tests/mood-pool-350.test.ts`, `tests/toxic-fallout-readers-v481.test.ts` et `tests/psychic-gender-356.test.ts` relancés.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
