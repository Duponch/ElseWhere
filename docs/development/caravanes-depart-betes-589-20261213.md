# Schéma 589 — formation des caravanes : départ avec des bêtes, bête occupée, repas contaminés ; attaque d’un mécanoïde sur un animal tué (13 décembre 2026)

Trouvé par le rejeu de la fin de partie de Yes (voie `siege586`). La caravane de la seconde expédition (8 colons, 16 bêtes menées, deux par meneur) restait bloquée en phase de départ : plus de 10 000 ticks sans partir, les meneurs faisant des allers-retours entre la sortie et leurs bêtes.

## Ce que fait Core

`LordJob_FormAndSendCaravan` enchaîne, une fois les biens chargés, l'attente au point de rassemblement, puis `LordToil_PrepareCaravan_CollectAnimals` et `LordToil_PrepareCaravan_Leave`.

- **Rassembler les bêtes.** Les colons encordent les bêtes (`JobDriver_RopeToDestination`, sans limite de nombre pendant cette étape) et les mènent jusqu'au point de sortie, au pas de la plus lente. Les bêtes qui n'ont pas besoin de corde vont attendre au point de sortie (`PrepareCaravan_Wait`).
- **Partir.** Tout le monde reçoit le devoir `TravelOrWait` vers le point de sortie. La caravane part quand chacun, bêtes comprises, se tient à 10 cases ou moins de ce point et peut l'atteindre (`GatherAnimalsAndSlavesForCaravanUtility.CheckArrived`, toutes les 100 ticks).
- **Besoins.** Pendant le départ, `JobGiver_GotoTravelDestination` donne toujours un travail tant que la sortie est atteignable : la marche, ou une attente une décision sur deux (`wanderOnArrival` vaut vrai). Les besoins très urgents ne sont donc pas servis, comme Elsewhere le fait depuis 583.

## Ce qui change dans Elsewhere, à partir de 589

- **Les bêtes vont seules à la sortie.** Une fois les biens chargés, chaque bête menée se rend à l'une des cases libres situées à 2 cases au plus de la case de sortie de son meneur. Son but ne bouge plus : elle calcule son chemin une seule fois.
  - Avant, elle suivait son meneur à 1,5 case et refaisait son chemin à chaque pas de celui-ci. Or le passage des animaux ne permet qu'une recherche de chemin par tick pour toute la carte : avec 16 bêtes, la plupart restaient sur place.
- **Le meneur ne fait plus demi-tour.** Il va à sa case de sortie sans revenir chercher une bête restée à plus de 8 cases.
- **Arrivée comme Core.** La caravane part quand chaque bête menée est arrêtée à 10 cases ou moins de la case de sortie de son meneur, au lieu d'être collée à lui.
- **Ce qui ne change pas.**
  - Les colons partent toujours de leur case de sortie, en bord de carte : la capture du départ l'exige.
  - Une bête portée reste sur son porteur.
- Depuis le point de contrôle de la phase de départ du rejeu (`tmp/lanes/siege586/form/leaving.json`), la caravane de Yes part maintenant après 669 ticks.

## Adaptation déclarée

Core mène les bêtes encordées derrière leur meneur, au pas de la plus lente. Elsewhere les fait marcher seules vers la sortie, où leur meneur les attend. Le résultat est le même : tout le monde est à la sortie avant le départ. Il n'y a ni corde dessinée, ni ordre de marche.

## Bête occupée à la formation

Trouvé par le même rejeu. Elsewhere refusait dans une nouvelle caravane une bête qui transportait un objet, ou dont un colon s’occupait.

- **Core.** `Dialog_FormCaravan` propose toute bête envoyable (`AllSendablePawns`). `CaravanFormingUtility.StartFormingCaravan` interrompt ensuite sa tâche : `EndCurrentJob(InterruptForced)`, et l’objet transporté est posé à côté. La tâche du colon sur cette bête s’arrête d’elle-même : apprivoiser, dresser, traire et tondre échouent dès que la bête forme une caravane (`FailOnNotCasualInterruptible`, `CanCasuallyInteractNow`).
- **Elsewhere, à partir de 589.**
  - **Bête acceptée.** Une bête qui transporte un objet est acceptée, tout comme une bête qu’un colon apprivoise, dont il entretient ou fait le dressage, ou qu’il trait ou tond.
  - **À la formation.** Le transport s’arrête et l’objet est posé au sol. Le colon abandonne sa tâche, comme quand la bête est apprivoisée.
  - **Toujours refusées.** Les autres occupations le restent : nourrir, secourir, chasser, abattre, ou appartenir à un autre groupe.
- **Code.** `src/sim/caravan-busy-animal-589.ts`, `animalFormationReason256` et la boucle de lancement de `group-authority.ts`.

## Repas contaminés

- **Core.** Core ne regarde jamais l’intoxication alimentaire, ni pour proposer et charger (`AllReachableColonyItems`), ni pour compter les jours de vivres (`DaysWorthOfFoodCalculator`).
- **Avant 589.** Elsewhere refusait ces repas à chaque étape de la formation : choix, sources, chargement, vérification pendant la préparation, sauvegarde et bilan de départ.
- **À partir de 589.** Ils sont proposés, chargés, emportés avec leur contamination et comptés dans les vivres. Les manger en route faisait déjà courir le risque d’intoxication.
- **Code.** `src/sim/caravan-contaminated-food-589.ts`, ainsi que les fonctions de provisions et de formation des groupes, qui reçoivent maintenant le numéro de schéma.

## Attaque d’un mécanoïde sur un animal qu’il vient de tuer

Trouvé par le même rejeu, pendant le raid de scythes du site du vaisseau : la sauvegarde devenait invalide (« Mechanoid living target is missing. ») juste après qu’un scythe avait tué un veau au corps à corps.

- **Cause.** Quand un animal mort devient une dépouille, Elsewhere libérait les ordres de mêlée et de tir des colons et des animaux qui le visaient, mais pas ceux des mécanoïdes. L’ordre du scythe visait encore un animal disparu jusqu’à la fin de sa tâche, soit au plus seize ticks ; une sauvegarde tombée dans ce créneau était refusée.
- **Core.** Les tâches d’attaque échouent dès que leur cible disparaît (`FailOnDespawnedOrNull`).
- **Elsewhere, à partir de 589.** La dépouille libère aussi l’ordre de mêlée d’un mécanoïde et son ordre de tir sur cet animal, comme le fait déjà la dépouille d’un mécanoïde (`releaseTargets` de `mechanoid-corpse.ts`). La récupération du coup porté continue ; la validation reste stricte.
- **Contrôle.** Depuis l’état valide juste avant le coup (`tmp/lanes/siege586/e9check/raid-1340951.json`), la partie reste valide 500 ticks avec une validation tous les 10 ticks. Sans la correction, elle devient invalide au tick 1 341 330.

## Sauvegarde

Aucun champ nouveau. Un monde en 588 migre par le seul numéro ; les règles sont gardées par `Number(w.schemaVersion) >= 589` (`SCHEMA_589` de `src/sim/schema-589.ts`).

## Contrôles

`tests/caravan-animals-exit-589.test.ts` :
- le but d'une bête au départ est la sortie, pas son meneur ;
- l'arrivée se juge à 10 cases de la sortie ;
- un meneur avec deux bêtes, un chien et une vache, arrive au bout : la caravane part.

`tests/caravan-formation-busy-food-589.test.ts` :
- une bête occupée est acceptée, puis interrompue au lancement ;
- un repas contaminé est proposé, chargé et compté à partir de 589, et refusé à 588.

La passe groupée couvre aussi :
- la formation, le départ, la nourriture et les drogues des caravanes (566, 583 à 585, 587) ;
- les provisions et le pemmican ;
- la reformation et les capsules de transport ;
- les cadeaux diplomatiques et le combat des mécanoïdes ;
- les captifs dépendants (588) ;
- la plage des schémas.

`migration-final-validation`, lancé seul, est vert (9 sur 9).

Les tests des lots 587 et 588 figeaient leur monde à leur propre numéro comme schéma courant. Ils jouent maintenant au schéma courant.

## Limites

- Le transport interrompu est un état préparé dans le test, pas un vrai transport en cours.
- Traire et tondre passent par le même code que le dressage, qui est testé ; ils ne sont pas testés à part.
- **`gun-work-v101` (« no room for the workpiece »).** Ce test échouait depuis le lot 573, avant celui-ci.
  - **Cause.** Depuis 573, une arme inachevée sans case libre à côté du poste est posée plus loin, dans l’ordre de Core. Le cas « aucune place » n’arrivait donc plus dans ce test.
  - **Correction.** Le test seul a changé : toutes les autres cases deviennent de la roche, et le refus atomique est de nouveau vérifié. Le jeu n’a pas changé.
  - **Écart restant.** Core pose l’objet inachevé sur la case du poste de travail (`Toils_Recipe.MakeUnfinishedThingIfNeeded`), alors qu’Elsewhere le pose à côté.

## Garde de performance

Garde lancée une fois pour les lots 586 à 589 et pour le correctif des départs refusés (`7c057e2a5`, sauvegarde Yes, alternance A B B A avec la référence `49a802332`) :
- à ×1 : 66,45 et 67,94 ms par macro-tick, contre 66,32 et 64,92 pour la référence, soit +2,4 %, dans le bruit de ±4 % ;
- à ×6 : −0,6 % ;
- verdict « ok » aux deux vitesses.

La machine était chargée par le rejeu de Yes, un seul processus. L’alternance compense une charge constante, mais une perte de quelques pour cent pourrait passer inaperçue.

## Publication

Publié le 13 décembre avec les lots 586 à 588 et le correctif des départs refusés (`7ded8bed6`) :
- commit `bf10d672c`, déploiement Cloudflare `613a2d04` ;
- 80 fichiers servis identiques au build (« bad 0 »).
