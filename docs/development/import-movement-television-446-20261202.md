# Reprise des mouvements et de la télévision au lit · 446

Référence lue : Core 1.6.4871 installé, `Pawn_PathFollower`, `JobDriver_Open`, `JobDriver_EjectFuel`, `JobDriver_RemoveBuilding`, `JobDriver_WatchBuilding`, `WatchBuildingUtility`, `JoyGiver_InteractBuilding`, `JobGiver_GetJoyInBed`, `Toils_LayDown` et `RestUtility`. Les règles et les lecteurs sont réécrits dans Elsewhere ; aucun code décompilé ni asset n’est repris.

## Données de mouvement conservées

Core enregistre une destination, son mode d’arrivée et un seul pas avec sa case suivante, son coût initial et son coût restant. Les nœuds futurs de `PawnPath` ne sont pas sérialisés. `import-movement.ts` reprend le pas réellement chargé quand il est adjacent, encore admissible et représentable par le moteur humain. Les dates physiques sont déduites des deux coûts et du vrai front Core importé. Le suffixe est recherché depuis cette case suivante. Aucune progression de travail, aucun tirage aléatoire et aucun effet du service ne sont exécutés pendant cette lecture.

Les trajets des services Ouverture et Éjection correspondent au toil 1 ; celui du rebouchage correspond au toil 0. Leurs tâches locales portent zéro travail acquis pendant cette approche. L’ouverture du cryptosommeil conserve son propriétaire d’exécution existant, y compris pendant le trajet. Les toils instantanés ne sont pas exécutés à l’import.

Après admission d’un autre travail, `import-job-movement-446.ts` peut reprendre le pas de recherche, de prospection, de repos et de loisir à place unique. Il exige une destination sauvegardée concordant avec la vraie place locale ou son installation, ainsi que le bon `PathEndMode`. La télévision et les services gardent leurs propres lecteurs. Les deux approches de `HaulToCell` utilisent le `ClosestTouch` observé dans `JobDriver_HaulToCell` et `Toils_Haul`. La source réelle commande l’approche du ramassage et le dépôt admis commande celle de la livraison. Le départ vers un dépôt de remplacement suit la route locale de ce dépôt. `JobDriver_DoBill` utilise `InteractionCell` pour le dernier trajet vers l’établi. La reprise de ce pas exige tous les ingrédients déjà déposés. L’approche des ingrédients et la peinture multi-étapes restent adaptées.

Un pas absent, illisible, devenu impraticable ou situé hors des limites du moteur humain reste une adaptation déclarée. Les services conservent alors l’acteur, la tâche et la destination, avec une route recalculée depuis la case source. Cela ne prétend pas rétablir les nœuds futurs, l’ordre global des décisions ni le PRNG global de Core.

## Télévision depuis le lit

Le `targetC` d’un travail de télévision peut être une chaise ou un lit. Le lecteur distingue les deux au lieu de rejeter toute troisième cible. Un spectateur ordinaire utilise le toil actif 1 ; un spectateur couché utilise le toil actif 2, après la réclamation du lit et le trajet. Le champ optionnel `televisionBedId446` de la tâche de loisir conserve le vrai lit, et `target` conserve sa place de couchage. Il n’existe pas de besoin de sommeil concurrent inventé par l’import.

Le spectateur couché doit satisfaire le rectangle de vision habituel de l’appareil, la direction du lit, la visibilité et la pièce commune. L’ancien lecteur médical omettait le rectangle ; le garde corrigé s’applique à partir du schéma 446, sans réinterpréter un ancien schéma. Les réservations du lit, les cellules de soins, le lit médical et le bonus de guérison reconnaissent le spectateur réellement installé. Une blessure qui le met à terre conserve ce lit. Un impact interrompt cette activité couchée ; le sommeil volontaire suit le seuil Core de 75 % avec son garde de perturbation et de faim.

L’animation réutilise la pose couchée éveillée existante. Les seules adaptations de présentation sont la lecture du lit pour son emplacement, la dépendance de sa géométrie et le masquage de son étiquette quand son propriétaire est couché dedans.

L’horloge de loisir reste celle d’Elsewhere, par dix ticks Core, avec la progression locale de la durée sauvegardée. L’admission native actuelle des loisirs médicaux et le tirage global entre tous les fournisseurs de loisir Core gardent leurs adaptations antérieures ; cette reprise ne prétend pas les remplacer.

## Contrats ciblés

`rws-movement-television-446` couvre les trois services en trajet, la progression nulle avant contact, les relectures strictes, la télévision depuis le lit et depuis sa vraie chaise, les réservations, la santé, le transport des instantanés, l’absence de gain pendant le dernier pas et le passage au sommeil. `rws-single-place-movement-446` couvre les travaux supplémentaires, la concordance obligatoire du but et du mode, les deux phases de transport, le refus du pas d’origine pour le dépôt de remplacement et le trajet final de facture. `television-bed-pose-446` couvre la pose, sa dépendance réelle au lit et l’interruption par impact.
