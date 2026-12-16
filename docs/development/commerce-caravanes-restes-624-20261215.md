# Restes du commerce des personnes et des caravanes (schéma 624)

15 décembre 2026, agent du commerce. Référence : RimWorld 1.6.4871 (code décompilé de `tmp/reference-core-1.6-decompiled/`, XML de `Data/Core/Defs`). Ce lot reprend les restes signalés par les lots 605, 615, 616 et 619 : prisonnier vendu qui part à pied, contenu d’un cadavre porté dans le solde de richesse, personne retenue par un site, bannissement depuis une capsule, genres de marchands de Core absents (`TraderKindDef`) et commerce des personnes.

Le schéma 624 reçoit **un seul champ persistant** : `sold624` dans l’état de prisonnier (voir plus bas). Il est refusé strictement sous 624 et `asOldSchema` le retire. Tout le reste du lot est un changement de comportement qui s’applique aussi aux anciennes parties, sauf le tirage des barils renforcés d’un marchand en visite, versionné à 624 parce qu’il ajoute une pile au stock.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Un prisonnier vendu ne disparaît plus d’un coup.** Après la vente, il reste sur la carte (il n’est plus à vendre, il n’est plus un prisonnier de la colonie pour personne), garde ses vêtements et marche jusqu’à la sortie de la carte la plus proche ; il la quitte de là avec eux. Sa fiche de départ garde la raison « vendu ». Personne ne le prend pour un évadé (pas de pensée « un prisonnier s’est évadé ») ni pour un libéré. Les souvenirs de la vente (prisonnier vendu, proche vendu) restent donnés au moment de la vente.
- **Des capsules dont la carte a disparu forment une caravane.** Quand des capsules de transport arrivent sur une case où aucune carte ne se tient plus (un site abandonné entre le départ et l’arrivée) et qu’un colon libre est à bord, ses passagers et leur cargaison forment une caravane sur la case, avec le message correspondant. Avant, les capsules réessayaient sans fin toutes les 30 tics et leurs passagers restaient en l’air.
- **Un marchand ordinaire en visite porte des barils renforcés.** `Visitor_Outlander_Standard` en a de un à quatre ; il les achète et les vend avec le reste de son stock. Les barils étaient déjà dans les caravanes en gros, les comptoirs de Core et les vaisseaux de combat en portent aussi (voir les restes).
- **Le solde de richesse d’une caravane ne change pas** (c’est voulu, voir Core plus bas) ; le contrat est maintenant verrouillé par un test.

## Règles de Core

### Vendre une personne à une caravane (`Pawn_TraderTracker`)

- `GiveSoldThingToTrader` : pour une personne, `Pawn.PreTraded(PlayerSells)` puis `AddPawnToStock` : la personne est posée à la position du marchand si elle n’est pas sur la carte, change pour la faction du marchand, devient de type `Slave`, puis rejoint le `Lord` du marchand (`lord.AddPawn`) et entre dans `soldPrisoners`. Sans `Lord` elle est détruite (erreur de Core).
- `Goods` : un `Chattel` du `Lord` est un bien à vendre sauf s’il est dans `soldPrisoners` (une personne vendue n’est donc pas rachetable). `GiveSoldThingToPlayer` retire une personne de `soldPrisoners`.
- La personne vendue reste ensuite dans le groupe du marchand et repart avec lui quand le `Lord` quitte la carte.

### Richesse d’une caravane (`Caravan.PlayerWealthForStoryteller`)

- Pour chaque personne de la caravane : `WealthWatcher.GetEquipmentApparelAndInventoryWealth` (valeur marchande × quantité de chaque équipement, vêtement porté et objet d’inventaire, **sans descendre** dans un objet) plus la valeur marchande de la personne si elle est de la faction du joueur ; le tout × 0,7. Un cadavre porté compte donc une fois, au prix du cadavre (0,6 × sa boucherie, rien s’il n’est plus frais). Ce que le mort portait n’est pas ajouté. Seuls la richesse de la carte (`WealthWatcher`, récursive) et les candidats d’une exigence (`GetAllThingsRecursively`) descendent dans le cadavre : les deux étaient faits (lots « valeur des cadavres » et 619).

### Capsules arrivées (`TravellingTransporters.Arrived` et `DoArrivalAction`)

- Si l’action d’arrivée n’est plus valide : la première carte située sur la case reçoit les capsules (`LandInSpecificCell`, case de dépose au hasard) ; sinon `TransportersArrivalAction_FormCaravan` si `CanFormCaravanAt` (un propriétaire de caravane possible parmi les passagers et une case franchissable) ; sinon `GiveToCaravan` à une caravane présente sur la case ; sinon aucune action.
- Sans action : chaque personne de la faction du joueur ou de ses prisonniers est bannie (`PawnBanishUtility.Banish(pawn, tile)`), les objets sont abandonnés (`Notify_AbandonedAtTile`), le contenu est détruit ou passé au monde (`ClearAndDestroyContentsOrPassToWorld`), message « capsules arrivées et perdues ».

### Marchands : ce que fait chaque genre de Core (`TraderKindDef`)

Tableau de correspondance, relevé dans `TraderKinds_*.xml` :

| Genre de Core | Dans Elsewhere |
|---|---|
| `Visitor_Outlander_Standard` | `generateVisitorStock` (`trade-stock.ts`) : argent 50 à 250, composants -2 à 5, repas de survie 3 à 6, médicaments 1 à 6, drogues, une arme à distance et un vêtement de 0 à 1, et, depuis 624, les barils renforcés 1 à 4. Absents : techprints (DLC), chocolat et tissu (MultiDef sans fourchette), achat des objets chers et des œuvres d’art déjà traités. |
| `Visitor_Neolithic_Standard` | Absent : il n’y a pas de groupe de visiteurs tribal (`visitors.ts` ne génère que des visiteurs de la faction outlander). Les marchands tribaux existent seulement comme caravanes (`tribe-*`). |
| `Base_Outlander_Standard` | Partiel : le comptoir d’un établissement (`commercial-post-stock.ts`) vend argent, composants, médicaments et luciférium ; le marchand exotique local reprend ses fourchettes d’argent, plasteel, or, uranium, neutroamine et hyperweave. Absents : acier, bois, tissu, produits chimiques, nourriture, drogues, armes, vêtements, obus, barils, esclaves, animaux. |
| `Base_Neolithic_Standard` | Absent : pas d’établissement tribal avec comptoir. |
| `Orbital_CombatSupplier` | Absent : seuls `bulk` (`Orbital_BulkGoods`) et `exotic` (`Orbital_Exotic`) existent (`OrbitalKind`). |
| `Orbital_PirateMerchant` | Absent (esclaves et animaux compris). |

## Ce qui est fait

- `src/sim/pawn-trade-615.ts` (`completePrisonerSale615`) : depuis 624, la personne vendue garde sa place dans `w.pawns` ; son état de prisonnier passe en mode « libération » avec `releasedAt` à la date de la vente et `sold624: true`, son lit est oublié, son chemin et sa décision réinitialisés. Un prisonnier importé d’un `.rws` (`rwsCapture547`) garde l’ancien départ immédiat.
- `src/sim/prisoners.ts` (inchangé) : la marche d’un prisonnier libéré (route vers la sortie la plus proche) sert aussi au prisonnier vendu. `src/sim/prisoner-exit.ts` : à l’arrivée au bord, la fiche de départ porte la raison `sold`, sans `releasedAt`, avec un message propre, et sans pensée d’évasion.
- `src/sim/prisoner-state.ts` et `src/sim/prisoner-save.ts` : champ `sold624?: true`, accepté seulement à partir de 624, avec un mode « libération », une date de libération et un prisonnier non importé.
- `src/sim/transport-pods-409.ts` (`advancePodFlights409`) : une arrivée « atterrir » sans carte sur la case (et sans site enregistré à cet endroit) devient une arrivée « caravane » quand `validPodWorldArrival409` l’accepte, puis suit le chemin normal ; sinon l’arrivée reste inchangée et le vol réessaie.
- `src/sim/trade-stock.ts` et `src/sim/trade-prices.ts` : barils renforcés du marchand ordinaire (tirage sur un flux dérivé pour ne déplacer aucun autre tirage, version 624), et le marchand ordinaire les traite dans les deux sens.
- `tests/scenarios/old-schema.ts` : `sold624` retiré sous 624. `src/rules/domains/world.ts` : règles « Vendre un prisonnier ou un animal », « Valeur d’un cadavre », « Marchands en visite et en orbite » et « Caravanes du joueur » complétées.

## Tests

- `tests/pawn-trade-615.test.ts` : le test de la vente suit maintenant la marche jusqu’à la sortie (fiche « vendu » sans date de libération, vêtements emportés, aucun souvenir d’évasion, plus proposé à la vente en route) ; nouveau test de sauvegarde (identique après rechargement, refus sous 624, projection `asOldSchema` valide, refus d’un mode autre que « libération », deux parties identiques sortent le prisonnier au même tic).
- `tests/commerce-caravanes-restes-624.test.ts` : richesse d’une caravane (cadavre porté compté seul, contenu ignoré, les mêmes biens portés à part comptent), capsules sans carte (caravane formée, sauvegarde et rechargement identiques ; sans colon libre, le vol réessaie), barils de visiteur (1 à 4, rien d’autre ne bouge, fourchette couverte, achat et vente, refus sous 624 et pour un marchand exotique).

## Ce qui reste différent

- **Le prisonnier vendu marche seul.** Il rejoint la sortie la plus proche (et non celle de la caravane) au lieu de devenir un membre du groupe du marchand (`Lord`) ; il ne suit donc pas la caravane et n’en dépend pas. Le faire entrer dans le groupe demande un rôle de bien à vendre dans `VisitorGroup`, un validateur de visiteur capable d’une personne d’une autre faction et son comportement de départ avec les escortes.
- **Capsules sans carte et sans colon libre** : Core bannit les passagers, abandonne les objets et détruit le reste ; ici le vol réessaie toujours. La partie « bannir » demande des personnes du monde construites depuis un vol de capsules, comme `caravan-banish-616.ts` le fait pour un groupe. Autre cas non couvert : une carte présente mais pleine (le vol réessaie, ce qui reste juste).
- **Une personne retenue par un site** (santé, besoins autres que la nourriture, âge) : le jeu de base ne la suspend pas du tout (`SitePart` n’est pas un porteur suspendu ; ses choses sont mises à jour à chaque tic, et seule la nourriture est remise à 80 %). Les faire avancer demande un rythme médical complet pour une personne hors de toute carte (blessures, saignement, infection, mort possible) avec l’horloge « suspendue » du lot 271 ; trop de risques pour ce lot, à reprendre avec une règle claire de non-rétroactivité pour les parties existantes.
- **`Orbital_CombatSupplier` et `Orbital_PirateMerchant`** : un vaisseau de combat (armes à distance 10 à 14, armes de mêlée, obus, armures, barils 5 à 10, drogues) demande que les vaisseaux acceptent des armes et des armures (`orbitalItemRefusal338` les refuse toutes), une réserve d’armures et d’armes de mêlée à vendre, un nouveau genre dans `OrbitalKind`, sa validation et son étiquette dans l’interface ; le marchand pirate demande en plus les esclaves. Le tirage orbital reste à parts égales entre les deux genres représentés.
- **Achat de personnes** (esclaves, `StockGenerator_Slaves`, de 2 à 4 chez les marchands d’esclaves) : Core génère des personnes de toute faction humaine visible, de type esclave, et les vend ; acheter un esclave le fait rejoindre la colonie. Il faut générer ces personnes avec leur identité complète, les garder dans le groupe du marchand comme biens à vendre et les faire passer à la colonie à l’achat. À faire avec le rôle de bien à vendre du premier point.
- **Comptoirs et marchands tribaux de visite** (`Base_Outlander_Standard`, `Base_Neolithic_Standard`, `Visitor_Neolithic_Standard`) : voir le tableau plus haut.
