# Comptoirs et visiteurs tribaux, comptoir extérieur complet (schéma 631)

15 et 16 décembre 2026, agent du commerce. Référence : RimWorld 1.6.4871 (code décompilé de `tmp/reference-core-1.6-decompiled/`, XML de `Data/Core/Defs/TraderKindDefs` et `ThingDefs_Misc/Weapons`). Le lot reprend les restes du lot 626 : comptoirs et visiteurs tribaux (`Base_Neolithic_Standard`, `Visitor_Neolithic_Standard`), comptoir extérieur (`Base_Outlander_Standard`), prisonnier vendu qui rejoint le groupe du marchand, dépendance chimique des esclaves et armes de mêlée du fournisseur militaire orbital.

Le numéro de schéma 631 était déjà réservé (passage neutre dans `serialization.ts`), `bump-schema.mjs` n’a pas été lancé. Les champs ajoutés sont refusés strictement sous 631 et retirés par `asOldSchema` (voir « Sauvegarde »).

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Les comptoirs vendent bien plus que des composants et des médicaments.** Un comptoir civil propose des matériaux (acier, bois, plastacier, uranium, or, tissu), des composants avancés, du neutroamine, du carburant chimique, du chocolat, de la bière, des barils renforcés, des obus, des textiles, des aliments crus, des repas, des drogues et ses médicaments habituels. Le stock est refait tous les trente jours.
- **Un comptoir tribal est différent** : 3 à 10 composants, ni médicament industriel ni luciférium, mais pemmican, plantes médicinales, acier, bois, tissu, or, textiles, matières brutes, aliments crus et drogues néolithiques.
- **Les tribus amies envoient des visiteurs.** La faction d’une visite est tirée parmi les factions amies capables d’en envoyer. Le marchand tribal porte de l’argent, du pemmican, des plantes médicinales, parfois une drogue néolithique et un arc ; il ne commerce ni composants, ni médicaments industriels, ni repas de survie, ni barils.
- **Un prisonnier vendu à une caravane repart avec elle** : il rejoint son groupe, reste près du marchand et n’est pas proposé à la revente.
- **Certains esclaves arrivent dépendants** à une drogue (5 %), avec leurs doses en poche.
- **Le fournisseur militaire orbital vend des armes de mêlée** : 5 ou 6 modèles, 2 ou 3 de chaque, en métal, bois ou pierre selon leur fréquence, et il les rachète.

## Ce que dit Core, et ce qui est repris

### Comptoirs (`commercial-goods-631.ts`, `commercial-stock-631.ts`)

- `TraderKinds_Base_Outlander.xml` : composants avancés 1~6, acier 500~800, bois 400~700, plastacier 100~250, uranium 40~200, tissu 400~600, or 100~200, neutroamine 50~200, carburant 300~500, chocolat -30~70, bière -40~100, barils 1~4, obus 1~2 types de 20~40, textiles 1~2 types et matières brutes 2~4 et aliments crus 2~4 types pour 400~800 d’argent chacun, repas 1~2 types de 12~50, drogues.
- `TraderKinds_Base_Neolithic.xml` : acier 200~300, bois 500~600, tissu 200~300, or -40~120, pemmican 500~1000, plantes 15~30, textiles 1~2 types (300~700), matières brutes 3 (200~600), aliments crus 3~5 (300~800), drogues néolithiques 1~2 (400~1000).
- Un nombre négatif est une chance de ne rien avoir. Le genre d’un comptoir suit la faction de la colonie (les tribus sont néolithiques).
- Les trois tirages historiques (argent, composants, médicaments puis luciférium) restent en tête du flux : un comptoir extérieur refait à 631 garde les mêmes quantités de ces produits qu’avant.
- Seuls les biens sans état propre sont stockés.

### Visiteurs tribaux (`visitor-tribal-631.ts`)

- `IncidentWorker_NeutralGroup` tire la faction uniformément parmi les factions non hostiles qui peuvent envoyer un groupe pacifique. Le tirage a son propre flux : une visite extérieure garde les tirages, les biens et les personnes des versions précédentes.
- `Visitor_Neolithic_Standard` : argent 50~250, pemmican 40~80, plantes 1~4, drogues -1~1 types pour 200~400, `WeaponRanged` 0~1.

### Prisonnier vendu (`sold-prisoner-group-631.ts`)

- `Pawn_TraderTracker.AddPawnToStock` : le prisonnier prend la faction du marchand, devient un esclave de la caravane, est noté dans `soldPrisoners` (donc jamais reproposé) et rejoint son `Lord` ; il part avec lui.
- Au plus 12 vendus par caravane (borne d’Elsewhere). Au-delà, pour un captif importé ou un raid non terminé, la sortie à pied du lot 624 reste.

### Esclaves dépendants (`slave-trade-626.ts`)

- `PawnGenerator.GenerateInitialHediffs` avec `chemicalAddictionChance` 0,05 du type `Slave`, puis `GiveDrugsIfAddicted`. Flux privé par esclave : aucun tirage de la caravane ne bouge.

### Armes de mêlée du fournisseur militaire (`orbital-melee-631.ts`)

- `Orbital_CombatSupplier` porte un `StockGenerator_Category` `WeaponsMelee` : `thingDefCountRange` 5~6, `countRange` 2~3. La catégorie du jeu de base compte huit défs : hache de brèche, masse, glaive, épée longue, massue, couteau, ikwa, lance (la défense d’éléphant est dans `ItemsMisc`).
- `StockGenerator_Category` tire les défs sans remise et à chances égales ; `StockGeneratorUtility` fait ensuite chaque objet un par un, avec sa matière tirée selon `commonality`, sans les matières que `PawnWeaponGenerator.IsDerpWeapon` écarte : une arme tranchante n’est jamais faite d’une matière dont le multiplicateur tranchant est sous 0,7 (bois, pierre, jade). La masse, la massue et la hache de brèche gardent toutes leurs matières.
- La qualité marchande est tirée juste après chaque objet, sauf pour la massue, qui n’a pas de `CompQuality` dans Core (Elsewhere la garde « normale »).
- Ces tirages viennent en dernier dans le flux du vaisseau, après les armures : un vaisseau créé avant garde toutes ses valeurs précédentes.
- Le fournisseur militaire rachète toute arme de ces huit défs, y compris celles qu’il ne stocke pas (glaive en bois). Les autres vaisseaux les refusent.

## Sauvegarde

- Comptoirs : `goods631` (biens achetés au-delà des trois produits historiques) dans les reçus et cumuls du comptoir, la sortie individuelle et le registre de groupe.
- Groupes de visiteurs : `soldIds631` (prisonniers vendus emmenés).
- Armes de mêlée : aucun champ. Une arme de mêlée détenue par un vaisseau sous 631 est refusée ; `asOldSchema` retire celles des stocks et les livraisons qui en contiennent.

## Ce qui reste

- **Comptoirs** : armes, vêtements, armures, implants, artefacts, meubles, esclaves et animaux (biens à état propre) ; ils ne rachètent que le tissu et la laine de muffalo.
- **Visiteurs tribaux** : armes de mêlée 0~1 et vêtements 0~1.
- **Fournisseur militaire** : plans technologiques ; plaques et casques simples (matière à tirer).
- **Vaisseau d’esclavagistes** : esclaves et animaux (une capsule ne transporte que des objets ici).
- Vente de personnes et d’animaux aux vaisseaux en orbite et aux comptoirs.

## Tests

`commerce-tribal-631`, `visitor-tribal-631`, `sold-prisoner-group-631`, `slave-chemical-631` et `orbital-melee-631` : valeurs et conditions de Core, vraies transitions (achat au comptoir et retour, négociateur à la console puis chute de la livraison), sauvegarde, rechargement, rejeu identique, refus sous 631. Domaines touchés : tests du commerce, des vaisseaux orbitaux, des registres de personnes et `migration-final-validation`.
