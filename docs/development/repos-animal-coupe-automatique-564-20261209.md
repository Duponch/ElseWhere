# Sauvetage par un animal dressé, repos des animaux et coupe automatique complète — schémas 563 et 564 (9 décembre 2026)

Deux lots livrés ensemble. Le premier corrige quatre défauts trouvés en rejouant la partie de référence Yes sur 160 000 ticks, validée toutes les 300 ticks : trois rendaient la partie impossible à sauvegarder. Le second termine la coupe automatique de RimWorld pour l’éolienne et l’enclos, dont les deux limites notées au [schéma 562](coupe-eolienne-562-20261209.md) et deux écarts trouvés en les corrigeant.

## Schéma 563 — ce qui change pour le jeu

### Un animal dressé au sauvetage ne garde plus son propre repos

Un animal qui marchait vers sa couche pouvait décider de porter secours à un blessé et repartir avec, tout en restant inscrit « en route vers sa couche » : la sauvegarde refusait cet état (« Invalid animal rest position or route »). Dans RimWorld, commencer une tâche met fin à la tâche de repos (`Pawn_JobTracker.StartJob`), et le moment où un animal peut changer d’avis est précis :

- pendant le trajet vers la couche (`Toils_Bed.GotoBed`), aucune autre tâche n’est examinée ;
- une fois couché, l’animal réexamine ses tâches une fois toutes les 211 ticks Core (`Toils_LayDown`, `IsHashIntervalTick(211)`), et le sauvetage passe alors devant le sommeil (`JobGiver_RescueNearby` est placé au-dessus des besoins dans l’arbre de décision `Animal`).

Elsewhere applique ces deux règles à partir du schéma 563, et à toute version le sauveteur quitte son propre repos quand il part.

### Un animal porté par un animal se sauvegarde

Le blessé porté partage le déplacement de son porteur. Quand le blessé est un animal, le contrôle de sauvegarde jugeait ce déplacement comme s’il était le sien (vitesse d’un labrador sur une cane : « Invalid wildlife motion »). Il accepte maintenant un déplacement identique à celui du porteur pendant le portage, comme il le faisait déjà pour une personne portée. Aucun changement de règle.

### Un animal couché garde sa place quand un autre passe

Un animal couché perdait sa couche dès qu’un autre animal traversait sa case. Sur Yes, une cane à terre dans l’étable était délogée par chaque bison de passage puis de nouveau secourue par le labrador : trois fois en 500 ticks. Dans RimWorld, une couche se traverse et un passant ne met jamais fin au repos. À partir du schéma 563, l’animal couché sur sa place la garde ; l’exception existait déjà pour une personne de passage.

### Nourrir un animal alité : la tâche demande, les mains portent

Un colon qui portait 80 foins à un thrumbo affamé rendait la sauvegarde invalide. Deux écarts se cachaient là :

- le contrôle plafonnait la quantité demandée à 75, alors que RimWorld ne limite la demande que par `maxNumToIngestAtOnce` (`FoodUtility.WillIngestStackCountOf`), que le foin ne définit pas : la tâche peut demander 80 foins ;
- mais dans RimWorld le soigneur ne prend que ce que ses mains tiennent (`Toils_Ingest.PickupIngestible` → `Pawn_CarryTracker.TryStartCarry`, capacité de portage de 75 pour un adulte valide), et l’animal mange ce qui a été porté. Elsewhere prenait les 80.

À partir du schéma 563, la prise est bornée par la capacité de portage du soigneur (`carryStackLimit379`, déjà utilisée pour le transport) : le thrumbo reçoit 75 foins, le reste de la pile reste au sol. Le contrôle accepte la quantité demandée jusqu’à la plus grande prise permise par un aliment (200), pour le repas porté par un soigneur comme pour celui qu’un animal va chercher lui-même, sans portage ; la quantité exacte reste vérifiée contre l’aliment.

## Schéma 564 — la coupe automatique de RimWorld, entière

`CompAutoCut` sert à l’éolienne (`CompAutoCutWindTurbine`) et au marqueur d’enclos (`CompAnimalPenMarker`). Elsewhere partage maintenant une seule règle (`src/sim/auto-cut-564.ts`).

- **Les plantes proposées sont celles de la carte.** Le filtre fixe de Core est « les plantes sauvages de cette carte (`WildPlantSpawner.AllWildPlants` : celles du biome et les plantes de grotte) autorisées à la coupe automatique, plus les souches ». Elsewhere prenait tout le catalogue. Une forêt tempérée propose 15 plantes, un désert extrême 10. Racine de soin, ambroisie et tinctoria (`allowAutoCut` faux) ne sont jamais proposées.
- **Le réglage par défaut est celui de RimWorld, carte par carte.** Éolienne : les plantes de la carte qui bloquent le vent. Enclos : celles que les animaux ne broutent pas, et les souches. Sur la carte de Yes le calcul donne exactement ce que RimWorld a enregistré : champignon arborescent, chêne et peuplier pour l’éolienne ; les mêmes, le bryolux et les trois souches pour l’enclos.
- **Chaque bâtiment possède sa copie du filtre**, prise à son apparition (`PostSpawnSetup`) et enregistrée avec lui. L’import reprend toujours le filtre de la sauvegarde.
- **« Plante cultivée » est la définition de Core** (`Plant.DeliberatelyCultivated`) : une plante dans une zone de culture réglée sur cette plante, ou dans un bac hydroponique. Elsewhere épargnait toute plante semée un jour par un colon : un arbre semé dont la zone a été supprimée, ou changée de culture, est maintenant coupé comme dans RimWorld.
- **L’ordre posé est « couper »** (`DesignationDefOf.CutPlant`), pour les arbres aussi. Elsewhere posait « abattre », qui refuse les jeunes pousses : elles restaient dans le couloir du vent.
- **Cadence de l’enclos** : le marqueur est examiné une fois toutes les 2 000 ticks Core à sa propre phase (`tickerType` Long), au lieu de tous les enclos ensemble toutes les 2 500.
- **En jeu** (`ITab_WindTurbineAutoCut`, `ITab_PenAutoCut`) : la fiche de l’éolienne et celle du marqueur d’enclos ont une ligne « Plantes à couper » qui ouvre la liste des plantes de la carte, avec « Tout autoriser », « Tout interdire » et **« Couper maintenant »**, qui désigne tout de suite les plantes choisies même si la coupe automatique est désactivée. Pour un enclos ouvert, le bouton est grisé et la page le dit, comme le message rouge de Core.

## Sauvegarde

Aucun champ nouveau. `allowed562` (éolienne) et `cut407.allowed` (enclos) existaient ; ils sont désormais écrits pour chaque bâtiment au premier examen. Les sauvegardes 562 et 563 sont validées puis migrées par leur seul numéro ; les règles d’avant restent celles des versions antérieures.

## Adaptations et limites

- La case de recherche rapide de la fenêtre de Core n’est pas reprise : la liste fait 10 à 19 lignes.
- Une carte préparée sans planète générée (anciens départs, scénarios de test) n’a pas de grottes dans son générateur : ses plantes de grotte ne sont pas proposées.
- L’arbre ancien sans espèce enregistrée (parties très anciennes) est toujours coupé sauf s’il est cultivé : il tient lieu des arbres sauvages que les deux filtres par défaut coupent.

## Contrôles

- `tests/animal-rest-rescue-563.test.ts` (4 cas) : chaque tick d’un animal porté se sauvegarde et se recharge à l’identique ; aucun sauvetage pendant le trajet vers la couche, départ au plus 22 ticks après s’être couché, repos du sauveteur terminé ; l’animal couché garde sa place sous un passant, et la règle d’avant 563 est conservée ; un thrumbo affamé pour qui la tâche demande plus de 75 foins en reçoit 75, le reste de la pile reste au sol, chaque tick se sauvegarde, migration 562 par le seul numéro.
- `tests/auto-cut-564.test.ts` (6 cas) : filtres par biome et défauts égaux à ceux de Yes ; copie du défaut, arbres et jeunes pousses coupés, arbre épargné seulement dans une zone réglée sur lui ; commandes du filtre (plantes étrangères à la carte, doublons et listes vides refusés) et « couper maintenant » interrupteur éteint ; cadence et copie du marqueur d’enclos ; enclos ouvert refusé ; migrations 562 et 563.
- `tests/wind-auto-cut-562.test.ts` et `tests/animal-policies-407.test.ts` alignés sur la règle de Core (ordre « couper », arbre semé hors zone coupé, phase du marqueur), la règle du schéma 562 restant vérifiée sur un monde de cette version.
- Yes convertie au schéma 564 : 0 erreur de validation, rechargement identique, 178 lignes d’écart inchangées ; filtres de l’éolienne et de l’enclos repris tels quels.
- `tests/native-auto-cut-ui-564.test.ts` (2 cas) : la page de l’éolienne et celle de l’enclos, avec les vraies commandes sur un vrai monde (liste des plantes de la carte, bascule, compteur, « Tout autoriser », « Tout interdire », « Couper maintenant » interrupteur éteint, enclos ouvert puis fermé).
- Vrai client (Chromium, WebGPU, colonie de démonstration Les Aulnes) : fiche de l’éolienne, page ouverte, bascule de l’herbe (« 3 sur 9 » dans la page et sur la vignette), « Tout autoriser » (« 9 sur 9 », bouton grisé), info-bulle de « Couper maintenant », retour ; aucune erreur dans la console. Le couloir de cette éolienne ne contient aucune plante : l’effet de « Couper maintenant » est prouvé par les tests, pas à l’écran.
- Voisins : 72 fichiers, 807 cas verts (un dépassement de minuteur de 30 s sous charge, vert seul) ; puis 11 fichiers et 76 cas après les dernières retouches.
- Yes rejouée sur le nouveau code, depuis les états enregistrés du rejeu précédent : ticks 112 913 à 113 700 validés toutes les 10 ticks (zone des deux premiers défauts, aucune erreur ; la cane à terre est portée une fois et garde sa couche) ; l’état fautif du tick 197 100 se recharge, puis 800 ticks validés toutes les 50 ticks sans erreur ; ticks 108 000 à 150 000 validés toutes les 100 à 300 ticks sans erreur, 13 colons (49 ms par tick). Le rejeu d’avant ce lot, mené jusqu’au tick 270 000, n’a signalé aucun autre état fautif que les trois corrigés ici.
- Garde de performances (Yes, Worker réel, A B B A, un rejeu de Yes tournait à côté) : ×1 57,18 → 56,32 ms par macro-tick (−1,5 %), ×6 37,69 → 36,82 ms (−2,3 %), verdict « ok ».
