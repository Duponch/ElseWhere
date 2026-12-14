# Valeur marchande des cadavres comme Core (13 décembre 2026)

Lot sans schéma : le format de sauvegarde ne change pas, et le calcul s’applique aussi aux anciennes parties.

## Ce qui change pour le joueur

Jusqu’ici, un cadavre n’avait pas de prix dans Elsewhere. La richesse de la colonie l’ignorait et le panneau d’économie le listait « sans prix ». Une caravane qui portait un cadavre ne pouvait pas non plus recevoir d’exigence : le calcul refusait tout objet sans valeur.

Désormais, un cadavre a la valeur marchande de Core :

- **Sur la carte :** tout cadavre frais compte dans la richesse de la colonie, quelle que soit sa faction, qu’il soit au sol, porté ou dans une tombe, sauf sous le brouillard. Il compte donc aussi dans les points de menace.
- **Colon mort :** ses vêtements, son arme et son inventaire comptent tant que son corps est sur la carte.
- **Caravane :** un cadavre frais compte dans sa richesse (× 0,7) et peut être exigé par des pillards. Un animal blessé de la caravane peut aussi être exigé, à son prix réel.

Un cadavre qui pourrit ne vaut plus rien, mais il ne passe plus pour un objet « sans prix ».

## Règle de Core

**Valeur de base** (`ThingDefGenerator_Corpses.CalculateMarketValue`). Elle vaut 0,6 fois ce que rapporterait la boucherie du corps :

- **Viande :** la statistique `MeatAmount` (140 par unité de taille), arrondie, multipliée par la valeur de la viande de la race (2 par défaut, 0,8 pour la viande humaine, 0,5 pour la viande d’insecte) ;
- **Cuir :** la quantité de cuir de la race, multipliée par la valeur de ce cuir (75 pour un humain) ;
- **Pièces de boucherie :** les produits de la race, l’acier et le plastacier d’un mécanoïde.

Quantités de viande et de cuir :

- elles passent par la courbe de rendement de boucherie : (0 ; 0), (5 ; 14), (40 ; 40), puis l’identité ;
- elles sont calculées sans conteur : le facteur de difficulté vaut 1.

**Valeur finale** (`StatPart_Health` puis `StatPart_IsCorpseFresh`) :

- la valeur suit les points de vie du cadavre (100 au plus) selon la courbe de santé du commerce ;
- elle tombe à zéro dès que le cadavre n’est plus frais ;
- la statistique `MarketValue` arrondit ensuite à 5 au-dessus de 200 ;
- un mécanoïde n’a ni viande, ni cuir, et ne pourrit pas.

**Exemples :**

| Cadavre frais et intact | Calcul | Valeur |
|---|---|---|
| Humain | 0,6 × (140 × 0,8 + 75 × 4,2) = 256,2 | 255 |
| Vache | 0,6 × (336 × 2 + 96 × 2,1) = 524,16 | 525 |
| Lancier mécanoïde | 0,6 × 15 × 1,9 | 17,1 |
| Centipède | 0,6 × (30 × 1,9 + 10 × 9) | 88,2 |

**Richesse d’une carte** (`WealthWatcher`) :

- elle compte tout objet transportable visible de la carte, cadavres de toute faction compris ;
- elle entre dans le contenu d’un pion de la faction du joueur, même mort.

**Richesse d’une caravane** (`Caravan.PlayerWealthForStoryteller`) : un cadavre porté compte pour sa propre valeur, sans son contenu.

**Exigence contre une caravane** (`IncidentWorker_CaravanDemand`) : les candidats sont tout ce que portent les membres, cadavres compris. Les règles de 261 restent :

- un objet de moins de 50 en tout est écarté ;
- un vêtement de moins de 500 est écarté.

## Dans Elsewhere

**`src/sim/corpse-market-value.ts`** calcule la valeur :

- `animalCorpseBaseMarketValue` part de la taille, de la viande et du cuir de l’espèce ;
- `humanCorpseBaseMarketValue` et `mechCorpseBaseMarketValue` donnent les valeurs de base de l’humain et des mécanoïdes ;
- `finalizeCorpseMarketValue` applique fraîcheur, dégâts et arrondi ;
- `corpsePileMarketValue` prend un tas de cadavre à un tick donné ;
- `retainedHumanBodyMarketValue` et `retainedAnimalBodyMarketValue` prennent un corps tombé qui n’est pas encore devenu un tas.

Les valeurs de viande absentes du catalogue de commerce sont celles de Core :

- 2 par défaut ;
- 0,8 pour la viande humaine ;
- 0,5 pour la viande d’insecte.

**Le calcul est branché à quatre endroits :**

- **`colony-wealth.ts` :**
  - `knownPileValue` reçoit un tick facultatif : sans tick, un cadavre reste sans prix comme avant ;
  - la richesse de la colonie ajoute les corps tombés visibles ;
  - elle compte les affaires d’un colon mort dont le corps est sur la carte, par `pawnContentsLocation`.
- **`caravan-threat-points-592.ts` :** `caravanWealthForStoryteller592` prend le tick de la campagne.
- **`world-known-threat-298.ts` :** la richesse de la planète prend le tick de la campagne.
- **`caravan-demand-capture-261.ts` :**
  - la capture d’une exigence donne leur prix aux cadavres au tick de l’incident ;
  - elle donne aux animaux blessés leur prix de 603 (`livingAnimalMarketValue`) au lieu de refuser l’exigence.

**Page des règles :** règle « Valeur d’un cadavre » dans le domaine du commerce. Sa table est calculée par le code.

## Ce qui reste différent

- Core propose aussi aux pillards ce que contient un cadavre humain porté par la caravane : ses vêtements et son inventaire. Ici, seul le corps est candidat.
- La rançon d’un colon enlevé (`RansomDemand`) est arrivée le même jour, au [schéma 604](rancon-20261213.md). Elle se fonde sur la valeur marchande du colon vivant, pas sur celle d’un cadavre.
- Les cadavres humains ne sont pas encore mangés en route, et la reformation au camp ne propose pas de cadavre humain (note 595).

## Vérification

`tests/corpse-market-value.test.ts`, quatre tests, tous verts :

- valeur d’un cadavre humain, de vache et de carcasses de mécanoïdes selon la boucherie de la race, les points de vie et la fraîcheur ;
- richesse de la carte : cadavres frais de toute faction, sauf sous le brouillard, et colon mort avec ses affaires ;
- richesse d’une caravane : cadavre porté compté à 0,7 au tick de la campagne, rien une fois pourri ;
- exigence contre une caravane : le cadavre est valorisé (525 pour une vache intacte) et la vraie production de l’exigence le retient. Comme le test des points de menace des caravanes, ce camp préparé avance son horloge à la main jusqu’à la frontière des incidents ; le test ne sauvegarde donc pas la partie et ne cède pas l’objet, ce que couvre la remise générique des piles.

Autres contrôles sur une copie propre : typage, page des règles, documentation, test rapide, puis un par un les fichiers qui lisent la richesse, les prix ou les points de menace (richesse de la colonie, valeur des personnes, panneau d’économie, alertes, vêtements et prothèses en vente, fabrication, faune domestique, murs et sols lissés, moteur orbital, caissons, commerce). Le test des points de menace des caravanes a dépassé une fois son minuteur sur la machine chargée par la régression ; seul, il passe.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
