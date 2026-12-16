# Achat d’esclaves et marchands orbitaux (schéma 626)

15 décembre 2026, agent du commerce. Référence : RimWorld 1.6.4871 (code décompilé de `tmp/reference-core-1.6-decompiled/`, XML de `Data/Core/Defs/TraderKindDefs`). Le lot reprend les restes du lot 624 : l’achat d’esclaves, les deux marchands orbitaux qui manquaient (`Orbital_CombatSupplier`, `Orbital_PirateMerchant`), puis, pour mémoire, les comptoirs et visiteurs tribaux et le prisonnier vendu qui rejoint le groupe du marchand, qui restent à faire (voir « Ce qui reste »).

Le numéro de schéma 626 était déjà réservé (passage neutre dans `serialization.ts`), `bump-schema.mjs` n’a pas été lancé. Le lot ajoute **quatre éléments persistants**, tous refusés strictement sous 626 et retirés par `asOldSchema` (voir « Champs et sauvegarde »).

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Les caravanes d’esclavagistes vendent des esclaves.** La caravane tribale et la caravane étrangère d’esclavagistes arrivent avec 2 à 4 personnes en plus de leur groupe. Elles suivent le marchand de près, ne combattent jamais et repartent avec la caravane. Dans la fenêtre de commerce, chacune est une ligne « Nom · esclave » que l’on achète pour sa valeur marchande × 1,4 × (1 − amélioration du négociateur), sans condition de bonne volonté. L’achat leur fait lâcher, interdits, leur arme et ce qu’elles portent, puis les fait rejoindre la colonie comme colons libres avec leurs vêtements, leurs compétences et leurs traits, et la pensée « libéré de l’esclavage » (+15 d’humeur, 20 jours).
- **Deux marchands orbitaux de plus.** Un vaisseau marchand tiré à l’arrivée peut être « fournisseur militaire orbital » ou « vaisseau d’esclavagistes » en plus du gros et de l’exotique. Le fournisseur militaire vend et rachète armes à distance, armures, obus de mortier et barils renforcés ; le vaisseau d’esclavagistes vend quelques armes et armures, des prothèses, des artefacts, des drogues, de la bière et du chocolat. Le vaisseau d’esclavagistes ne vient pas avant que la colonie ait pris l’intention de population de Core (aucun à l’intention 0, autant que les autres à 1, trois fois plus à 2).
- Les armes à distance, les armures, les obus et les barils s’achètent et se vendent désormais depuis la colonie aux deux nouveaux vaisseaux ; les vaisseaux en gros et exotiques les refusent comme avant.

## Ce que dit Core

### Un joueur sans extension peut acheter des esclaves (preuve)

- `StockGenerator_Slaves.GenerateThings` (`Pawn`s de la `PawnKindDef` `Slave`, nombre = `countRange`) ne produit rien dans deux cas : `respectPopulationIntent` et un tirage supérieur à l’intention de population (comptoirs seulement, pas les caravanes), ou `faction.ideos != null` et un idéal qui n’approuve pas l’esclavage (`IdeoUtility.IdeoApprovesOfSlavery`). Chaque esclave naît pour une faction humaine visible tirée au hasard, hors faction du joueur et hors faction temporaire.
- Aucun `MayRequire` sur `StockGenerator_Slaves` dans `TraderKinds_Caravan_Neolithic.xml` (`Caravan_Neolithic_Slaver`, 2~4), `TraderKinds_Caravan_Outlander.xml` (`Caravan_Outlander_PirateMerchant`, 2~4), `TraderKinds_Orbital_Misc.xml` (`Orbital_PirateMerchant`, 2~4) ni dans les comptoirs `TraderKinds_Base_Outlander.xml` et `TraderKinds_Base_Neolithic.xml` (-1~2 avec l’intention de population).
- Sans Ideology, `FactionGenerator.NewGeneratedFaction` donne tout de même un `FactionIdeosTracker` à chaque faction humaine, et `IdeoGenerator.GenerateNoExpansionIdeo` appelle `GenerateClassicIdeo`, qui porte tous les préceptes `classic` ; `Slavery_Classic` (`Precepts_Slavery.xml`, sans `MayRequire`) a `approvesOfSlavery = true`. L’idéal approuve donc l’esclavage : les esclaves sont bien générés dans le jeu de base.
- `IncidentWorker_TraderCaravanArrival.TraderKindCommonality` n’applique son filtre « Slaver » qu’avec `ModsConfig.IdeologyActive` ; sans lui, la courbe `commonalityMultFromPopulationIntent` ((0,2 ; 0) (1 ; 1) (2 ; 3)) règle la fréquence des caravanes d’esclavagistes. Elsewhere l’appliquait déjà depuis le schéma 332 (`caravanKindCommonality332`).
- `Pawn_GuestTracker.RandomizeJoinStatus` : sans Ideology, la personne achetée rejoint comme colon (`JoinAsColonist`).
- `TraderCaravanUtility.GetTraderCaravanRole` : un pion de type `Slave` est un `Chattel`. `LordToil_DefendTraderCaravan` donne aux `Chattel` le devoir `Escort` (suivre le marchand à 5 cases, à pied) ; seuls les `Guard` défendent. `Pawn_TraderTracker.Goods` : un `Chattel` du `Lord` hors `soldPrisoners` est à vendre.

### L’achat

- Prix : `TradeUtility`/`Tradeable_Pawn.GetPriceFor` côté achat du joueur = valeur marchande × 1,4 × facteur de type de prix (1) × facteur du statut d’arrivée (1 sans Ideology) × (1 + perte de prix) × (1 − gain du négociateur − gain de la faction), au moins 0,5, arrondi au-dessus de 99,5.
- `Pawn.PreTraded(PlayerBuys)` : `DropAndForbidEverything` (arme, inventaire, objet porté ; les vêtements portés restent), `ownership?.UnclaimAll()`, `guest.SetGuestStatus(null)`, puis (hors `JoinAsSlave`) la pensée `FreedFromSlavery` (+15, 20 jours, empilement 1), `SetFaction(Faction.OfPlayer)` et `ClearMind_NewTemp`. `Pawn_TraderTracker.GiveSoldThingToPlayer` fait en plus `lord.Notify_PawnLost` et retire la personne de `soldPrisoners`.
- `Faction.Notify_PlayerTraded` ne compte que ce que le joueur **vend** : acheter un esclave ne change pas la bonne volonté.
- `PawnKindDef` `Slave` : qualité d’équipement pauvre, vêtements `IndustrialBasic` (argent 0~350), `techHediffsChance` 0,03, `chemicalAddictionChance` 0,05, pemmican, aucune arme, histoires `Outsider`.

### Marchands orbitaux (`TraderKinds_Orbital_Misc.xml`, `IncidentWorker_OrbitalTraderArrival`)

- L’arrivée tire parmi tous les `TraderKindDef` orbitaux (`Orbital_BulkGoods`, `Orbital_CombatSupplier`, `Orbital_Exotic`, `Orbital_PirateMerchant`) par `CalculatedCommonality` : poids 1, multiplié pour la catégorie « Slaver » par la courbe d’intention de population. Au plus 5 vaisseaux (déjà en place).
- `Orbital_CombatSupplier` : argent 2000~4000, composants industriels 5~10, médicaments industriels 30~50, barils renforcés 5~10, `WeaponRanged` par valeur marchande 10~14, `WeaponsMelee` 5~6 types de 2~3, `MortarShell` 1~2 types de 20~40, `Armor` par valeur marchande 8~10, plans technologiques (1 à coup sûr) ; la catégorie `Drugs` sans nombre ne produit rien mais se rachète ; il achète en plus `BuyExpensiveSimple`, l’art et les instruments.
- `Orbital_PirateMerchant` : argent 2000~4000, composants 5~10, bière par prix total -300~300, médicaments 5~15, neutroamine 100~400, carburant chimique 50~200, chocolat 50~200, 3~6 drogues pour 2000~3000 d’argent, `WeaponRanged` -1~2, `Armor` -2~2, `TechHediff` -4~5 types d’une pièce, `Artifact` -5~1 types d’une pièce, esclaves 2~4, animaux ; un nombre négatif ne produit rien (`RandomInRange` borné à zéro par la boucle).
- `StockGenerator_MarketValue` pondère les défs par la courbe (0 ; 1) (500 ; 0,5) (1500 ; 0,2) (5000 ; 0,1) de la valeur marchande, déjà utilisée par les marchands en visite.

## Ce qui est livré dans le code

### Esclaves (`src/sim/slave-trade-626.ts`)

- `arriveTraderCaravan332` ajoute, pour les genres `slaver` (`outlander-slaver`, `tribe-slaver`), 2 à 4 esclaves tirés dans un **flux privé** dérivé de la graine de la caravane (`slaveStream626`, aucun tirage ancien ne bouge). Chaque esclave est un `startingPawn` (faction étrangère, faction de monde si les factions existent), avec un passé tiré par `generateBornBackground` (type `Slave`, faction au hasard), des traits de naissance, ses vêtements et son équipement par `equipCivilian575(…, 'slave')` (pas d’arme), des priorités à zéro, ses compétences conservées (une personne que l’on achète sait travailler). Ils sont membres du groupe (liste `members`, plafond relevé de 4 pour les caravanes) et listés dans `VisitorGroup.slaveIds626` tant qu’ils sont à vendre.
- `processVisitor` : un esclave ne ramasse pas les blessés, ne prend jamais de position de combat et rôde à 5 cases du marchand au lieu de la place de séjour (les tirages du hasard des autres membres ne changent pas).
- `caravanSlaveGoods626` donne les lignes de la fenêtre de commerce, avec une raison de refus quand l’esclave est porté, occupé (besoin en cours, cargaison interrompue, dépôt de l’arme, drogue de combat, sauvetage, crise d’humeur, sommeil), ou que la colonie n’a pas de politique de nourriture et de vêtements.
- `quoteTrade` / `applyTrade` : ligne `{slaveId, quantity: 1}`, prix `slaveBuyPrice626`, argent réellement payé (aucun raccourci), dépôt au sol des affaires de l’esclave par la routine de la vente de personnes (`dropSoldPawnGoods615`, échec « Sol encombré » sans achat partiel), reçu `{slaveId, name, quantity, unitPrice}`, puis `completeSlavePurchase626` : retrait du groupe et de `slaveIds626`, du registre de Lord, état de visiteur effacé, arrivée comme colon (`commitJoinedPlayer259`, `notePopulationGain320`, faction de la colonie, politiques, mémoire de bannissement effacée, travaux initialisés comme Core), pensée `freed-from-slavery`. Message du journal : « X a acheté Y à Z : Y rejoint la colonie. »

### Orbital (`src/sim/orbital-arms-626.ts`, `orbital-armor-items-626.ts`)

- `OrbitalKind` devient `'bulk' | 'exotic' | 'combat' | 'pirate'`. `advanceOrbital` tire le genre d’un seul jet (`drawOrbitalKind626`), comme avant (un seul appel au flux du vaisseau) ; avant 626 le tirage 50/50 reste. Les noms : « Fournisseur militaire orbital », « Vaisseau d’esclavagistes ».
- Stock (`orbitalStock`) : lignes fixes dans `ORBITAL_STOCK.combat` et `.pirate`, puis les tirages propres au genre, à la fin du flux et sans toucher aux anciens : bière (-300~300 sur 12), armes (valeur de Core, qualité de commerçant, `art561` comme les caravanes), armures du tag `Armor` (treize défs de Core, valeurs de marché lues dans le catalogue, avec états de ceinture-bouclier et d’objets utilitaires), obus (`mortarShellStock357`), barils, prothèses (`orbitalTechHediff338` avec une borne -4~5), artefacts (`drawPulserStock405(-5, 1)`), drogues (3~6 pour 2000~3000 pour le vaisseau d’esclavagistes, aucune pour le militaire). Les bloc existants (livres, tissus, hyperfibre) ne s’appliquent plus aux nouveaux genres.
- Commerce (`orbital-trade-338.ts`) : `orbitalWillTrade338` et `orbitalItemRefusal338` acceptent armes à distance, armures, obus et barils chez les deux genres selon `HandlesThingDef` (obus et barils : fournisseur militaire seulement ; prothèses, artefacts, neutroamine, carburant chimique et chocolat : vaisseau d’esclavagistes). Le catalogue est interrogé avec la version (le pantalon pare-balles sort enfin des objets « sans profil commercial »).
- Validateurs : `orbital-save.ts` accepte les nouveaux genres et les clés d’arme des piles orbitales dès 626, `apparel-save.ts` laisse les armures de Core au propriétaire orbital dès 626.

## Champs et sauvegarde (schéma 626)

| Élément | Où | Règle |
| --- | --- | --- |
| `slaveIds626` | `VisitorGroup` (caravane d’un genre `slaver`) | tableau non vide d’au plus 4 identifiants uniques, tous dans `members` ; refusé sous 626 ; `asOldSchema` retire les esclaves (membres, personnes, objets) |
| ligne `{slaveId}` | `TradeLine` et lignes de reçu de `trade.recent` | clés exactes, `quantity` 1, prix ≥ 0,5 ; refusée sous 626 ; reçus retirés par `asOldSchema` |
| `freed-from-slavery` | mémoires d’humeur | genre valide dès 626 seulement ; retiré par `asOldSchema` |
| `combat`, `pirate` | `OrbitalShip.kind` | valides dès 626 ; piles d’arme et d’armure orbitales dès 626 ; `asOldSchema` retire ces vaisseaux, leurs piles et les capsules qui portent leur cargaison |

Les parties anciennes ne gagnent rien : aucun esclave n’apparaît dans une caravane déjà arrivée, aucun stock de vaisseau déjà en orbite ne bouge (le test « flux conservé » compare le stock d’un vaisseau gros ou exotique créé à 625 et 626 depuis le même flux, identique à l’objet près).

## Ce qui reste (et pourquoi)

- **Vaisseau d’esclavagistes sans esclaves ni animaux** : `Orbital_PirateMerchant` vend aussi 2~4 esclaves et des animaux de combat, mais le commerce orbital livre par capsules d’objets (`orbitalDeposit` ne sait déposer que des piles) : livrer une personne demande d’inventer une capsule de personne dans ce flux (arrivée, faction, départ de la capsule). Non fait.
- **Armes de mêlée, plans technologiques, matières des plaques** : `WeaponsMelee` (5~6 types de 2~3 du fournisseur militaire) n’est pas représenté dans le catalogue de commerce, et les plaques et casques simples demandent un tirage de matière ; ils gardent leur poids dans le tirage et ne produisent rien. Aucune sentinelle n’est inventée.
- **Dépendance chimique des esclaves** : 5 % des esclaves de Core naissent avec une addiction et ses doses ; non faite (les prisonniers de quête l’ont depuis le lot 588, mais le flux d’un esclave de caravane n’y passe pas).
- **Prisonnier vendu qui rejoint le groupe du marchand** (reste du lot 624) : non fait. Il faudrait convertir une personne arrêtée en membre d’une caravane (faction, `visitor`, registre du `Lord`, relations et opinions de la colonie conservées) et un indicateur sauvegardé qui la garde hors de la vente (le `soldPrisoners` de Core), puis la valider dans le format du groupe ; le lot 624 la fait marcher jusqu’à la sortie, sans l’état de prisonnier, ce qui est indistinguable à l’écran du départ avec la caravane.
- **Comptoirs et visiteurs tribaux** : non fait. `Visitor_Neolithic_Standard` n’a pas de groupe à qui s’appliquer (tous les groupes de visiteurs viennent d’une faction étrangère civile : `arrive()` n’a pas de cas tribal), et `Base_Outlander_Standard` / `Base_Neolithic_Standard` demandent d’étendre le registre des comptoirs (`CivilianPost`, trois produits fixes dans `CommercialProduct`, totaux, reçus et validateurs rigides, masse de charge, `COMMERCIAL_MAX_STOCK`) puis un comptoir de plus par famille : un chantier à part.
- **Écart connu** : les ceintures-bouclier et objets utilitaires du vaisseau militaire gardent l’état de charge de départ ; une armure tirée par un vaisseau n’a pas la dégradation de départ aléatoire de Core.

## Tests

- `tests/slave-trade-626.test.ts` : 7 tests (génération, achat au prix de Core, refus d’argent, de sommeil et de ligne malformée, caravane qui ne vend personne, pas de combat et suite du marchand, faction de monde, sauvegarde stricte et projection ancienne).
- `tests/orbital-arms-626.test.ts` : 8 tests (poids du tirage, stock du fournisseur militaire, 40 graines, stock du vaisseau d’esclavagistes, achat et vente d’armes et d’armures, refus du vaisseau en gros, sauvegarde stricte, flux conservé, arrivée par `advanceOrbital`).
- Suites existantes relancées : `tests/pawn-trade-615.test.ts`, `tests/commerce-caravanes-restes-624.test.ts`, `tests/mood-pool-350.test.ts`, `tests/visitor-carriers-390.test.ts`, `tests/visitor-lord-389.test.ts`, `tests/trade-fidelity-338.test.ts`, les six tests orbitaux `v281`, `tests/novel-physical-v482.test.ts`, `tests/schematic-subjects.test.ts`, `tests/rules-page.test.ts`, puis `tests/migration-final-validation.test.ts` seul.
