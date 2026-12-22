# Gestion de la colonie : reconstruction automatique, piles, factures, recherche tribale (schéma 656)

Lot du 22 décembre 2026, écrit par la session principale. Référence : RimWorld Core 1.6.4871.

## Ce qui change pour le jeu

- **Reconstruction automatique** (`PlaySettings.autoRebuild`, inactive par défaut). Un bâtiment de la colonie, un chantier commencé ou un pont détruit dans la zone domestique laisse un plan identique : même construction, même matériau, même orientation. Les réglages de stockage d’une étagère sont repris. Le bouton est dans la colonne de vue, à côté de l’extension de la zone domestique.
- **Regroupement des piles** (`WorkGiver_Merge`). Quand il n’y a plus rien à ranger, un transporteur porte une pile incomplète sur une autre pile du même objet, au moins aussi grande, de la même réserve.
- **Réserve d’une facture** (`BillStoreModeDefOf.SpecificStockpile`). Les produits d’une facture peuvent aller dans une réserve précise : une zone, une étagère ou un groupe d’étagères liées.
- **Comptage dans une réserve** (`includeGroup`). Une facture « jusqu’à avoir » peut ne compter qu’une réserve.
- **Recherche tribale** (`ResearchProjectDef.CostFactor`). Une tribu paie 1,5 fois un projet médiéval, 2 fois un projet industriel ou spatial. Elle payait jusqu’ici le coût d’une colonie industrielle.

## Règles reprises de Core

- La reconstruction demande : réglage actif, destruction par des dégâts (combat, feu, effondrement ; pas une déconstruction), faction du joueur, recherche terminée, case d’ancrage dans la zone domestique, place libre. Le plan passe par le même contrôle et la même création qu’un ordre du joueur (`appendPlan` dans `engine.ts`).
- Le regroupement est le dernier donneur du travail Transporter. La pile visée doit être au moins aussi grande que la pile portée, ne pas être pleine, ne pas brûler, être accessible et libre de toute réservation. Une même réserve veut dire une zone, un groupe d’étagères liées ou une étagère seule.
- Une facture dont la réserve a disparu dépose ses produits au sol ; une réserve comptée qui a disparu rend le comptage à toute la colonie. Les deux cas affichent un message (`Bill_Production.ValidateSettings`).
- Le choix de comptage n’existe pas pour l’abattage, la taille de pierre, la fonte, la crémation et la destruction, qui n’ont pas un seul produit.
- Une réserve dont les filtres refusent le produit apparaît « incompatible » et ne peut pas être choisie.
- La fenêtre de recherche affiche le coût et l’avancement multipliés par le facteur de la colonie (`CostApparent`, `ProgressApparent`) et une phrase quand le projet dépasse le niveau de la colonie.

## Sauvegarde

- Schéma 656 : `autoRebuild656` sur la campagne (absent : inactif), `store656` et `count656` sur une facture. Refusés avant 656, retirés par `asOldSchema`.
- Le regroupement des piles et le facteur de recherche sont des changements de comportement : ils s’appliquent à toutes les parties. Les points déjà acquis par une tribu sont gardés.
- Une partie RimWorld importée garde son réglage de reconstruction, la réserve de destination et la réserve comptée de ses factures quand la zone ou l’étagère est importée ; sinon le compte rendu le dit.

## Fichiers

`auto-rebuild-656.ts`, `haul-merge-656.ts`, `bill-stores-656.ts`, `research-tech-656.ts` ; branchements dans `engine.ts`, `work-planner.ts`, `production-output.ts`, `cooking-bills.ts`, `apparel-count-278.ts`, `thing-damage.ts`, `roof-frame-256.ts`, `bridge.ts` ; interface dans `native-inspector.ts`, `native-hud.ts`, `native-research.ts`.

## Limites

- Les zones de stockage n’ont pas encore de nom : elles sont numérotées dans l’ordre de leur création.
- L’ancien panneau de factures (`src/ui/bill-controls.ts`) ne propose pas les réserves ; il garde celle d’une facture sans la montrer.
- Le bouton et les listes n’ont pas été vus à l’écran.
