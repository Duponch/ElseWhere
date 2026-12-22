# Inventaire personnel des colons comme Core

Lot du 22 décembre 2026 (session principale), schéma 657 (champs ajoutés avant la première publication de ce schéma, donc sans nouveau numéro). Référence : RimWorld 1.6.4871, `JobGiver_PackFood`, `JobGiver_TakeForInventoryStock`, `JobGiver_MoveDrugsToInventory`, `JobGiver_DropUnusedInventory`, `FloatMenuOptionProvider_PickUpItem`, `ITab_Pawn_Gear`, `HealthAIUtility.FindBestMedicine`, `FloatMenuOptionProvider_DraftedTend`, `FloatMenuOptionProvider_Trade`, `PawnUtility.CanTakeDrug`.

## Ce qui change en jeu

- **Repas emporté.** Un colon sans tâche dont la faim dépasse 60 % prend un repas préparé à 20 cases au plus, si les réserves contiennent au moins 1,5 de nutrition par colon. Il le mange là où il se trouve quand il a faim, sans revenir à la cuisine.
- **Médicaments gardés sur soi.** Colonne « Réserve » dans Affectation : type de médicament et quantité de 0 à 3. Le colon va les chercher, puis revérifie toutes les 2 h 24 à 3 h 36 quand il n'y en a plus.
- **Drogues gardées sur soi.** Le réglage « Quantité dans l'inventaire » d'une politique valait pour la bière et l'ambroisie ; il vaut maintenant pour toutes les drogues.
- **Tri de l'inventaire.** Dans la zone domestique, un colon pose les aliments crus (après 2,5 jours de partie) et les drogues que sa politique ne lui fait pas garder.
- **« Ramasser » au clic droit.** Un, tout, ou une quantité choisie au curseur, dans la limite de ce que la personne peut porter ; sur la carte de la colonie, seulement les médicaments et les drogues, trois de chaque groupe au plus.
- **Onglet Équipement.** Boutons « Poser » et « Consommer » sur chaque objet porté.
- **Soins avec les médicaments portés.** Un médecin utilise d'abord ses propres médicaments, puis le meilleur entre ceux du sol, des autres colons et des animaux de bât de la colonie. Un colon mobilisé qui soigne au clic droit a deux choix : avec ses médicaments, ou « sans médicament ».
- **Marchands au clic droit.** « Commercer avec… » envoie le colon, et la fenêtre d'échange s'ouvre à son arrivée. « Congédier la caravane commerciale » la fait repartir avant la fin de sa halte.
- **Abstinents.** Un colon abstinent refuse l'ordre de consommer une drogue non médicale. L'ordre passait.

## Sauvegarde

Champ facultatif `personalStock657` d'une personne, action `stock657` d'une tâche d'équipement, `useMedicine` d'un soin mobilisé, `dismiss657` d'un ordre de commerce. Refusés strictement avant 657.

## Fichiers

Nouveaux : `personal-stock-657.ts`, `carried-medicine-657.ts`, `travel-hold-657.ts`, `drug-category-657.ts`, `player-home-map.ts`. Modifiés : `medicine-logistics.ts`, `tending.ts`, `animal-care.ts`, `drafted-tending.ts` et leurs contrôles de sauvegarde ; `consuming.ts` ; `visitors.ts`, `trade-contact.ts` ; `gesture-options-633.ts` ; affichage dans `native-panels.ts`, `native-inspector.ts`, `native-orders.ts`, `native-local-trade.ts`.

## Limites

- Les opérations chirurgicales prennent encore leurs médicaments au sol seulement, comme les ingrédients de Core.
- Les livres emportés pour lire en route et les objets des autres extensions ne sont pas concernés.
- Bière et ambroisie gardent leur propre recherche, limitée aux moments de loisir.
- Pas encore vu à l'écran.

## Tests

`tests/personal-stock-657.test.ts` (10 cas), `tests/carried-medicine-657.test.ts` (5), `tests/trader-dismiss-657.test.ts` (2) ; 111 fichiers voisins : 960 tests réussis sur 961. Le seul échec venait d’un décor de cuisine où le cuisinier emporte désormais un repas de la production comptée, comme dans Core ; le décor lui donne le régime « Rien ».

Trouvé en passant : une personne à terre qui rampait (schéma 649) gardait cet état en quittant la carte, ce qui empêchait la sauvegarde ; corrigé pour les caravanes, capsules, caissons et cartes fermées.
