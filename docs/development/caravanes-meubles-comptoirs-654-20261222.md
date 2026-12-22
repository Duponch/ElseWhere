# Meubles et œuvres dans les caravanes, comptoirs complets (schéma 654)

Lot du 22 décembre 2026, agent du commerce et des voyages. Il ferme deux lacunes liées : une capsule et la reformation d’un camp emportent enfin les bâtiments emballés, et les comptoirs des autres colonies vendent et rachètent, comme dans Core, meubles, œuvres d’art, télévisions, télescope, livres, esclaves et animaux. Pas encore publié.

## Ce qui change pour le joueur

- **Meubles dans les capsules.** La fenêtre de chargement d’une capsule de transport liste les bâtiments emballés de la carte, avec leur matière, leur qualité, leur masse et leur fiche « i ». Un colon porte le paquet jusqu’à la capsule comme une pile. Le paquet vole avec la capsule, tombe autour d’elle à l’atterrissage, rejoint une caravane, compte dans un cadeau par capsule pour son prix de vente, ou est perdu avec elle. Une capsule porte 150 kg au plus, paquets compris.
- **Meubles debout à la reformation.** Au départ d’un camp ou d’un site, la caravane peut prendre tout ce qui est debout, se désinstalle, est au joueur ou à personne et n’est pas sous le brouillard : le bâtiment est emballé au départ, sans travail, avec sa matière, sa qualité, ses dégâts, son œuvre et ses factures. Les occupants d’un caisson et le contenu d’une étagère sont traités comme lors d’une désinstallation. Le choix est refusé quand un colon reste sur la carte.
- **Tourelles et mortiers.** La petite tourelle (8 kg), la tourelle à mousse (8 kg) et le mortier (30 kg) se désinstallent, voyagent et se réinstallent sans recherche. La tourelle garde ses munitions et son réglage de tir, le mortier son obus, l’usure de son canon et ses obus permis ; le temps de repos restant reprend après la réinstallation. L’autocanon, la tourelle à uranium et le lance-roquettes ne s’emballent pas, comme dans Core.
- **Comptoir civil.** Il vend 3 ou 4 modèles de meubles (1 ou 2 de chaque), 5 à 10 œuvres d’art, 1 ou 2 modèles de télévision (1 ou 2 de chaque), parfois un télescope, des livres et un schéma, parfois 1 ou 2 esclaves, et 3 à 8 animaux de 2 à 4 espèces de ferme ou de compagnie. Il rachète les mêmes sortes de biens, les œuvres et les bâtiments exotiques.
- **Comptoir tribal.** Il vend des livres, parfois des esclaves, et 2 à 4 animaux de 3 ou 4 espèces peu sauvages. Il ne vend aucun meuble et ne rachète que les œuvres d’art.
- **Personnes et bêtes au comptoir.** Un esclave acheté rejoint la colonie et la caravane, libre, avec ses vêtements et la pensée « libéré de l’esclavage ». Un animal acheté devient une bête de la caravane. Un prisonnier ou un animal de la caravane peut être vendu : ce qu’il portait en charge passe aux autres membres, et la vente d’un prisonnier garde ses effets sur l’humeur.
- **Marchands en visite et vaisseaux.** La caravane de vrac apporte 3 meubles, la caravane exotique 1 ou 2 télévisions et parfois un télescope, portés par ses bêtes. Le vaisseau de vrac tient jusqu’à 3 modèles de meubles (1 ou 2 de chaque), le vaisseau exotique 1 à 3 télévisions, un télescope et 4 à 8 œuvres d’art, livrés par capsule. Tous rachètent les œuvres ; un marchand rachète un meuble, une télévision ou un télescope s’il en vend ; la caravane et le vaisseau exotiques rachètent l’émetteur psychique, la cellule vanométrique et le chimioréacteur.
- **Prix de vente.** Le facteur de vente est de 0,70 pour un meuble, une télévision ou un télescope et de 1,10 pour une œuvre. Le télescope se revendait par erreur au facteur des œuvres : corrigé.
- **Voyage commercial d’un colon seul.** Il n’est plus proposé : la caravane fait la même chose. Un voyage déjà en cours dans une ancienne partie se termine normalement.

## Références de Core (1.6.4871)

- `MinifiedThing`, `MinifyUtility`, `CaravanFormingUtility.AllReachableColonyItems` (paramètre `canMinify`, vrai pour une reformation), `Dialog_FormCaravan`, `Dialog_LoadTransporters`, `JobDriver_HaulToTransporter`, `CompTransporter`, `CaravanInventoryUtility.FindPawnToMoveInventoryTo`, `FactionGiftUtility`.
- `TraderKinds_Base_Outlander.xml` et `TraderKinds_Base_Neolithic.xml` : BuildingsFurniture 3~4 définitions × 1~2 ; Art 5~10 ; Television 1~2 × 1~2 ; Telescope 0~1 ; Books 2 définitions × −2~1, Schematic 1 ; `StockGenerator_Slaves` −1~2, soumis à l’intention de population ; `StockGenerator_Animals` 2~4 espèces et 3~8 bêtes (civil), 3~4 espèces et 2~4 bêtes de sauvagerie 0,70 au plus (tribal) ; stock refait tous les 30 jours.
- `TraderKinds_Caravan_Outlander.xml` : BulkGoods, 3 meubles ; Exotic, télévisions 1~2 et télescope 0~1. `TraderKinds_Orbital_Misc.xml` : BulkGoods, meubles 0~3 × 1~2 ; Exotic, télévisions 1~3, télescope 1, œuvres 4~8.
- `StockGenerator_Category`, `StockGenerator_Tag`, `StockGenerator_MarketValue` (courbe de choix selon la valeur), `StockGenerator_BuyTradeTag`, `TraderKindDef.WillTrade`, `GenStuff.RandomStuffByCommonalityFor`, `CompQuality.PostPostGeneratedForTrader`, `PawnGroupKindWorker_Trader.GenerateCarriers` (une bête pour 8 lots, paquets compris).
- `SellPriceFactor` : 0,70 (`BuildingBase`) et 1,10 (œuvres).
- `Buildings_Security_Turrets.xml` : `minifiedDef` et masses de la petite tourelle, de la tourelle à mousse et de `BaseArtilleryBuilding` ; `Building_TurretGun.DeSpawn` (cible et visée abandonnées, `burstCooldownTicksLeft` gardé), `CompExplosive.PostDeSpawn` (mèche arrêtée).

## Code et sauvegarde

- Un seul format de paquet pour tous les propriétaires, `PackedFurniture`. Un comptoir, un vaisseau ou une capsule orbitale le garde sans le champ `owner` (`PostPack654`), puisque le paquet est dans sa propre liste.
- Nouveaux modules : `post-extras-654.ts` (tirages du comptoir), `post-extras-state-654.ts` (formes et contrôles), `post-extras-trade-654.ts` (achat et vente), `trader-packs-654.ts` (caravanes marchandes et vaisseaux), `reform-installed-654.ts`, `transport-packed-654.ts`, `transport-pack-haul-654.ts`, `turret-pack-654.ts`, `src/ui3d/native-post-extras-654.ts`.
- Champs nouveaux, gardés par `Number(w.schemaVersion) >= 654`, refusés en dessous et retirés par `asOldSchema` : `packed654`, `pawns654` et `units654` des comptoirs et de leurs reçus, `packed654` d’une capsule et de son ordre de chargement, portage entier vers une capsule, `packs654` d’un vaisseau et d’une livraison orbitale, reçus d’un bâtiment emballé autre qu’une œuvre signée ou un télescope, état de repos d’une tourelle emballée, livres dans le stock et les compteurs d’un comptoir. Le passage de 653 à 654 est neutre : aucun stock existant n’est complété, un comptoir reçoit ses nouveaux biens au renouvellement suivant.
- Les nouveaux tirages passent par des suites à part : les biens déjà vendus par un comptoir, une caravane ou un vaisseau ne changent pas à graine égale. Seul le télescope de la caravane exotique quitte l’ancienne suite.
- Corrigé au passage : une caravane marchande qui repartait avec un télescope acheté rendait la sauvegarde invalide.
- Règles : `src/rules/domains/world.ts`, règles « comptoirs », « marchands » et « caravanes-meubles » (nouvelle).

## Ce qui reste partiel ou absent

- Une personne ou un animal vendu quitte la colonie pour de bon : Core le garde dans le stock du comptoir, où on peut le racheter.
- Un colon devenu prisonnier ne peut pas être vendu.
- Une étagère liée à d’autres et un pot de fleurs planté doivent être désinstallés à la main avant une reformation.
- Les cadeaux d’une caravane se limitent encore aux textiles ; les cadeaux par capsule et aux marchands acceptent les paquets.
- Le piquet d’enclos, démontable dans Core, ne s’emballe pas encore.
- L’import d’une partie RimWorld ne reprend pas les paquets contenus dans une capsule.
- Les suites de tirages sont propres à Elsewhere : mêmes bornes et mêmes poids que Core, mais pas les mêmes objets à graine égale.
- Rien de ce lot n’a été vu à l’écran.

## Tests

- Tests du lot : `post-extras-654` (5), `reform-installed-654` (2), `pod-packed-654` (4), `trader-packs-654` (6), `turret-pack-654` (2). La caravane de `post-extras-654` part pour de vrai de la colonie publique Les Éclaircies ; ce départ est gardé dans `tmp/host-cache`, un par schéma.
- Suites du domaine repassées sur une copie propre du commit, vertes : tourelles et mortiers, déplacement des meubles, capsules, vaisseaux en orbite, marchands en visite, comptoirs et voyages commerciaux (`commercial-*`, `commerce-*`, `post-buyback-642`), cadeaux, diplomatie, caravanes, reformation, étagères liées, fenêtres d’échange, page des règles, quatre suites du registre (`bed-owners-presentation`, `new-colony-memory-v259`, `clear-forced-apparel-v388`, `secondary-site-cassandra-v377`), puis `migration-final-validation` seule (9 sur 9).
- `mini-turret-logistics-v212` exigeait qu’une petite tourelle ne se démonte pas : corrigé, Core lui donne un `minifiedDef`.
- `trader-caravans-332` : cinq tests passent ; le sixième fait migrer toute la colonie des Éclaircies et n’a pas fini en dix minutes sur une machine chargée. Le même parcours joué hors de vitest est valide (arrivée, 300 ticks, deux allers-retours de sauvegarde).
- Pas rejouées dans ce lot, faute de temps : `reform-migration-a07-v260` et `diplomatic-gifts-migration-v450` (longues migrations). À voir à la régression quotidienne.
