# Schéma 602 — crises extrêmes : incitation à l’évasion et crise d’abattage (13 décembre 2026)

Deux crises extrêmes du tirage de Core manquaient encore après l’effondrement catatonique : le colon qui va libérer un prisonnier et celui qui abat les animaux de la colonie. Elles entrent dans le tirage des crises extrêmes à leur place de Core, après la catatonie et avant la colère meurtrière.

## Ce que fait Core (1.6.4871)

Classes et données lues : `MentalState_Jailbreaker`, `JailbreakerMentalStateUtility.FindPrisoner`, `MentalStateWorker_Jailbreaker`, `JobGiver_InducePrisonerToEscape`, `JobDriver_SingleInteraction`, `Toils_Interpersonal` (`GotoInteractablePosition`, `WaitToBeAbleToInteract`, `Interact`), `InteractionWorker_SparkJailbreak`, `PrisonBreakUtility.StartPrisonBreak`, `MentalStateUtility.TryTransitionToWanderOwnRoom`, `MentalStateHandler.TryStartMentalState` (`transitionSilently`), `MentalState_SlaughterThing`, `MentalState_Slaughterer`, `SlaughtererMentalStateUtility.FindAnimal`, `MentalStateWorker_Slaughterer`, `JobGiver_SlaughterRandomAnimal`, `JobDriver_Slaughter`, `LordJob_PrisonBreak.ValidateAttackTarget`, `MentalStateWorker.StateCanOccur`, `MentalBreakWorker.BreakCanOccur`, `MentalStates_Mood.xml`, `SubTrees_Misc.xml`, `Interactions_Prisoner.xml`.

- **Incitation à l’évasion** (`Jailbreaker`, extrême, fréquence 1, exactement 60 000 ticks, colons seulement, parole requise). La crise ne peut commencer que si un prisonnier de la colonie est à libérer : éveillé, ni à terre, ni en feu, ni en crise, pas déjà en fuite, accessible au contact. Le colon en tire un au hasard, va jusqu’à lui (à trois cases, bien placé pour parler), attend de pouvoir parler (120 ticks après sa dernière interaction), puis le pousse à s’évader : 230 points d’expérience en relations sociales et une révolte de prison qui part de ce prisonnier. Aussitôt, sans lettre ni nouvelle cause, la crise devient une retraite dans sa chambre si le colon a une chambre fermée, sinon une errance triste, sinon elle cesse. Sans prisonnier à libérer, hors de sa tâche, la crise cesse au contrôle suivant (tous les 500 ticks).
- **Crise d’abattage** (`Slaughterer`, extrême, fréquence 0,75, 8 000 à 12 000 ticks, guérison moyenne 0,033 jour, colons seulement). Le colon tire au hasard un animal de la colonie qu’il peut réserver et atteindre, ni en feu ni enragé, et l’abat comme un abattage ordinaire (180 ticks au contact), sans désignation, quels que soient ses réglages de travail. Il attend 3 750 ticks avant le suivant ; le quatrième animal met fin à la crise. Sans animal, hors d’un abattage, elle cesse au contrôle suivant (tous les 600 ticks). Elle ne peut finir avant sa durée maximale qu’après un premier abattage.
- Entre leurs tâches, les deux crises errent dans la colonie ; une faim ou une fatigue extrêmes passent d’abord. Les deux lettres sont des menaces mineures ; la guérison donne la catharsis.
- Les prisonniers en révolte ignorent un colon en incitation à l’évasion, en frénésie alimentaire, en errance triste ou retranché dans sa chambre (`escapingPrisonersIgnore`).

## Ce qui change pour le joueur

- Un colon à bout peut ouvrir la prison : il traverse la colonie, parle au prisonnier, et la révolte commence ; il part ensuite se cacher dans sa chambre. Les évadés ne s’en prennent pas à lui.
- Un autre peut abattre jusqu’à quatre bêtes de la colonie, au plus une par heure et demie de jeu, sans tenir compte des désignations : il faut le surveiller s’il y a des animaux précieux.
- Les deux crises apparaissent dans l’inspection (avec le prisonnier ou l’animal visé), dans les alertes et dans le menu des crises du mode développeur.

## Fichiers

- `src/sim/malicious-breaks.ts` (nouveau) : conditions de départ, tirage du prisonnier et de l’animal, tâches des deux crises, transition silencieuse et contrôles de fin.
- `src/sim/malicious-state.ts` (nouveau) : numéro de schéma, constantes, fin d’un abattage pour la crise, personnes ignorées par les évadés.
- `src/sim/mental-break.ts`, `src/sim/mental-catalog.ts`, `src/sim/mental-state.ts`, `src/sim/mental-breaks-350.ts` : place dans le tirage, durées, forme des deux crises, fin anticipée après un abattage.
- `src/sim/animal-slaughter.ts`, `src/sim/domestic-save.ts`, `src/sim/domestic-reconcile.ts` : l’abattage de la crise ignore désignation, zone et réglages de travail.
- `src/sim/prison-break-behavior.ts` : les évadés ignorent les crises de Core marquées ainsi.
- `src/sim/mental-save.ts`, `src/sim/mental-presentation.ts`, `src/sim/letter-producers-352.ts`, `src/ui/status-alerts.ts`, `src/sim/dev-actions.ts` : validation, inspection, lettres, alertes, mode développeur.

## Sauvegarde

- Deux nouvelles sortes de crise, `jailbreaker` (prisonnier visé, ou rien entre deux tâches) et `slaughterer` (date du dernier abattage et nombre d’animaux abattus, de 0 à 3), refusées sous le schéma 602. L’abattage en cours est la tâche d’abattage ordinaire du colon. Une partie plus ancienne migre par le seul numéro, sans crise rétroactive.

## Écarts restants

- Un colon arrêté (prisonnier de sa propre colonie) n’est jamais tiré : Elsewhere ne le fait pas participer aux révoltes de prison.
- L’interaction « pousser à l’évasion » ne laisse pas de trace dans le journal des interactions ni de bulle ; le délai de parole suit la dernière interaction enregistrée.
- Les autres crises extrêmes de Core restent absentes : retour à l’état sauvage (`RunWild`), abandon de la colonie (`GiveUpExit`), et la crise majeure d’obsession des cadavres (`CorpseObsession`).

## Vérification

- `tests/malicious-breaks.test.ts` : incitation jouée de bout en bout (tirage, marche, révolte, retraite silencieuse, expérience), fin sans prisonnier, crise d’abattage jouée sur deux animaux sans désignation (attente de 3 750 ticks, fin sans animal, catharsis), quatrième abattage, sauvegarde exacte en cours de tâche, ancien schéma refusé et ramené par `asOldSchema`.
- Tests existants rejoués : crises mentales, tirage des crises, abattage, révoltes de prison, lettres.
- `npm run test:smoke` ; `tests/migration-final-validation.test.ts` seul.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
