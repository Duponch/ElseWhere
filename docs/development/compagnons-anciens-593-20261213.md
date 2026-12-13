# Schéma 593 — renard roux et lièvre des neiges : apprivoisement, dressage et baisse comme Core (13 décembre 2026)

Le renard roux et le lièvre des neiges pouvaient être l'animal de départ, mais Elsewhere ne savait ni les apprivoiser, ni les dresser, et leur apprivoisement ne baissait jamais. [Le lot des départs refusés](depart-grottes-20261212.md) l'avait signalé.

## Ce que fait Core 1.6

| | Renard roux (`Fox_Red`) | Lièvre des neiges (`Snowhare`) |
|---|---|---|
| Sauvagerie | 0,75 | 0,75 |
| Compétence Animaux du dresseur | 8 | 8 |
| Dressage possible | Intermédiaire : garde (obéissance) et attaque | Aucun |
| Baisse de l'apprivoisement | un degré tous les 7,5 jours | un degré tous les 7,5 jours |
| Nourriture donnée par le dresseur | viande crue, croquettes | baies, légumes crus, champignons, croquettes |
| Gestation | 10 jours | inchangée |

- **Baisse.** `Pawn_TrainingTracker.TrainingTrackerTickRare` retire un seul degré quand l'échéance est passée, puis repart pour une période entière à partir de l'instant présent. Le compte est suspendu quand l'animal n'est pas sur une carte. La période dépend de la sauvagerie (`TrainableUtility.DegradationPeriodTicks`, de 12 à 6 jours).
- **Message.** Core prévient quand un animal redevient sauvage et quand une aptitude acquise est perdue.

## Ce qui change dans le jeu, à partir de 593

- **Apprivoiser.** Un renard roux ou un lièvre des neiges sauvage se désigne dans **Faune** ou sur sa fiche. Un colon de compétence Animaux 8 lui apporte sa nourriture, comme aux autres espèces.
- **Dresser.** Le renard apprend l'obéissance, puis l'attaque. Le lièvre des neiges n'apprend rien : seul son apprivoisement s'entretient.
- **Entretenir.** Sans entretien, les deux perdent un degré tous les 7,5 jours et redeviennent sauvages à zéro. Cela vaut aussi pour l'animal de départ.
- **Fiche de l'animal.** La ligne « Trainabilité » s'affiche pour toutes les espèces. Le renard a ses lignes de dressage et n'affiche plus d'état d'enclos.

## Autres espèces anciennes

Sept espèces viennent d'un ancien profil. Les cinq autres ont été vérifiées :

- **Cerf, gazelle, mufalo et dromadaire** : rien ne manquait. Ce sont des animaux d'enclos, que Core ne dresse pas et dont l'apprivoisement ne baisse jamais.
- **Lièvre ordinaire** : il se laissait déjà apprivoiser, mais un lièvre venu d'une sauvegarde RimWorld, qui garde son suivi de dressage, ne recevait plus aucune leçon d'entretien. Corrigé.

## Écarts corrigés au passage

- **Une seule perte par échéance.** Un animal en retard de plusieurs périodes perdait plusieurs degrés d'un coup.
- **Période par espèce.** Elle valait 7,5 jours pour toutes les espèces sans suivi de dressage.
- **Animal de départ.** Sa première échéance suit aussi la période de son espèce, jusqu'à 12 jours.
- **Voyage.** L'apprivoisement ne baisse plus en caravane.
- **Messages.** « … est retourné à l'état sauvage. » et « … a oublié « X ». »
- **Nourriture du dresseur.** Les anciennes espèces acceptent tout ce que leur régime admet dans Core (croquettes, champignons crus, viande pour le renard) ; le foin et le houblon sont acceptés en main mais jamais cherchés.
- **Temps de nourrissage.** Il suit la ration entière et la taille de l'animal.
- **Renard.** Gestation de 10 jours, portée d'un à trois petits, et poids de Core dans les points de menace (`combatPower` 45), ceux de la colonie comme ceux d'une caravane (part des animaux ×0,7 depuis le lot 592). Il passe les clôtures pour rejoindre sa compagne.

## Sauvegarde

Aucun champ nouveau. La migration de 592 à 593 change le numéro et deux valeurs :

- **Échéance dépassée.** Un renard ou un lièvre des neiges déjà possédé a une échéance qui n'a jamais compté. Elle repart pour une période entière : sans cela, l'animal perdrait un degré dès l'ouverture.
- **Gestation en cours.** Une renarde pleine garde la même part de sa gestation sur la nouvelle durée.

Rien d'autre n'est donné ni retiré. Une sauvegarde en 592 qui porterait un ordre d'apprivoisement, une leçon ou un suivi de dressage pour ces deux espèces est refusée. Les règles sont gardées par `Number(w.schemaVersion) >= 593` (`SCHEMA_593`).

## Code

`src/sim/legacy-pets-593.ts` (règles), `src/sim/legacy-pets-migration-593.ts` (migration), puis `animal-handling.ts`, les fichiers `animal-training-*.ts`, `domestic-save.ts`, `animal-diet-v256.ts`, `animal-life.ts`, `animal-threat-points-329.ts` et `caravan-threat-points-592.ts`.

## Contrôles

`tests/legacy-pets-593.test.ts` :

- les valeurs de Core des deux espèces ;
- la nourriture et le temps d'une leçon ;
- un renard et un lièvre des neiges sauvages apprivoisés par de vrais déplacements, avec une sauvegarde relue en cours de route ;
- un renard qui apprend l'obéissance, puis l'attaque ;
- l'animal de départ, qui garde son lien et son obéissance ;
- la baisse, une échéance à la fois, jusqu'au retour à l'état sauvage ;
- la migration, et le refus des nouveaux champs dans une sauvegarde en 592 ;
- la caravane, la gestation et la portée du renard ;
- l'échéance de chaque animal de départ possible.

`tests/rws-import-animals.test.ts` importe maintenant un renard roux dressé et un lièvre des neiges apprivoisé.

Une centaine de fichiers voisins ont été joués : animaux, dressage, élevage, caravanes, soins, arrivée en capsule et nouvelles parties.

- **Une vraie régression trouvée et corrigée.** Une nouvelle partie était refusée quand l'animal de départ a une période plus longue que 7,5 jours (un chat, par exemple). La capsule d'arrivée jugeait son échéance avec l'ancienne borne.
- **Minuteurs.** Cinq tests ont dépassé leur minuteur sur la machine chargée : trois migrations anciennes et deux préparations de caravane. Relancés seuls, ils passent.

**Après le report sur le lot 592** (copie de `main` au commit `802a8b0e6`), ces contrôles passent :

- le typage ;
- onze fichiers ciblés : ceux du lot, l'import, les points de menace des caravanes de 592, les tests des lots 590 à 592 et les bornes de schéma ;
- `migration-final-validation`, joué seul.

## Correction après coup : sauvegardes renumérotées dans les tests

Quatre tests renumérotaient sous 593 une partie née au schéma courant. Ils échouaient avec « Invalid domestic animal » ou « Invalid actual initial pet » :

- `prisoner-joiner-gear-580` ;
- `deep-drill-infestation-580` ;
- `escape-ship-419` ;
- `starting-packed-world-514`.

**Cause.** Depuis 593, la première échéance de l'animal de départ suit la période de son espèce : jusqu'à 12 jours pour un chat ou un chien. Une sauvegarde d'avant 593 ne peut pas dépasser 7,5 jours, et sa validation la borne toujours ainsi. Le jeu n'est pas en cause : la projection des tests vers un ancien schéma ne retirait pas cette valeur de 593.

**Correction.** Sous 593, `asOldSchema` (`tests/scenarios/old-schema.ts`) ramène toute échéance au-delà de l'horloge + 7,5 jours à son point de départ + 7,5 jours. Les capsules d'arrivée comptent depuis le tick 0, comme leur validation. Deux de ces tests comparaient, octet par octet, la sauvegarde migrée à la sauvegarde courante. Ils la comparent maintenant à la sauvegarde courante dont seules ces échéances reprennent leur valeur d'avant 593 (`withHistoricalTamenessDeadlines593`).

**Contrôles.** Les quatre tests, `legacy-pets-593` et le typage passent. Les autres fichiers qui renumérotent une nouvelle partie passaient déjà, sauf trois échecs sans rapport avec le lot : deux minuteurs fixés dans leurs fichiers et un point de contrôle de `tmp/` absent de la copie.

## Limites

- **Nom et lien à l'apprivoisement.** Core peut nommer un animal quand on l'apprivoise, et créer un lien avec la personne qui l'apprivoise ou le dresse. Elsewhere ne le fait pour aucune espèce : c'est un lot à part.
- **Nombre d'unités de nourriture.** Elsewhere arrondit la ration au-dessus, Core au plus proche. Une espèce comme la gazelle peut donc manger une unité de plus par leçon.
- **Œufs éclos.** La première échéance d'un petit sorti de l'œuf est à un jour, au lieu d'une période entière.
- **Non faits** : navigateur, garde de performance.

Les trois premières limites sont reprises par [le lot des noms et liens des animaux](liens-animaux-20261213.md).

## Publication

Publié le 13 décembre 2026 avec les lots 590 à 597 : commit `19a6c2659`, déploiement Cloudflare `5152b167`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur le commit `99f94b132` (lot 596) : ×1 −5,3 %, ×6 +4,5 %, verdict « ok » aux deux vitesses avec quatre paires.
