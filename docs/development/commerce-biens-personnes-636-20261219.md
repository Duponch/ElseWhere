# Commerce : biens à état propre des comptoirs et vente de personnes (schéma 636)

Lot du 19 décembre, agent du commerce. Il reprend les restes de la note 631 (comptoirs sans armes ni vêtements, visiteurs tribaux sans arme de mêlée ni vêtement, plaques et casques du fournisseur militaire, vente de personnes et d’animaux aux vaisseaux) et livre la partie la plus visible ; le reste est listé plus bas.

Publié le 19 décembre 2026 avec les lots 632 à 637 : commit `b49b55308`, déploiement Cloudflare `b1d925d8`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit, avec quatre paires (la première passe à deux paires était brouillée par la charge de la machine) : ×1 −4,3 %, ×6 −13,4 %, verdict « ok » aux deux vitesses.

## Ce qui change pour le joueur

- **Comptoirs civils** (colonies étrangères amies) : en plus des biens sans état du lot 631, le stock contient des armes à distance, des armes de mêlée, des vêtements simples, d’autres vêtements, des armures (gilets, pantalons, ceintures, plaques et casques simples), des implants et des artefacts. Chaque arme et chaque vêtement porte sa qualité, sa matière et ses points de vie de neuf ; une arme assez belle pour être une œuvre d’art porte une inscription d’un artisan étranger. La caravane les paie au prix du comptoir, les charge, les ramène et les décharge au sol avec leur état.
- **Comptoirs tribaux** : armes à distance néolithiques, armes de mêlée néolithiques (massue, couteau, ikwa, lance, hache de percée), vêtements néolithiques et quelques artefacts ; jamais d’armure ni d’implant.
- **Visiteurs tribaux** : après leur arme à distance, ils portent au plus une arme de mêlée néolithique et au plus un vêtement néolithique, avec leur état ; ils rachètent toute arme de mêlée.
- **Fournisseur militaire orbital** : ses lignes « plaque » et « casque simple » produisent enfin une armure de plaques (métal ou bois) ou un casque simple (métal), au lieu de ne rien donner.
- **Vente de personnes et d’animaux aux vaisseaux en orbite** : depuis la console, le panier montre les prisonniers et les animaux de la colonie. Le vaisseau d’esclavagistes seul achète les prisonniers ; chaque vaisseau achète les animaux dont son générateur gère l’étiquette. Il n’y a ni balise à couvrir ni contrôle de température, et un prisonnier à terre se vend aussi. La personne ou l’animal vendu quitte aussitôt la carte. La personne garde ses vêtements ; son arme et ce qu’elle porte tombent au sol, interdits. Le prix est celui des caravanes (lot 615), et l’argent arrive en capsule. Les pensées de la vente (prisonnier vendu, proche vendu, compagnon lié cédé) sont celles du lot 615.

## Références de Core (1.6.4871)

- `TraderKindDefs/TraderKinds_Base.xml` (commerçants des colonies) :
  - `Base_Outlander_Standard` : `StockGenerator_MarketValue` WeaponRanged 3~6, `StockGenerator_Category` WeaponsMelee 3~4 (modèles 1~2), vêtements BasicClothing 8~12, Clothing 2~4, Armor 2~4, TechHediff 2~4 (modèle 1), Artifact 1~4 (modèle 1), puis meubles, œuvres, télévision, télescope, ExoticMisc, esclaves (−1~2, intention de population) et animaux.
  - `Base_Neolithic_Standard` : WeaponRanged néolithique 2~4, WeaponsMelee néolithique 2~4 (modèles 1~3), BasicClothing néolithique 3~9, Clothing néolithique 1~3, Artifact 0~3, esclaves et animaux.
- `TraderKinds_Visitors.xml`, `Visitor_Neolithic_Standard` : WeaponRanged 0~1, WeaponsMelee 0~1 (un modèle), Clothing 0~1, tous en `maxTechLevelGenerate` néolithique.
- `StockGenerator_Category` (choix uniforme des modèles sans remise, puis `RandomCountOf`, filtre de niveau technologique). `StockGeneratorUtility.TryMakeForStockSingle` : matière tirée selon `commonality` (sans les armes « derp »), puis qualité `QualityUtility.GenerateQualityTraderItem`. `StockGenerator_MarketValue` : courbe de poids 0→1, 500→0,5, 1500→0,2, 5000→0,1.
- Plaques (`Apparel_PlateArmor`) : `stuffCategories` Metallic et Woody ; casque simple (`Apparel_SimpleHelmet`) : Metallic. Fréquences : argent 0,05, or 0,02, acier 1, plastacier 0,05, bois 1, uranium 0,05.
- `StockGenerator_Techprints` : aucune recherche du jeu de base n’a de `techprintCount` (vérifié dans `Data/Core/Defs`), donc le générateur ne produit rien sans extension.
- Vente aux vaisseaux : `TradeShip.ColonyThingsWillingToBuy` ajoute `TradeUtility.AllSellableColonyPawns(map, checkAcceptableTemperatureOfAnimals: false)` sans exiger de balise. Les prisonniers retenus sont ceux en sécurité (`PrisonerIsSecure`) ; les animaux, ceux de la faction du joueur qui ne sont ni à terre ni en état mental. `TraderKindDef.WillTrade` filtre ensuite : `StockGenerator_Slaves` (vaisseau d’esclavagistes) pour les humains, `StockGenerator_Animals.HandlesThingDef` pour les animaux (étiquettes vendues ou achetées). `TraderKinds_Orbital_Misc.xml` : gros (Farm, Pet ; achète Exotic), exotique (Uncommon, Fighter, Farm ; achète Exotic), esclavagistes (Fighter ; achète Uncommon, Exotic), fournisseur militaire (aucun). `TradeShip.GiveSoldThingToTrader` fait disparaître la personne ou l’animal de la carte (`Pawn.PreTraded` a déjà lâché son équipement).

## Code

- `src/sim/commercial-arms-636.ts` : tirage des biens à état des comptoirs (`drawPostArms636`, dans l’ordre du XML et sur le flux privé du comptoir), état d’un bien (`postUnitState636`), matière des plaques et casques (`armorStuff636`, `armorPoolItem636`), visiteurs tribaux (`drawTribalVisitorArms636`).
- `src/sim/commercial-post-stock.ts`, `commercial-post-rules.ts`, `commercial-save.ts`, `commercial-state.ts`, `commercial-loading.ts`, `group-save.ts`, `commercial-goods-631.ts` : stock, validation, achat individuel ou en groupe et déchargement des biens à état.
- `src/sim/visitor-tribal-631.ts`, `visitor-tribal-deals-631.ts`, `trade-prices.ts` : stock et rachats des visiteurs tribaux.
- `src/sim/orbital-arms-626.ts` : plaques et casques du fournisseur militaire.
- `src/sim/orbital-pawn-sale-636.ts`, `orbital-rules.ts`, `orbital.ts`, `pawn-trade-615.ts` : vente de personnes et d’animaux aux vaisseaux, avec les fonctions du lot 615 (prix, pensées, lâcher de l’équipement) ; `src/ui3d/native-local-trade.ts` les montre dans le panier orbital.
- Page des règles : `src/rules/domains/world.ts` (marchands, comptoirs, vente de personnes, vaisseaux orbitaux).

## Sauvegarde

Aucun nouveau nom de champ. Le schéma 636 élargit des domaines de valeurs existants, gardés par `Number(w.schemaVersion) >= 636` et refusés en dessous :

- une pile du stock d’un comptoir peut porter `weapon` ou `apparel` (validés comme au sol) et désigner une arme, un vêtement, une armure, un implant ou un artefact ;
- le registre `goods631` d’un achat au comptoir peut compter ces objets ;
- un vêtement d’armure acheté (pantalon, ceinture) peut être porté en inventaire de caravane.

`tests/scenarios/old-schema.ts` retire ces piles et ces compteurs en dessous de 636. La vente orbitale n’ajoute qu’une ligne de reçu `prisonerId` ou `animalId` négative, déjà valide depuis 615.

## Tests

- `tests/commerce-arms-636.test.ts` (8 tests) : stock civil et tribal sur 40 graines, matières des plaques, voyage réel (achat d’une arme et d’un vêtement, prix, état conservé, sauvegarde, refus en 635, retour, rejeu identique, déchargement au sol), refus strict et retrait par `asOldSchema`, achat en groupe par le noyau partagé, visiteurs tribaux sur 600 graines, plaques et casques du fournisseur militaire.
- `tests/orbital-pawn-sale-636.test.ts` (3 tests) : tables `WillTrade` de Core, vente d’un prisonnier au vaisseau d’esclavagistes (prix de Core, départ avec ses vêtements, reçu, capsule d’argent, sauvegarde et rejeu identiques), rien en 635, vente d’une oie au gros vaisseau (l’animal quitte la carte), refus du fournisseur militaire.
- Oracle mis à jour dans `tests/commerce-tribal-631.test.ts` : le comptoir est validé au schéma courant, et non plus figé à 631.

## Restes, écarts encore ouverts

- Comptoirs : meubles, œuvres d’art, télévision, télescope, `ExoticMisc`, esclaves et animaux ne sont pas vendus ; un comptoir ne rachète toujours que le tissu et la laine de muffalo (ni armes, ni vêtements, ni personnes, ni animaux).
- Vaisseau d’esclavagistes : ses esclaves et ses animaux ne sont pas proposés (une capsule ne livre que des objets).
- Visiteurs tribaux : l’arme à distance est tirée uniformément et non par la courbe `StockGenerator_MarketValue`.
- Vêtements tribaux : masque de guerre, coiffe tribale, voile de guerre, capuche et robe n’existent pas dans le catalogue et ne sont pas tirés.
- Vente orbitale : l’ancien panneau DOM (`src/ui/orbital-trade-panel.ts`) ne montre que les objets ; un esclave de la colonie (`SlavesOfColonySpawned`) n’existe pas dans Elsewhere.
- Plans technologiques : aucun dans le jeu de base, donc rien à faire.
