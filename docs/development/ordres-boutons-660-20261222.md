# Ordres au clic droit et boutons groupés des bâtiments (schéma 660)

Lot du 22 décembre 2026. Référence : RimWorld Core 1.6.4871.

## But

Dans RimWorld, un clic droit avec un colon propose « Prioriser » pour presque tout travail de la case visée, et la sélection de plusieurs bâtiments réunit leurs boutons communs. Ce sont les deux gestes les plus fréquents du jeu ; Elsewhere ne les offrait que pour une partie des travaux et des bâtiments.

## Ce qui change pour le jeu

- **« Prioriser » au clic droit** pour 33 donneurs de travail de plus :
  - personnes : opérer un patient, apprivoiser une personne sauvage ;
  - bêtes : soigner, nourrir, opérer, traire, tondre, dresser, mener à l’enclos ou au poste, changer d’enclos, relâcher ;
  - prisonniers : parler, apporter un repas, mener à un lit, libérer, exécuter ;
  - bâtiments : ouvrir, vider le combustible, combler un cratère, forer, scanner, remplir une trémie, remplir ou vider un tonneau, vider une boîte à œufs, peindre et retirer la peinture ;
  - entretien : nettoyer une saleté, déneiger, regrouper une pile.
- **« Enterrer »** apparaît aussi dans ce menu, sur un corps.
- **« Nettoyer cette pièce »**, avec le rôle de la pièce, même si le nettoyage est désactivé dans Travail.
- **Un refus dit pourquoi** : incapable, travail désactivé, interdit, hors de la zone, aucun chemin, objet manquant, déjà en cours. Si un autre colon tient la cible, l’ordre reste possible et indique « réservé par » suivi de son nom ; le donner lui retire la cible.
- **Un ordre se poursuit** pour les soins, les opérations, le dressage et la conduite à l’enclos : le colon continue sur la même cible jusqu’à la fin du travail, douze heures au plus.
- **Un colon mobilisé** peut réparer un bâtiment endommagé et actionner un interrupteur demandé ; il reste mobilisé ensuite.
- **Boutons de plusieurs bâtiments** : lits (médical, prison), portes tenues ouvertes, chauffages et climatiseurs (−10, −1, 21 °C, +1, +10), ravitaillement automatique, points de rencontre, tourelles et mortiers (cesser le feu, réarmement automatique, annuler la cible, retirer l’obus), pièges et diffuseurs à reconstruire, éoliennes, reconnexion électrique, services demandés, désinstallation, interdiction des objets, zones de culture. Une plante, une fleur, un minerai ou un niveau de carburant se choisit une fois pour tous.
- **Une facture ou des réglages de réserve se collent** sur tous les bâtiments choisis.
- **Lit double, lit royal, tapis de couchage double et couchage double au sol en lit médical ou de prison.** Deux patients y sont soignés et opérés, deux prisonniers y dorment. Le changement de rôle retire les propriétaires. Un lit double n’empêche plus une pièce de devenir une prison.
- **Reconnecter un appareil** à un autre réseau électrique proche ; des clics répétés passent d’un réseau à l’autre.
- **Retirer l’obus** d’un mortier.
- **Charge du bouclier** : une jauge « Bouclier 55 / 110 » dans le panneau du colon choisi qui porte une ceinture bouclier.

## Règles reprises de Core

- **Ordre et refus** (`FloatMenuOptionProvider_WorkGivers.GetWorkGiverOption`) : types de travail par priorité naturelle, puis donneurs par `priorityInType` ; un donneur sans travail sur la case ne dit rien ; deux libellés identiques ne font qu’une ligne. Priorité 0 refuse l’ordre. La recherche est toujours refusée.
- **Chemin commun** : une commande `order-work-660` porte le donneur et sa cible. Chaque donneur est décrit par son libellé, sa raison de refus et la proposition que le planificateur emploie déjà. Seule la case visée est lue, au clic, dans le Worker.
- **Suite d’un ordre** (`WorkGiverDef.prioritizeSustains`, `PriorityWork`) : expiration à 30 000 ticks de Core.
- **Pièce à nettoyer** (`FloatMenuOptionProvider_CleanRoom`) : colon non mobilisé, saletés de la zone domestique, sans l’attente de 600 ticks du nettoyage ordinaire, ligne en fin de menu.
- **Réparation mobilisée** (`FloatMenuOptionProvider_DraftedRepair`) : ni le tableau Travail ni la zone domestique ne comptent ; il faut pouvoir construire. Gestes de `JobDriver_Repair` : 80 ticks de mise en place, puis un point de vie tous les 20 de travail.
- **Boutons** (`GizmoGridDrawer`, `Command.GroupsWith`, `Command_Toggle.activateIfAmbiguous`) : même nom, même icône et même touche se confondent ; si les états diffèrent, le premier clic n’active que les inactifs. Un clic envoie une seule commande, `gizmo-group-660`, limitée aux boutons des choses (1 024 parties au plus). Un bâtiment qui refuse est passé.
- **Rôle des lits** (`Building_Bed.Medical`, `ForOwnerType`, `SetBedOwnerTypeByInterface`, `Room.Notify_RoomShapeChanged`) : propriétaires retirés, pièce entière convertie, confirmation avec les noms quand d’autres lits perdent leur propriétaire. `RestUtility.CanUseBedNow` et `BedOwnerWillShare` : un prisonnier prend toute place libre, un lit médical n’a pas de propriétaire.
- **Électricité** (`CompPower.TryManualReconnect`) : le transmetteur le plus proche hors du réseau actuel et des réseaux déjà essayés.
- **Mortier** (`Building_TurretGun.ExtractShell`) : obus posé à côté du mortier.
- **Bouclier** (`Gizmo_EnergyShieldStatus`) : énergie et maximum multipliés par cent, sans décimale ; colon seul sélectionné.

## Sauvegarde

- Schéma 660, champs d’une personne : `workOrder660` (donneur, tâche, cible, dates de l’ordre) et `draftedWork660` (réparation ou interrupteur d’un colon mobilisé), plus les ordres `order-work-660` dans la file. Refusés avant 660, retirés par `asOldSchema`.
- Avant 660, `medical` et `prisoner` sur un lit double restent refusés, comme une place de lit double dans une capture, une arrestation ou une escorte.
- Une partie RimWorld importée garde le rôle médical ou de prison de ses lits doubles ; il était perdu.

## Écarts restants

- **Charger un objet sur une bête de somme** (`FloatMenuOptionProvider_LoadOntoPackAnimal`) : absent. Une bête n’a pas d’inventaire dans Elsewhere. Trop gros pour ce lot.
- **Porter une personne hors de la carte** (`FloatMenuOptionProvider_CarryPawnToExit`) : absent. Personne ne quitte seul une carte temporaire dans Elsewhere. Trop gros pour ce lot.
- Mettre un travail à zéro pendant un ordre libère le colon ; Core lui laisse finir.
- La cible d’un ordre en file chez un autre colon est refusée ; Core la lui retire. Les anciens ordres de construction refusent aussi une cible réservée.
- Un ordre qui se poursuit s’arrête dès qu’un autre ordre attend en file.
- Lit double rendu civil avec deux patients à terre : un seul garde sa place.
- Un visiteur n’est pas admis dans un lit double civil.
- Température : pas de copier-coller, Core n’en a pas non plus.

## Contrôles

- `tests/work-orders-660.test.ts` (14), `tests/gizmo-groups-660.test.ts` (9), `tests/double-bed-roles-660.test.ts` (6) : ordres réels, refus, réservation prise, reprise identique, refus sous 660.
- Contrats réécrits d’après Core dans `mortar-man-649`, `native-inspector-close-material-group325`, `double-bed-core-v313`, `double-bed-services-v313` et `furniture-c-363`.
- Suites touchées : ordres, bêtes, prisonniers, lits, secours, opérations, import, fenêtres natives, puis `migration-final-validation`.

## Limites

- Rien n’a été vu à l’écran : menu, boutons groupés, jauge du bouclier, personnes à la seconde place d’un lit médical.
- Coût du menu non mesuré sur une grande colonie.
